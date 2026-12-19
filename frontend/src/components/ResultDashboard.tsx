import {
  ShieldAlert,
  ShieldQuestion,
  ShieldCheck,
  CheckCircle2,
  FileWarning,
  Globe,
  ExternalLink,
  HelpCircle,
  ArrowRight,
  Info,
  PhoneCall,
  AlertTriangle,
} from "lucide-react";
import type { AnalysisResponse, IndicatorSeverity, RiskCategory } from "../types";
import { DecisionTrace } from "./DecisionTrace";
import { ReportDraftCard } from "./ReportDraftCard";

interface ResultDashboardProps {
  result: AnalysisResponse;
}

const CATEGORY_STYLES: Record<
  RiskCategory,
  {
    outer: string;
    topBar: string;
    headline: string;
    actionCallout: string;
    actionText: string;
    chip: string;
    Icon: typeof ShieldAlert;
  }
> = {
  HIGH_RISK: {
    outer: "border-2 border-rose-500 bg-rose-50/90 shadow-md",
    topBar: "bg-rose-700 text-white",
    headline: "STOP — LIKELY SCAM (DO NOT PAY OR SHARE)",
    actionCallout: "bg-rose-100 border-rose-300 text-rose-950",
    actionText:
      "Do NOT enter UPI PIN, scan QR, share OTP, or click links. If money was sent, call 1930 immediately.",
    chip: "bg-white border-rose-300 text-rose-900",
    Icon: ShieldAlert,
  },
  VERIFY_INDEPENDENTLY: {
    outer: "border-2 border-amber-500 bg-amber-50/90 shadow-md",
    topBar: "bg-amber-600 text-white",
    headline: "PAUSE — VERIFY BEFORE ACTING",
    actionCallout: "bg-amber-100 border-amber-300 text-amber-950",
    actionText:
      "Do NOT use links or phone numbers from this message. Open your official bank/UPI app directly to check.",
    chip: "bg-white border-amber-300 text-amber-900",
    Icon: ShieldQuestion,
  },
  SAFE_LOOKING: {
    outer: "border-2 border-emerald-500 bg-emerald-50/90 shadow-md",
    topBar: "bg-emerald-700 text-white",
    headline: "LOOKS SAFE — NO SCAM SIGNALS FOUND",
    actionCallout: "bg-emerald-100 border-emerald-300 text-emerald-950",
    actionText:
      "No known scam triggers detected. Still confirm unrecognized transactions directly inside your official bank app.",
    chip: "bg-white border-emerald-300 text-emerald-900",
    Icon: ShieldCheck,
  },
};

