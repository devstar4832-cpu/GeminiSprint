import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  FileText,
  Upload,
  SearchCheck,
  Loader2,
  AlertCircle,
  RotateCcw,
  Trash2,
  X,
  ClipboardPaste,
  Radar,
  FileCheck2,
  StopCircle,
} from "lucide-react";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp|pdf)$/i;

const QUICK_CONTEXT_CHIPS = [
  "WhatsApp message",
  "SMS / KYC link",
  "UPI QR or collect request",
  "Vendor PDF invoice",
];

export type InputTab = "text" | "file";

interface InputPanelProps {
  activeTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  textContent: string;
  onTextChange: (value: string) => void;
  selectedFile: File | null;
  onFileChange: (file: File | null) => void;
  fileContext: string;
  onFileContextChange: (value: string) => void;
  verificationRequested: boolean;
  onVerificationChange: (checked: boolean) => void;
  loading: boolean;
  error: string | null;
  onSubmitText: () => void;
  onSubmitFile: () => void;
  onCancel?: () => void;
  onRetry: () => void;
}

interface QuickPreScan {
  urls: string[];
  upiHandles: string[];
  gstins: string[];
  urgentCues: string[];
}

function runClientPreScan(text: string): QuickPreScan {
  if (!text.trim()) {
    return { urls: [], upiHandles: [], gstins: [], urgentCues: [] };
  }
  const urlMatches = text.match(/https?:\/\/[^\s"'<>]+|\bwww\.[^\s"'<>]+/gi) ?? [];
  const upiMatches =
    text.match(/\b[a-z0-9._-]{2,}@(?:ok[a-z]+|ybl|ibl|axl|paytm|upi|sbi|hdfcbank|icici|axisbank|kotak)\b/gi) ??
    [];
  const gstinMatches =
    text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/gi) ?? [];

  const cues: string[] = [];
  if (/\b(upi\s*pin|enter\s+pin|mpin)\b/i.test(text)) cues.push("PIN prompt");
  if (/\b(otp|cvv|password)\b/i.test(text)) cues.push("OTP/Credential");
  if (/\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i.test(text)) {
    cues.push("Remote access app");
  }
  if (/\b(qr\s*code|scan\s+.*qr)\b/i.test(text)) cues.push("QR scan request");
  if (/\b(urgent|immediately|blocked|frozen|suspend|expires|disconnect)\b/i.test(text)) {
    cues.push("Urgency pressure");
  }

  return {
    urls: Array.from(new Set(urlMatches)).slice(0, 3),
    upiHandles: Array.from(new Set(upiMatches)).slice(0, 3),
    gstins: Array.from(new Set(gstinMatches)).slice(0, 2),
    urgentCues: cues,
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InputPanel({
  activeTab,
  onTabChange,
  textContent,
  onTextChange,
  selectedFile,
  onFileChange,
  fileContext,
  onFileContextChange,
  verificationRequested,
  onVerificationChange,
  loading,
  error,
  onSubmitText,
  onSubmitFile,
  onCancel,
  onRetry,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [clientFileError, setClientFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const preScan = useMemo(() => runClientPreScan(textContent), [textContent]);
  const hasPreScanSignals =
    preScan.urls.length > 0 ||
    preScan.upiHandles.length > 0 ||
    preScan.gstins.length > 0 ||
    preScan.urgentCues.length > 0;

  useEffect(() => {
    if (selectedFile && selectedFile.type.startsWith("image/")) {
      const url = URL.createObjectURL(selectedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
    return undefined;
  }, [selectedFile]);

  const validateAndSetFile = (file: File | null) => {
    setClientFileError(null);
    if (!file) {
      onFileChange(null);
      return;
    }
    const typeAllowed =
      ALLOWED_TYPES.has(file.type) ||
      ((!file.type || file.type === "application/octet-stream") &&
        ALLOWED_EXTENSIONS.test(file.name));
    if (!typeAllowed) {
      setClientFileError(
        "Unsupported file format. Please upload PNG, JPEG, WEBP, or PDF."
      );
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setClientFileError(
        `File exceeds 5 MB limit (${formatBytes(file.size)}). Please choose a smaller file.`
      );
      return;
    }
    onFileChange(file);
  };

  const onFileChangeRef = useRef(onFileChange);
  const onTabChangeRef = useRef(onTabChange);
  onFileChangeRef.current = onFileChange;
  onTabChangeRef.current = onTabChange;

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/") && ALLOWED_TYPES.has(item.type)) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const ext = item.type.split("/")[1] || "png";
            const file = new File([blob], `pasted-screenshot.${ext}`, {
              type: item.type,
            });
            setClientFileError(null);
            if (file.size > MAX_UPLOAD_BYTES) {
              setClientFileError(
                `File exceeds 5 MB limit (${formatBytes(file.size)}). Please choose a smaller file.`
              );
              return;
            }
            onTabChangeRef.current("file");
            onFileChangeRef.current(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  const handlePasteTextClick = async () => {
    setPasteHint(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && clip.trim()) {
        onTextChange(clip.slice(0, 12000));
      } else {
        setPasteHint("Clipboard is empty.");
        setTimeout(() => setPasteHint(null), 2000);
      }
    } catch {
      setPasteHint("Press Ctrl+V inside the box to paste.");
      setTimeout(() => setPasteHint(null), 2500);
    }
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading && textContent.trim()) {
      e.preventDefault();
      onSubmitText();
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSetFile(dropped);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeTab === "text") {
      onSubmitText();
    } else {
      onSubmitFile();
    }
  };

  const canSubmit =
    !loading &&
    (activeTab === "text"
      ? textContent.trim().length > 0
      : selectedFile !== null && clientFileError === null);

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex border-b border-slate-200 bg-slate-50/80">
        <button
          type="button"
          onClick={() => onTabChange("text")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 text-sm font-semibold transition border-b-2 ${
            activeTab === "text"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Paste Text / URL / UPI ID</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("file")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-4 text-sm font-semibold transition border-b-2 ${
            activeTab === "file"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60"
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Upload Screenshot / PDF Invoice</span>
          {selectedFile && (
            <span className="ml-1 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
              1 file
            </span>
          )}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
        {activeTab === "text" ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="triage-text"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Suspicious SMS, WhatsApp message, URL, UPI collect note, or invoice text
              </label>
              <div className="flex items-center gap-2.5">
                {pasteHint && (
                  <span className="text-[11px] font-medium text-amber-700">
                    {pasteHint}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handlePasteTextClick}
                  disabled={loading}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 transition disabled:opacity-50"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  <span>Paste</span>
                </button>
                {textContent && (
                  <button
                    type="button"
                    onClick={() => onTextChange("")}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 px-2 py-1 text-xs font-medium text-slate-500 transition disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="triage-text"
              rows={5}
              maxLength={12000}
              value={textContent}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder="Paste the message, link, UPI handle, or invoice text here (or press Ctrl+V with a screenshot copied)..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition"
            />

            {/* Instant Client-Side Pre-Scan Bar (inert display — never fetches URLs) */}
            {hasPreScanSignals && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/90 px-3 py-2 text-[11px] animate-fade-slide-up">
                <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600 mr-1">
                  <Radar className="h-3.5 w-3.5 text-indigo-600" />
                  Pre-Scan:
                </span>
                {preScan.urgentCues.map((cue) => (
                  <span
                    key={cue}
                    className="rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 font-semibold text-rose-800"
                  >
                    {cue}
                  </span>
                ))}
                {preScan.urls.map((url) => (
                  <span
                    key={url}
                    className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-amber-900 truncate max-w-[220px]"
                    title="Displayed as plain text only (never fetched)"
                  >
                    URL: {url}
                  </span>
                ))}
                {preScan.upiHandles.map((upi) => (
                  <span
                    key={upi}
                    className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-mono text-indigo-900"
                  >
                    UPI: {upi}
                  </span>
                ))}
                {preScan.gstins.map((gstin) => (
                  <span
                    key={gstin}
                    className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-emerald-900"
                  >
                    GSTIN: {gstin}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Treated strictly as untrusted data • Press{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                  Ctrl+Enter
                </kbd>{" "}
                to analyze
              </span>
              <span className="font-mono">
                {textContent.length.toLocaleString()} / 12,000
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                dragActive
                  ? "border-indigo-600 bg-indigo-50/50 scale-[1.005]"
                  : "border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
              />
              {selectedFile ? (
                <div className="flex flex-col items-center gap-3">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Uploaded screenshot preview"
                      className="max-h-48 rounded-lg border border-slate-200 object-contain bg-white shadow-xs"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                      <FileCheck2 className="h-7 w-7 text-indigo-600" />
                    </div>
                  )}
                  <div className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm text-slate-800 shadow-xs">
                    <span className="font-medium truncate max-w-[220px] sm:max-w-xs">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      ({formatBytes(selectedFile.size)})
                    </span>
                    <button
                      type="button"
                      aria-label="Remove file"
                      onClick={(e) => {
                        e.stopPropagation();
                        validateAndSetFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-slate-400 hover:text-rose-600 transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="h-11 w-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-2.5">
                    <Upload className="h-5 w-5 text-slate-500" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    Drag &amp; drop, paste screenshot (Ctrl+V), or click to upload
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    PNG, JPEG, WEBP, or PDF up to 5 MB (magic-byte verified)
                  </p>
                </>
              )}
            </div>

            {clientFileError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                {clientFileError}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="file-context"
                  className="block text-xs font-medium text-slate-600"
                >
                  Optional context (where did you receive this?)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CONTEXT_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onFileContextChange(`Received via ${chip}`)}
                      className="rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="file-context"
                type="text"
                maxLength={500}
                value={fileContext}
                onChange={(e) => onFileContextChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                  }
                }}
                placeholder="e.g., Received on WhatsApp claiming electricity disconnection notice"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 border-t border-slate-100">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none pt-1 sm:pt-0">
            <input
              type="checkbox"
              checked={verificationRequested}
              onChange={(e) => onVerificationChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <SearchCheck className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>Verify organization/domain via Google Search grounding</span>
          </label>

          <div className="flex items-center gap-2">
            {loading && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-700 font-semibold text-sm px-3.5 py-2.5 transition"
              >
                <StopCircle className="h-4 w-4" />
                <span>Cancel</span>
              </button>
            )}
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm px-5 py-2.5 transition shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <span>Analyze Risk</span>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 animate-fade-slide-up"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 shrink-0 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
