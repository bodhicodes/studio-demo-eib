"use client";

import Link from "next/link";
import { useState } from "react";
import { findComparables } from "./actions";

interface LoanItem {
  name: string;
  region: string;
  country: string;
  sector: string;
  signatureDate: string | string[];
  amount: number;
  amountStr: string;
  description: string;
}

interface OpenAIComparable {
  name: string;
  country: string;
  sector: string;
  signedAmount: string;
  oneLineWhy: string;
}

interface AnalysisResult {
  verdict: string;
  fundingRange: {
    low: number;
    high: number;
    currency: string;
  };
  comparables: OpenAIComparable[];
  analysis: string;
  nextSteps: string[];
}

export default function AnalysisPage() {
  const [region, setRegion] = useState("Sub-Saharan Africa");
  const [sector, setSector] = useState("Renewable generation");
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbMatchCount, setDbMatchCount] = useState<number | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setAnalysisResult(null);
    setDbMatchCount(null);
    
    try {
      // 1. Fetch matching projects from the EIB database
      const compRes = await findComparables(region, sector, idea);
      setDbMatchCount(compRes.count);

      // 2. Query Next.js API endpoint to trigger OpenAI structured evaluation
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          region,
          sector,
          idea,
          comparables: compRes.matches,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "API query failed.");
      }

      const result = await response.json();
      setAnalysisResult(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during AI analysis.");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    if (val >= 1e9) return `€${(val / 1e9).toFixed(1)}B`;
    if (val >= 1e6) return `€${(val / 1e6).toFixed(1)}M`;
    return `€${val.toLocaleString()}`;
  };

  // Compute values for UI cards
  let midpointStr = "—";
  let rangeStr = "—";
  if (analysisResult?.fundingRange) {
    const { low, high } = analysisResult.fundingRange;
    const midpoint = (low + high) / 2;
    midpointStr = formatCurrency(midpoint);
    rangeStr = `${formatCurrency(low)} - ${formatCurrency(high)}`;
  }

  return (
    <div className="flex flex-col flex-1 bg-slate-50 min-h-screen">
      {/* APP SHELL HEADER */}
      <header className="flex items-center justify-between px-8 h-16 bg-white border-b border-slate-200">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-brand flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 17l6-6 4 4 8-8" />
                <path d="M17 7h4v4" />
              </svg>
            </div>
            <span className="font-semibold text-slate-900 tracking-tight">Verdant</span>
          </div>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <Link href="/" className="px-3 py-1.5 rounded-md font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors">
              Overview
            </Link>
            <Link href="/analysis" className="px-3 py-1.5 rounded-md font-medium text-slate-900 bg-slate-100">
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
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
      <main className="px-8 py-8 max-w-3xl mx-auto w-full space-y-8 flex-1 flex flex-col justify-start">
        {/* PAGE HEADER */}
        <div>
          <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">
            AI Analysis
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Analyze an opportunity
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Describe a project and let the model surface comparable deals, risks, and sizing.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-800 rounded-lg p-4 text-sm border border-red-200">
            {error}
          </div>
        )}

        {/* INPUT FORM */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Region</label>
              <div className="relative">
                <select 
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full h-10 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 appearance-none focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors cursor-pointer"
                >
                  <option>Sub-Saharan Africa</option>
                  <option>Southeast Asia</option>
                  <option>Latin America</option>
                  <option>Europe</option>
                </select>
                <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Sector</label>
              <div className="relative">
                <select 
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full h-10 pl-3 pr-9 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 appearance-none focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors cursor-pointer"
                >
                  <option>Renewable generation</option>
                  <option>Grid & storage</option>
                  <option>Carbon removal</option>
                  <option>Sustainable agriculture</option>
                </select>
                <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Project idea</label>
            <textarea
              rows={4}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              required
              placeholder="e.g. 120MW solar-plus-storage serving an industrial cluster, backed by a 15-year offtake…"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 resize-none transition-colors"
            ></textarea>
            <p className="mt-1.5 text-xs text-slate-400">
              Be specific about scale, offtake, and financing structure for a sharper analysis.
            </p>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="font-mono text-[11px] text-slate-400 select-none">Uses ~1 analysis credit</span>
            <button 
              type="submit"
              disabled={loading}
              className="h-10 px-5 rounded-lg text-sm font-medium text-white bg-brand hover:bg-brand-700 disabled:opacity-55 shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Running Analysis...
                </>
              ) : (
                <>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l1.9 5.7L20 9.5l-5.1 3.2L16 19l-4-3.4L8 19l1.1-6.3L4 9.5l6.1-1.8z" />
                  </svg>
                  Run analysis
                </>
              )}
            </button>
          </div>
        </form>

        {/* RESULTS AREA */}
        <div className="space-y-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-slate-400 select-none">
            Results
          </p>

          {!analysisResult && !loading && (
            <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-10 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center text-brand mb-4">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l1.9 5.7L20 9.5l-5.1 3.2L16 19l-4-3.4L8 19l1.1-6.3L4 9.5l6.1-1.8z" />
                </svg>
              </div>
              <h3 className="font-semibold text-slate-900">Your analysis will appear here</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm">
                Fill in the fields above and run an analysis to see comparable deals, key risks, and suggested sizing.
              </p>
            </div>
          )}

          {loading && !analysisResult && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 flex flex-col items-center text-center space-y-4">
              <svg className="animate-spin h-10 w-10 text-brand" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <h3 className="font-semibold text-slate-900">Evaluating proposal precedents...</h3>
              <p className="text-sm text-slate-500 max-w-sm">
                {dbMatchCount !== null 
                  ? `Comparing idea with ${dbMatchCount} database matches using GPT-4o...` 
                  : "Scanning the EIB database for comparable projects..."}
              </p>
            </div>
          )}

          {analysisResult && (
            <div className="relative rounded-xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white shadow-sm p-6 pl-7 overflow-hidden transition-all space-y-6">
              <div className="absolute left-0 inset-y-0 w-1 bg-brand"></div>
              
              {/* Card Badge Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-brand-100 text-brand text-[11px] font-semibold font-mono tracking-wide uppercase">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="mr-0.5">
                      <path d="M12 2l1.9 5.7L20 9.5l-5.1 3.2L16 19l-4-3.4L8 19l1.1-6.3L4 9.5l6.1-1.8z" />
                    </svg>
                    AI Investment Officer Analysis
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 select-none">Strict Schema Certified</span>
                </div>
              </div>

              {/* Title & Verdict */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
                  {region} · {sector} Proposal
                </h3>
                <p className="mt-2 text-slate-700 leading-relaxed text-sm">
                  {analysisResult.verdict}
                </p>
              </div>

              {/* Three Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-brand-100 bg-white/70 p-3 shadow-2xs">
                  <div className="font-mono text-[10px] tracking-wide uppercase text-slate-400">Suggested ticket</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {midpointStr}
                  </div>
                </div>
                <div className="rounded-lg border border-brand-100 bg-white/70 p-3 shadow-2xs">
                  <div className="font-mono text-[10px] tracking-wide uppercase text-slate-400">Funding range</div>
                  <div className="mt-1 font-mono text-[11px] font-semibold text-slate-800 tabular-nums pt-1 truncate" title={rangeStr}>
                    {rangeStr}
                  </div>
                </div>
                <div className="rounded-lg border border-brand-100 bg-white/70 p-3 shadow-2xs">
                  <div className="font-mono text-[10px] tracking-wide uppercase text-slate-400">EIB Precedents</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {analysisResult.comparables.length}
                  </div>
                </div>
              </div>

              {/* Precise Precedents List */}
              <div className="border-t border-brand-100/50 pt-5">
                <h4 className="font-semibold text-slate-900 text-sm mb-3">Key Precedents (EIB Database)</h4>
                <div className="space-y-3">
                  {analysisResult.comparables.map((comp, idx) => (
                    <div key={idx} className="bg-white/80 rounded-lg p-3.5 border border-brand-100/40 text-xs shadow-2xs">
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span className="truncate max-w-[70%]">{comp.name}</span>
                        <span className="font-mono text-brand font-semibold">{comp.signedAmount}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">{comp.country} · {comp.sector}</div>
                      <div className="text-slate-600 mt-2 italic bg-slate-50/50 p-2 rounded border border-slate-100 text-[11px] leading-relaxed">
                        “{comp.oneLineWhy}”
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Precedent Analysis */}
              <div className="border-t border-brand-100/50 pt-5">
                <h4 className="font-semibold text-slate-900 text-sm mb-2">Detailed Precedent & Risk Analysis</h4>
                <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line bg-white/50 p-3.5 rounded-lg border border-slate-100">
                  {analysisResult.analysis}
                </p>
              </div>

              {/* Structured Checklist */}
              <div className="border-t border-brand-100/50 pt-5">
                <h4 className="font-semibold text-slate-900 text-sm mb-2.5">Suggested Next Steps</h4>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
                  {analysisResult.nextSteps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