const SEVERITY_BADGE: Record<IndicatorSeverity, string> = {
  high: "bg-rose-100 text-rose-800 border-rose-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

const GROUNDING_STATUS_LABEL: Record<string, { text: string; classes: string }> = {
  corroborated: {
    text: "Corroborated via Search",
    classes: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  not_independently_confirmed: {
    text: "Not Independently Confirmed",
    classes: "bg-amber-100 text-amber-800 border-amber-200",
  },
  unavailable: {
    text: "Search Check Unavailable",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
  not_requested: {
    text: "Not Requested",
    classes: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function ResultDashboard({ result }: ResultDashboardProps) {
  const theme = CATEGORY_STYLES[result.risk_category];
  const CategoryIcon = theme.Icon;
  const groundingBadge =
    GROUNDING_STATUS_LABEL[result.verification.status] ??
    GROUNDING_STATUS_LABEL.unavailable;

  return (
    <div className="space-y-5">
      {/* One-Pass Verdict Hero Card */}
      <section
        role="status"
        aria-live="polite"
        className={`rounded-xl overflow-hidden ${theme.outer}`}
      >
        {/* High-Contrast Top Signal Strip */}
        <div
          className={`px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 ${theme.topBar}`}
        >
          <div className="flex items-center gap-2.5">
            <CategoryIcon className="h-6 w-6 shrink-0" />
            <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase">
              {theme.headline}
            </span>
          </div>
          <span className="rounded-md bg-black/20 px-2.5 py-1 text-xs font-mono font-bold tracking-wider">
            {result.risk_category}
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {result.status === "partial_fallback" && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-100/90 px-3.5 py-2.5 text-xs font-medium text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
              <span>
                Gemini AI extraction was temporarily unavailable, so this result is based on instant deterministic safety rules, URL parsing, and GSTIN checks. Retry shortly for full AI analysis.
              </span>
            </div>
          )}

          {/* Immediate Action Box — readable in 1 second */}
          <div
            className={`rounded-lg border px-4 py-3 space-y-2.5 ${theme.actionCallout}`}
          >
            <div className="flex items-start gap-2.5">
              <ArrowRight className="h-5 w-5 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                  What to do right now
                </p>
                <p className="text-sm sm:text-base font-bold leading-snug">
                  {theme.actionText}
                </p>
              </div>
            </div>

            {result.risk_category === "HIGH_RISK" && (
              <div className="flex flex-wrap gap-2 pl-7">
                <a
                  href="tel:1930"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-xs font-bold text-white transition"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>Call 1930 Helpline</span>
                </a>
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-900 transition"
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://sancharsaathi.gov.in/sfc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-900 transition"
                >
                  <span>Chakshu Report</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {/* At-a-Glance Trigger Chips */}
          {result.indicators.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Why:
              </span>
              {result.indicators.map((ind, idx) => (
                <span
                  key={`chip-${ind.code}-${idx}`}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${theme.chip}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      ind.severity === "high"
                        ? "bg-rose-600"
                        : ind.severity === "medium"
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    }`}
                  />
                  {ind.title}
                </span>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Why:
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                0 fraud indicators triggered ({result.safe_signals.length} safety checks passed)
              </span>
            </div>
          )}

          {/* Concise 1-sentence summary + label */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pt-0.5">
            <p className="text-sm text-slate-800 leading-relaxed">
              <span className="font-semibold text-slate-900">
                {result.heuristic_level_label}:{" "}
              </span>
              {result.summary}
            </p>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              ID: {result.analysis_id.slice(0, 8)}
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-white/80 border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600">
            <Info className="h-3.5 w-3.5 text-slate-500 mt-0.5 shrink-0" />
            <span>{result.disclaimer}</span>
          </div>
        </div>
      </section>

      {/* Matched Risk Indicators */}
      {result.indicators.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Matched Risk Indicators ({result.indicators.length})
          </h3>
          <div className="space-y-3">
            {result.indicators.map((ind, idx) => (
              <div
                key={`${ind.code}-${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${SEVERITY_BADGE[ind.severity]}`}
                  >
                    {ind.severity}
                  </span>
                  <span
                    title={`Rule ID: ${ind.code}`}
                    className="text-sm font-semibold text-slate-900"
                  >
                    {ind.title}
                  </span>
                </div>

                <div className="rounded-md bg-white border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-800 break-words">
                  Evidence: &ldquo;{ind.evidence}&rdquo;
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {ind.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Safe Signals */}
      {result.safe_signals.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Checks Passed (Safe Signals)
          </h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {result.safe_signals.map((signal, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-lg bg-emerald-50/60 border border-emerald-200/80 px-3 py-2 text-xs sm:text-sm text-emerald-950"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{signal}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Invoice GSTIN & Arithmetic Audit */}
      {result.invoice_audit && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Deterministic Invoice &amp; GSTIN Audit
              </h3>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              {result.invoice_audit.gstin_valid_format === true && (
                <span className="rounded-md bg-emerald-100 text-emerald-800 px-2.5 py-0.5">
                  GSTIN Checksum Valid
                </span>
              )}
              {result.invoice_audit.gstin_valid_format === false && (
                <span className="rounded-md bg-rose-100 text-rose-800 px-2.5 py-0.5">
                  GSTIN Invalid
                </span>
              )}
              {result.invoice_audit.gstin_valid_format === null && (
                <span className="rounded-md bg-slate-100 text-slate-700 px-2.5 py-0.5">
                  No GSTIN Provided
                </span>
              )}
              <span className="rounded-md bg-slate-100 text-slate-700 px-2.5 py-0.5">
                {result.invoice_audit.math_checked
                  ? "Arithmetic Audited"
                  : "Insufficient Totals for Math Check"}
              </span>
            </div>
          </div>

          {result.invoice_audit.discrepancies.length > 0 ? (
            <ul className="space-y-1.5">
              {result.invoice_audit.discrepancies.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs sm:text-sm text-rose-900"
                >
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
              No GSTIN checksum, slab, or arithmetic discrepancies detected.
            </p>
          )}
        </section>
      )}

      {/* Google Search Grounding Card (hidden when not requested to reduce noise) */}
      {result.verification.status !== "not_requested" && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Google Search Grounding Verification
              </h3>
            </div>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${groundingBadge.classes}`}
            >
              {groundingBadge.text}
            </span>
          </div>

          <p className="text-sm text-slate-700">
            {result.verification.summary ?? "Verification completed."}
          </p>

          {result.verification.sources.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {result.verification.sources.map((src, idx) => (
                <a
                  key={`${src.url}-${idx}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 transition"
                >
                  <span className="truncate max-w-[240px]">{src.title}</span>
                  <ExternalLink className="h-3 w-3 text-slate-500 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Recommended Actions & Uncertainties Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Recommended Next Steps
          </h3>
          <ul className="space-y-2">
            {result.recommended_actions.map((action, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed"
              >
                <ArrowRight className="h-4 w-4 text-slate-500 mt-1 shrink-0" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Uncertainties &amp; Limits
            </h3>
          </div>
          {result.uncertainties.length > 0 ? (
            <ul className="space-y-2 list-disc list-inside text-sm text-slate-700 leading-relaxed">
              {result.uncertainties.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              No major extraction ambiguities noted, though sender identity outside official channels remains unverified.
            </p>
          )}
        </section>
      </div>

      {/* 1930 Report Draft */}
      {result.report_draft && <ReportDraftCard draft={result.report_draft} />}

      {/* Collapsible Decision Trace */}
      <DecisionTrace steps={result.decision_trace} />
    </div>
  );
}
