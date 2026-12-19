import { useRef, useState } from "react";
import {
  analyzeFile,
  analyzeFileStream,
  analyzeText,
  analyzeTextStream,
  HttpApiError,
} from "./api";
import { HeaderBanner } from "./components/HeaderBanner";
import { InputPanel, type InputTab } from "./components/InputPanel";
import { ResultDashboard } from "./components/ResultDashboard";
import { SampleBar } from "./components/SampleBar";
import { ThinkingPanel } from "./components/ThinkingPanel";
import type { AnalysisResponse, SampleScenario } from "./types";

const PROGRESS_STAGES = [
  { id: "reading", label: "Reading Input" },
  { id: "extracting", label: "AI Extraction" },
  { id: "rules_and_grounding", label: "Rules & Verification" },
];

export function App() {
  const [activeTab, setActiveTab] = useState<InputTab>("text");
  const [textContent, setTextContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContext, setFileContext] = useState("");
  const [verificationRequested, setVerificationRequested] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [liveThinking, setLiveThinking] = useState("");
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [streamStage, setStreamStage] = useState<string>("reading");
  const [thinkingOpen, setThinkingOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const beginRequest = (): AbortController => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setResult(null);
    setLiveThinking("");
    setStreamStage("reading");
    setThinkingOpen(false);
    return controller;
  };

  const runTextAnalysis = async (content: string, verify: boolean) => {
    const controller = beginRequest();
    setStreamStatus("Connecting to Gemini stream...");
    try {
      let data: AnalysisResponse;
      try {
        data = await analyzeTextStream(content, verify, {
          signal: controller.signal,
          onStatus: (stage, msg) => {
            setStreamStage(stage);
            setStreamStatus(msg);
          },
          onThinkingDelta: (delta) => setLiveThinking((prev) => prev + delta),
        });
      } catch (streamErr) {
        if (controller.signal.aborted || streamErr instanceof HttpApiError) {
          throw streamErr;
        }
        // Fallback to non-streaming endpoint if SSE transport fails on a buffering proxy
        setStreamStage("extracting");
        setStreamStatus("Retrying via standard response...");
        data = await analyzeText(content, verify, controller.signal);
      }
      if (!controller.signal.aborted) {
        setResult(data);
        if (!liveThinking && data.agent_thinking) {
          setLiveThinking(data.agent_thinking);
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to analyze text input."
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setStreamStatus(null);
      }
    }
  };

  const runFileAnalysis = async () => {
    if (!selectedFile) return;
    const controller = beginRequest();
    setStreamStatus("Uploading artifact & streaming Gemini thoughts...");
    try {
      let data: AnalysisResponse;
      try {
        data = await analyzeFileStream(
          selectedFile,
          verificationRequested,
          fileContext,
          {
            signal: controller.signal,
            onStatus: (stage, msg) => {
              setStreamStage(stage);
              setStreamStatus(msg);
            },
            onThinkingDelta: (delta) => setLiveThinking((prev) => prev + delta),
          }
        );
      } catch (streamErr) {
        if (controller.signal.aborted || streamErr instanceof HttpApiError) {
          throw streamErr;
        }
        setStreamStage("extracting");
        setStreamStatus("Retrying via standard response...");
        data = await analyzeFile(
          selectedFile,
          verificationRequested,
          fileContext,
          controller.signal
        );
      }
      if (!controller.signal.aborted) {
        setResult(data);
        if (!liveThinking && data.agent_thinking) {
          setLiveThinking(data.agent_thinking);
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to analyze uploaded file."
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setStreamStatus(null);
      }
    }
  };

  const handleSelectSample = (sample: SampleScenario) => {
    setActiveTab("text");
    setTextContent(sample.content);
    setVerificationRequested(sample.verificationRecommended);
    void runTextAnalysis(sample.content, sample.verificationRecommended);
  };

  const handleRetry = () => {
    if (activeTab === "text" && textContent.trim()) {
      void runTextAnalysis(textContent, verificationRequested);
    } else if (activeTab === "file" && selectedFile) {
      void runFileAnalysis();
    }
  };

  const activeStageIdx = Math.max(
    0,
    PROGRESS_STAGES.findIndex((s) => s.id === streamStage)
  );
  const showThinkingPanel = loading || Boolean(result) || Boolean(liveThinking);
  const thinkingText = result?.agent_thinking ?? (liveThinking || null);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <HeaderBanner />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <SampleBar onSelectSample={handleSelectSample} disabled={loading} />

        <InputPanel
          activeTab={activeTab}
          onTabChange={setActiveTab}
          textContent={textContent}
          onTextChange={setTextContent}
          selectedFile={selectedFile}
          onFileChange={setSelectedFile}
          fileContext={fileContext}
          onFileContextChange={setFileContext}
          verificationRequested={verificationRequested}
          onVerificationChange={setVerificationRequested}
          loading={loading}
          error={error}
          onSubmitText={() =>
            void runTextAnalysis(textContent, verificationRequested)
          }
          onSubmitFile={() => void runFileAnalysis()}
          onRetry={handleRetry}
        />

        {loading && (
          <section
            aria-label="Analysis progress"
            className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm"
          >
            <ol className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-semibold">
              {PROGRESS_STAGES.map((stage, idx) => {
                const isDone = idx < activeStageIdx;
                const isCurrent = idx === activeStageIdx;
                return (
                  <li
                    key={stage.id}
                    className={`inline-flex items-center gap-1.5 ${
                      isDone
                        ? "text-emerald-700"
                        : isCurrent
                        ? "text-slate-900"
                        : "text-slate-400"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : isCurrent
                          ? "bg-slate-900 text-white animate-pulse"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span>{stage.label}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Single persistent ResultDashboard + ThinkingPanel prevents scroll/remount jump */}
        {result && <ResultDashboard result={result} />}

        {showThinkingPanel && (
          <ThinkingPanel
            thinking={thinkingText}
            isOpen={thinkingOpen}
            onToggle={() => setThinkingOpen((prev) => !prev)}
            isStreaming={loading}
            statusMessage={streamStatus}
          />
        )}
      </main>
    </div>
  );
}

export default App;
