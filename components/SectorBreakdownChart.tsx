import type { SectorTotal } from "@/lib/loans";
import { formatCompactEUR } from "@/lib/format";

type SectorBreakdownChartProps = {
  data: SectorTotal[];
};

export function SectorBreakdownChart({ data }: SectorBreakdownChartProps) {
  const max = Math.max(...data.map((d) => d.totalSignedAmount));

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
      <div className="mb-6">
        <h2 className="font-semibold text-slate-900 text-lg">
          Commitments by sector
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Total signed amount · projects spanning multiple sectors are
          counted toward each
        </p>
      </div>
      <div className="space-y-3">
        {data.map((d) => (
          <div key={d.sector} className="group flex items-center gap-3">
            <div
              className="w-48 shrink-0 text-sm text-slate-700 truncate"
              title={d.sector}
            >
              {d.sector}
            </div>
            <div className="flex-1 h-5 rounded bg-slate-100 transition-colors group-hover:bg-slate-50">
              <div
                className="h-full rounded bg-brand-600 transition-colors group-hover:bg-brand-700"
                style={{ width: `${(d.totalSignedAmount / max) * 100}%` }}
              />
            </div>
            <div className="w-20 shrink-0 text-right font-mono text-xs text-slate-500 tabular-nums">
              {formatCompactEUR(d.totalSignedAmount)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
