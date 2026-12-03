import Link from "next/link";
import { AppHeader } from "../../components/AppHeader";
import { formatCompactEUR } from "../../lib/format";
import { getLoans, type Loan } from "../../lib/loans";

type Query = Record<string, string | string[] | undefined>;
type Row = { loan: Loan; id: number };
const PAGE_SIZE = 25;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function years(loan: Loan): number[] {
  const dates = Array.isArray(loan.signatureDate) ? loan.signatureDate : [loan.signatureDate];
  return dates.map((date) => Number(date.split("/")[2])).filter(Number.isInteger);
}

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const q = first(query.q).trim();
  const country = first(query.country);
  const sector = first(query.sector);
  const year = first(query.year);
  const min = first(query.min);
  const sort = first(query.sort) || "amount_desc";
  const minMillions = min === "" ? 0 : Number(min);
  const pageRequested = Number(first(query.page));

  const loans = getLoans();
  const countries = [...new Set(loans.flatMap((loan) => loan.country.split(";").map((part) => part.trim()).filter(Boolean)))].sort();
  const sectors = [...new Set(loans.flatMap((loan) => loan.sector.split(";").map((part) => part.trim()).filter(Boolean)))].sort();
  const availableYears = [...new Set(loans.flatMap(years))].filter((value) => value >= 2000 && value <= 2026).sort((a, b) => b - a);

  const matches: Row[] = loans.map((loan, id) => ({ loan, id })).filter(({ loan }) => {
    if (q && !`${loan.name} ${loan.description} ${loan.country} ${loan.sector}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (country && !loan.country.split(";").some((part) => part.trim() === country)) return false;
    if (sector && !loan.sector.split(";").some((part) => part.trim() === sector)) return false;
    if (year && !years(loan).includes(Number(year))) return false;
    if (min && (!Number.isFinite(minMillions) || loan.amount < minMillions * 1e6)) return false;
    return true;
  });

  matches.sort((a, b) => {
    if (sort === "amount_asc") return a.loan.amount - b.loan.amount;
    if (sort === "name") return a.loan.name.localeCompare(b.loan.name);
    if (sort === "year_desc") return (Math.max(...years(b.loan), 0) - Math.max(...years(a.loan), 0)) || b.loan.amount - a.loan.amount;
    return b.loan.amount - a.loan.amount;
  });

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Number.isInteger(pageRequested) && pageRequested > 0 ? Math.min(pageRequested, pageCount) : 1;
  const visible = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalAmount = matches.reduce((sum, { loan }) => sum + loan.amount, 0);
  const pageHref = (nextPage: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ q, country, sector, year, min, sort })) if (value) params.set(key, value);
    params.set("page", String(nextPage));
    return `/portfolio?${params.toString()}`;
  };

  return (
    <div className="flex flex-col flex-1 bg-slate-50">
      <AppHeader active="portfolio" />
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">EIB loan signatures</div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Portfolio</h1>
            <p className="mt-1 text-sm text-slate-500">Explore the bundled project records behind the overview. This teaching dataset is not a live EIB feed.</p>
          </div>
          <a href="/api/portfolio/export" className="h-9 px-3.5 inline-flex items-center rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 shadow-xs">Download CSV</a>
        </div>

        <form action="/portfolio" method="get" className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <label className="lg:col-span-2 text-xs font-semibold text-slate-600">Search projects
            <input name="q" type="search" defaultValue={q} placeholder="Name, description, sector..." className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold text-slate-600">Country
            <select name="country" defaultValue={country} className="mt-1.5 w-full h-10 px-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"><option value="">All countries</option>{countries.map((value) => <option key={value}>{value}</option>)}</select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Sector
            <select name="sector" defaultValue={sector} className="mt-1.5 w-full h-10 px-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"><option value="">All sectors</option>{sectors.map((value) => <option key={value}>{value}</option>)}</select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Year
            <select name="year" defaultValue={year} className="mt-1.5 w-full h-10 px-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"><option value="">All years</option>{availableYears.map((value) => <option key={value}>{value}</option>)}</select>
          </label>
          <label className="text-xs font-semibold text-slate-600">Minimum €m
            <input name="min" type="number" min="0" step="0.1" defaultValue={min} placeholder="Any" className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold text-slate-600">Sort by
            <select name="sort" defaultValue={sort} className="mt-1.5 w-full h-10 px-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"><option value="amount_desc">Largest first</option><option value="amount_asc">Smallest first</option><option value="year_desc">Newest first</option><option value="name">Project name</option></select>
          </label>
          <div className="lg:col-span-5 flex items-center gap-3">
            <button type="submit" className="h-10 px-5 rounded-lg text-sm font-medium text-white bg-brand hover:bg-brand-700">Apply filters</button>
            <Link href="/portfolio" className="text-sm text-slate-500 hover:text-slate-900">Clear</Link>
          </div>
        </form>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-slate-600"><strong className="text-slate-900">{matches.length.toLocaleString()}</strong> projects · <strong className="text-slate-900">{formatCompactEUR(totalAmount)}</strong> signed amount</p>
          <span className="text-xs text-slate-500">Page {page} of {pageCount}</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200"><tr><th className="px-5 py-4">Project</th><th className="px-5 py-4">Country</th><th className="px-5 py-4">Sector</th><th className="px-5 py-4">Year</th><th className="px-5 py-4 text-right">Signed amount</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map(({ loan, id }) => <tr key={id} className="hover:bg-slate-50">
                <td className="px-5 py-4 max-w-[320px]"><Link href={`/portfolio/${id}`} className="font-semibold text-slate-900 hover:text-brand-700">{loan.name}</Link><div className="text-xs text-slate-500 mt-1 line-clamp-2">{loan.description}</div></td>
                <td className="px-5 py-4 text-slate-600">{loan.country || "—"}</td>
                <td className="px-5 py-4 text-slate-600">{loan.sector || "—"}</td>
                <td className="px-5 py-4 font-mono text-slate-600">{years(loan).join(", ") || "—"}</td>
                <td className="px-5 py-4 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">{formatCompactEUR(loan.amount)}</td>
              </tr>)}
              {visible.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-slate-500">No projects match these filters. Try a broader search.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={pageHref(page - 1)} className="text-brand-700 font-medium hover:underline">← Previous</Link> : <span />}
          {page < pageCount ? <Link href={pageHref(page + 1)} className="text-brand-700 font-medium hover:underline">Next →</Link> : <span />}
        </div>
      </main>
    </div>
  );
}
