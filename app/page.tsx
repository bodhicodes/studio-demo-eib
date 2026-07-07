import { getLoans } from "../lib/loans";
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

  // Compute commitments by sector
  const sectorAmounts: { [key: string]: number } = {};
  for (const loan of loans) {
    if (loan.sector) {
      loan.sector.split(";").forEach((s) => {
        const trimmed = s.trim();
        if (trimmed) {
          sectorAmounts[trimmed] = (sectorAmounts[trimmed] || 0) + loan.amount;
        }
      });
    }
  }

  // Sort and take top 6
  const topSectors = Object.entries(sectorAmounts)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // Compute commitments by year
  const yearlyAmounts: { [year: number]: number } = {};
  for (const loan of loans) {
    const dates = loan.signatureDate;
    if (!dates) continue;
    const datesList = Array.isArray(dates) ? dates : [dates];
    const years = datesList.map((d) => {
      const parts = d.split("/");
      if (parts.length === 3) {
        return parseInt(parts[2], 10);
      }
      return null;
    }).filter((y): y is number => y !== null);

    if (years.length === 0) continue;

    const uniqueYears = Array.from(new Set(years));
    const splitAmount = loan.amount / uniqueYears.length;
    for (const y of uniqueYears) {
      yearlyAmounts[y] = (yearlyAmounts[y] || 0) + splitAmount;
    }
  }

  // Define trend years from 2015 to 2026
  const trendYears = Array.from({ length: 12 }, (_, i) => 2015 + i);
  const trendData = trendYears.map((year) => ({
    year,
    amount: yearlyAmounts[year] || 0,
  }));

  // Generate SVG paths for trend line
  const svgWidth = 500;
  const svgHeight = 224;
  
  const points = trendData.map((d, i) => {
    const x = (i / (trendData.length - 1)) * svgWidth;
    const y = svgHeight - (d.amount / 100e9) * svgHeight;
    return { x, y, year: d.year, amount: d.amount };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;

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
    <div className="flex flex-col flex-1 bg-slate-50 min-h-screen">
      {/* APP SHELL HEADER */}
      <header className="flex items-center justify-between px-8 h-16 bg-white border-b border-slate-200">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-brand flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 17l6-6 4 4 8-8" />
                <path d="M17 7h4v4" />
              </svg>
            </div>
            <span className="font-semibold text-slate-900 tracking-tight">Verdant</span>
          </div>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <Link href="/" className="px-3 py-1.5 rounded-md font-medium text-slate-900 bg-slate-100">
              Overview
            </Link>
            <Link href="/analysis" className="px-3 py-1.5 rounded-md font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors">
              Analysis
            </Link>
            <span className="px-3 py-1.5 rounded-md font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer select-none">
              Portfolio
            </span>
            <span className="px-3 py-1.5 rounded-md font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer select-none">
              Reports
            </span>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
          </button>
          <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-semibold text-sm flex items-center justify-center">
            AM
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-8 py-8 space-y-8">
        {/* PAGE HEADER */}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">
              EIB PORTFOLIO · UPDATED JUST NOW
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Portfolio Overview
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Capital committed across global climate infrastructure and sustainable technology.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button className="h-9 px-3.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 shadow-xs transition-colors">
              Export data
            </button>
            <Link href="/analysis" className="h-9 px-3.5 rounded-lg text-sm font-medium text-white bg-brand hover:bg-brand-700 shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New analysis
            </Link>
          </div>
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
              Cumulative funding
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
              Active database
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

        {/* SECTOR BREAKDOWN CHART */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="font-semibold text-slate-900 text-lg">Commitments by sector</h2>
              <p className="text-xs text-slate-500 mt-0.5">EUR, billions · EIB consolidated dataset</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-brand"></span>
                Top Sectors
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            {/* Y-Axis Ticks */}
            <div className="flex flex-col justify-between text-right font-mono text-[10px] text-slate-400 py-1 h-56 w-10 select-none">
              <span>600B</span>
              <span>450B</span>
              <span>300B</span>
              <span>150B</span>
              <span>0</span>
            </div>

            {/* Chart Area */}
            <div className="flex-1 flex flex-col">
              <div className="relative h-56 border-l border-b border-slate-200">
                {/* Horizontal Gridlines */}
                <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-3/4 border-t border-dashed border-slate-100"></div>

                {/* Bars Container */}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-around px-2 sm:px-6" style={{ height: "100%" }}>
                  {topSectors.map((sector, index) => {
                    const heightPercent = `${(sector.amount / 600e9) * 100}%`;
                    const bgClass = `bg-chart-${index + 1}`;
                    return (
                      <div key={sector.name} className="flex flex-col items-center w-12 sm:w-16 h-full justify-end group relative">
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none transition-all duration-200">
                          <div className="bg-slate-900 text-white text-[10px] px-2 py-1 rounded font-mono whitespace-nowrap shadow-md">
                            €{(sector.amount / 1e9).toFixed(1)}B
                          </div>
                          <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 -mt-1"></div>
                        </div>
                        {/* Bar */}
                        <div
                          className={`w-full rounded-t-md ${bgClass} transition-all duration-300 hover:brightness-95 hover:shadow-sm cursor-pointer`}
                          style={{ height: heightPercent }}
                        ></div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-Axis Labels */}
              <div className="flex justify-around font-mono text-[10px] text-slate-400 mt-2.5">
                {topSectors.map((sector) => (
                  <span key={sector.name} className="w-12 sm:w-16 text-center truncate block" title={sector.name}>
                    {sector.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* YEARLY DEPLOYMENT TREND CHART */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="font-semibold text-slate-900 text-lg">Yearly deployment trend</h2>
              <p className="text-xs text-slate-500 mt-0.5">EUR, billions · EIB consolidated dataset</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-0.5 rounded-full bg-brand"></span>
                Committed (Annual)
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            {/* Y-Axis Ticks */}
            <div className="flex flex-col justify-between text-right font-mono text-[10px] text-slate-400 py-1 h-56 w-10 select-none">
              <span>100B</span>
              <span>75B</span>
              <span>50B</span>
              <span>25B</span>
              <span>0</span>
            </div>

            {/* Chart Area */}
            <div className="flex-1 flex flex-col">
              <div className="relative h-56 border-l border-b border-slate-200">
                {/* Horizontal Gridlines */}
                <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-100"></div>
                <div className="absolute inset-x-0 top-3/4 border-t border-dashed border-slate-100"></div>

                {/* SVG Area and Line */}
                <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" fill="none">
                  <defs>
                    <linearGradient id="trend-area-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0F766E" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#0F766E" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  {/* Fill Area */}
                  <path d={areaPath} fill="url(#trend-area-gradient)" />
                  {/* Stroke Line */}
                  <path d={linePath} stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>

                {/* Hover triggers container overlay */}
                <div className="absolute inset-0 flex" style={{ height: "100%" }}>
                  {points.map((p) => (
                    <div key={p.year} className="flex-1 h-full group relative cursor-pointer">
                      {/* Vertical Indicator Line */}
                      <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-slate-200/60 hidden group-hover:block pointer-events-none -translate-x-1/2"></div>
                      
                      {/* Interactive Point Marker */}
                      <div 
                        className="absolute w-3 h-3 rounded-full border-2 border-white bg-brand shadow-sm hidden group-hover:block pointer-events-none -translate-x-1/2 -translate-y-1/2"
                        style={{ left: "50%", top: `${p.y}px` }}
                      ></div>
                      
                      {/* Tooltip */}
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none transition-all duration-200">
                        <div className="bg-slate-900 text-white text-[10px] px-2 py-1 rounded font-mono whitespace-nowrap shadow-md">
                          {p.year}: €{(p.amount / 1e9).toFixed(1)}B
                        </div>
                        <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 -mt-1"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* X-Axis Labels */}
              <div className="flex justify-between font-mono text-[10px] text-slate-400 mt-2.5 px-2 select-none">
                {trendData.map((d) => (
                  <span key={d.year} className="w-8 text-center block">
                    {d.year}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
