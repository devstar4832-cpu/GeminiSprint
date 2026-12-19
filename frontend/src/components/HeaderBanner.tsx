import { ShieldCheck, AlertTriangle } from "lucide-react";

export function HeaderBanner() {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              KavachPay AI
            </h1>
            <p className="text-sm text-slate-300">
              UPI, Phishing &amp; Invoice Scam Shield
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-slate-800/90 border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>
            Decision-support triage only • Never share OTPs or enter UPI PIN to
            receive money.
          </span>
        </div>
      </div>
    </header>
  );
}
