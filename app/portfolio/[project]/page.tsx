import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "../../../components/AppHeader";
import { formatCompactEUR } from "../../../lib/format";
import { getLoans } from "../../../lib/loans";

export default async function ProjectPage({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const id = Number(project);
  const loans = getLoans();
  if (!Number.isInteger(id) || id < 0 || id >= loans.length) notFound();
  const loan = loans[id];
  const dates = Array.isArray(loan.signatureDate) ? loan.signatureDate : [loan.signatureDate];

  return (
    <div className="flex flex-col flex-1 bg-slate-50">
      <AppHeader active="portfolio" />
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <Link href="/portfolio" className="text-sm font-medium text-brand-700 hover:underline">← Back to portfolio</Link>
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8">
          <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">EIB portfolio project</div>
          <h1 className="text-2xl font-semibold text-slate-900">{loan.name}</h1>
          <p className="mt-3 text-3xl font-mono font-semibold text-slate-900">{formatCompactEUR(loan.amount)}</p>
          <p className="mt-1 text-xs text-slate-500">Signed amount; this is not necessarily the total project cost or amount disbursed.</p>
          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-slate-200 pt-6">
            <div><dt className="text-xs uppercase tracking-wide font-semibold text-slate-500">Country or territory</dt><dd className="mt-1 text-sm text-slate-900">{loan.country || "—"}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide font-semibold text-slate-500">Region</dt><dd className="mt-1 text-sm text-slate-900">{loan.region || "—"}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide font-semibold text-slate-500">Sector</dt><dd className="mt-1 text-sm text-slate-900">{loan.sector || "—"}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide font-semibold text-slate-500">Signature date{dates.length === 1 ? "" : "s"}</dt><dd className="mt-1 text-sm text-slate-900">{dates.filter(Boolean).join(", ") || "—"}</dd></div>
          </dl>
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="font-semibold text-slate-900">Project description</h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">{loan.description || "No description was supplied in the dataset."}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
