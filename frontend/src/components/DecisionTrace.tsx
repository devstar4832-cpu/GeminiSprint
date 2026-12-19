import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, ListChecks } from "lucide-react";
import { UI_COPY, type AppLanguage } from "../i18n";

interface DecisionTraceProps {
  steps: string[];
  language?: AppLanguage;
}

export function DecisionTrace({ steps, language = "en" }: DecisionTraceProps) {
  const copy = UI_COPY[language];
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (steps.length === 0) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(steps.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked on insecure origins
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 transition"
      >
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-slate-600" />
          <span className="text-sm font-semibold text-slate-900">
            {copy.traceHeading}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-slate-200 bg-slate-50/70 px-4 sm:px-5 py-4 space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{copy.copiedTrace}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copy.copyTrace}</span>
                </>
              )}
            </button>
          </div>
          <ol className="space-y-2 text-xs sm:text-sm text-slate-700 font-mono">
            {steps.map((step, idx) => (
              <li
                key={idx}
                className="rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 leading-relaxed"
              >
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
