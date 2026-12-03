import { AppHeader } from "../components/AppHeader";
import { getLoans, getSectorBreakdown, getYearlyTrend, getTopProjects } from "../lib/loans";
import { SectorBreakdownChart } from "../components/SectorBreakdownChart";
import { YearlyTrendChart } from "../components/YearlyTrendChart";
import { TopRecipientsList } from "../components/TopRecipientsList";
import Link from "next/link";

export default function Home() {
  const loans = getLoans();

  // Compute metrics
  const totalAmount = loans.reduce((sum, loan) => sum + loan.amount, 0);
  const numProjects = loans.length;
  const avgTicket = numProjects > 0 ? totalAmount / numProjects : 0;

  // Compute unique countries
  const countries = new Set<string>();
  for (const loan of loans) {
    if (loan.country) {
      loan.country.split(";").forEach((c) => {
        const trimmed = c.trim();
        if (trimmed) countries.add(trimmed);
      });
    }
  }
  const numCountries = countries.size;

  const sectorBreakdown = getSectorBreakdown();
  const yearlyTrend = getYearlyTrend();
  const topProjects = getTopProjects();

  // Format metrics
  const formattedTotal = `€${(totalAmount / 1e9).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}B`;
  
  const formattedProjects = numProjects.toLocaleString();
  
  const formattedAvgTicket = `€${(avgTicket / 1e6).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}M`;
  
  const formattedCountries = numCountries.toLocaleString();

  return (
    <div className="flex flex-col flex-1 bg-slate-50">
      {/* APP SHELL HEADER */}
      <AppHeader active="overview" />

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* PAGE HEADER */}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">
              DATA: EIB LOAN SIGNATURES
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Portfolio Overview
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Explore the projects, sectors, and signature amounts in a bundled EIB dataset.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a href="/api/portfolio/export" className="h-9 px-3.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 shadow-xs transition-colors inline-flex items-center">
              Export data
            </a>
            <Link href="/analysis" className="h-9 px-3.5 rounded-lg text-sm font-medium text-white bg-brand hover:bg-brand-700 shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New analysis
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-brand-200 bg-brand-50 px-5 py-4 text-sm text-brand-900">
          <span className="font-semibold">Built for learning.</span> These charts show how the bundled records can be explored; they are not a live view of EIB activity. Try the analysis to see how project details and data selection shape an AI response.
        </div>

        {/* STAT CARDS ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Signed Amount */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="text-sm font-medium text-slate-500">Total signed amount</div>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formattedTotal}
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
              Across bundled records
            </div>
          </div>

          {/* Card 2: Unique Projects */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="text-sm font-medium text-slate-500">Unique projects</div>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formattedProjects}
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 15l6-6 6 6" />
              </svg>
              Bundled dataset
            </div>
          </div>

          {/* Card 3: Average Ticket */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="text-sm font-medium text-slate-500">Average ticket</div>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formattedAvgTicket}
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
              Per project average
            </div>
          </div>

          {/* Card 4: Countries Covered */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between">
            <div>
              <div className="text-sm font-medium text-slate-500">Countries covered</div>
              <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formattedCountries}
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-info">
              <span className="w-1.5 h-1.5 rounded-full bg-info"></span>
              Global reach
            </div>
          </div>
        </div>

        <SectorBreakdownChart data={sectorBreakdown} />
        <YearlyTrendChart data={yearlyTrend} />
        <TopRecipientsList data={topProjects} />
      </main>
    </div>
  );
}
