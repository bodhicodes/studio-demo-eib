import type { Loan } from "@/lib/loans";
import { formatCompactEUR } from "@/lib/format";

type TopRecipientsListProps = {
  data: Loan[];
};

export function TopRecipientsList({ data }: TopRecipientsListProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
      <div className="mb-6">
        <h2 className="font-semibold text-slate-900 text-lg">Top recipients</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Top 10 individual projects by signed amount
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4 w-12 text-center">#</th>
              <th className="py-3 px-4">Project</th>
              <th className="py-3 px-4">Country</th>
              <th className="py-3 px-4 text-right">Signed Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((loan, index) => (
              <tr
                key={`${loan.name}-${index}`}
                className="group hover:bg-slate-50 transition-colors"
              >
                <td className="py-4 px-4 text-center font-mono text-xs text-slate-500">
                  {index + 1}
                </td>
                <td className="py-4 px-4">
                  <div
                    className="font-medium text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-1"
                    title={loan.name}
                  >
                    {loan.name}
                  </div>
                  <div
                    className="text-xs text-slate-500 mt-0.5 line-clamp-1"
                    title={loan.sector}
                  >
                    {loan.sector}
                  </div>
                </td>
                <td className="py-4 px-4 text-slate-700">{loan.country}</td>
                <td className="py-4 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCompactEUR(loan.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
