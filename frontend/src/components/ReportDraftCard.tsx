import { useState } from "react";
import { Copy, Check, PhoneCall, ExternalLink } from "lucide-react";
import { UI_COPY, type AppLanguage } from "../i18n";
import type { IncidentReportDraft } from "../types";

interface ReportDraftCardProps {
  draft: IncidentReportDraft;
  language?: AppLanguage;
}

export function ReportDraftCard({ draft, language = "en" }: ReportDraftCardProps) {
  const copy = UI_COPY[language];
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const fullText = `Helpline: ${draft.helpline}\nSubject: ${draft.subject}\n\n${draft.body}`;

  const handleCopy = async () => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-900 text-white px-4 sm:px-5 py-3.5">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-rose-400 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold">
              {copy.reportHeading} ({draft.helpline})
            </h3>
            <p className="text-xs text-slate-300">
              {copy.reportSub}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:1930"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>{copy.call1930}</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{copy.copyDraft}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        {copyError && (
          <p className="rounded-md bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
            Clipboard access was blocked by your browser — please select and copy the text below manually.
          </p>
        )}
        <p className="text-xs font-semibold text-slate-700">
          Subject: <span className="font-normal text-slate-900">{draft.subject}</span>
        </p>
        <pre className="whitespace-pre-wrap select-all rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-800 font-mono leading-relaxed">
          {draft.body}
        </pre>

        <div className="flex flex-wrap gap-2 pt-1 text-xs">
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 font-medium text-slate-800 transition"
          >
            <span>Open cybercrime.gov.in</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
          <a
            href="https://sancharsaathi.gov.in/sfc/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 font-medium text-slate-800 transition"
          >
            <span>Report SMS/Call on Chakshu</span>
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>
        </div>
      </div>
    </section>
  );
}
