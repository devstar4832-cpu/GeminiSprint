import { Sparkles } from "lucide-react";
import { SAMPLE_SCENARIOS } from "../data/samples";
import type { SampleScenario } from "../types";

interface SampleBarProps {
  onSelectSample: (sample: SampleScenario) => void;
  disabled: boolean;
}

export function SampleBar({ onSelectSample, disabled }: SampleBarProps) {
  return (
    <section
      aria-label="Sample fraud triage scenarios"
      className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-800">
            1-Click Indian Scam &amp; Control Scenarios
          </h2>
        </div>
        <span className="text-xs text-slate-500 hidden sm:inline">
          Click any scenario to load &amp; analyze
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {SAMPLE_SCENARIOS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectSample(sample)}
            className="text-left rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition p-3 flex flex-col justify-between gap-1.5"
          >
            <span className="inline-block w-fit rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {sample.badge}
            </span>
            <span className="text-xs font-medium text-slate-900 leading-snug">
              {sample.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
