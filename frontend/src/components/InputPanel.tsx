import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  FileText,
  Upload,
  SearchCheck,
  Loader2,
  AlertCircle,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp|pdf)$/i;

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
  onRetry: () => void;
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
  onRetry,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [clientFileError, setClientFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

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
      <div className="flex border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => onTabChange("text")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold transition border-b-2 ${
            activeTab === "text"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Paste Text / URL / UPI ID</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("file")}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold transition border-b-2 ${
            activeTab === "file"
              ? "border-slate-900 text-slate-900 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Upload Screenshot / PDF Invoice</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
        {activeTab === "text" ? (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="triage-text"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Suspicious SMS, WhatsApp message, URL, UPI collect note, or invoice text
              </label>
              {textContent && (
                <button
                  type="button"
                  onClick={() => onTextChange("")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 transition shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            <textarea
              id="triage-text"
              rows={5}
              maxLength={12000}
              value={textContent}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Paste the message, link, UPI handle, or invoice text here (or press Ctrl+V with a screenshot copied)..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            <div className="mt-1.5 flex justify-between text-xs text-slate-400">
              <span>Treated strictly as untrusted data. Never fetched by backend.</span>
              <span>{textContent.length.toLocaleString()} / 12,000</span>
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
              className={`cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-slate-900 bg-slate-100"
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
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Uploaded screenshot preview"
                      className="max-h-40 rounded-lg border border-slate-200 object-contain bg-white shadow-xs"
                    />
                  )}
                  <div className="inline-flex items-center gap-2 rounded-md bg-white border border-slate-200 px-3 py-1.5 text-sm text-slate-800 shadow-xs">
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
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-7 w-7 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">
                    Drag &amp; drop, paste (Ctrl+V), or click to upload a screenshot / PDF invoice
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

            <div>
              <label
                htmlFor="file-context"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Optional context (e.g., where you received this screenshot or invoice)
              </label>
              <input
                id="file-context"
                type="text"
                maxLength={500}
                value={fileContext}
                onChange={(e) => onFileContextChange(e.target.value)}
                placeholder="e.g., Received on WhatsApp claiming to be electricity disconnection notice"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={verificationRequested}
              onChange={(e) => onVerificationChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <SearchCheck className="h-4 w-4 text-slate-500 shrink-0" />
            <span>Verify organization/domain via Google Search grounding</span>
          </label>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm px-5 py-2.5 transition shadow-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing evidence &amp; running rules...</span>
              </>
            ) : (
              <span>Analyze Risk</span>
            )}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 shrink-0"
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
