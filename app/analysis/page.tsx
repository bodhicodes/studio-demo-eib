"use client";

import { useState } from "react";
import { AppHeader } from "../../components/AppHeader";

type Status = "sector_mismatch" | "needs_detail" | "no_comparables" | "poor_fit" | "plausible_fit";
type AnalysisResult = {
  status: Status;
  verdict: string;
  fundingRange: { low: number; high: number; currency: "EUR" } | null;
  comparables: { name: string; country: string; sector: string; signedAmount: string; oneLineWhy: string }[];
  matchedProjectCount: number;
  analysis: string;
  nextSteps: string[];
};

const regions = [
  "Sub-Saharan Africa", "Southeast Asia", "Latin America", "Europe", "European Union",
  "Africa, Caribbean, Pacific countries + OCT", "Asia and Latin America",
  "Eastern Europe, Southern Caucasus", "Mediterranean countries", "Enlargement Countries",
  "South Africa", "United Kingdom", "EFTA countries",
];
const sectors = [
  "Renewable generation", "Grid & storage", "Carbon removal", "Sustainable agriculture",
  "Agriculture, fisheries, forestry", "Composite infrastructure", "Credit lines", "Education",
  "Energy", "Health", "Industry", "Services", "Solid waste", "Telecom", "Transport",
  "Urban development", "Water, sewerage",
];
const loadingMessages = [
  "Checking whether the idea matches the selected sector...",
  "Reviewing project details...",
  "Comparing relevant dataset records...",
  "Writing an evidence-based screen...",
];

const labels: Record<Status, string> = {
  sector_mismatch: "Sector mismatch",
  needs_detail: "More detail needed",
  no_comparables: "No comparables found",
  poor_fit: "Concerns with fit",
  plausible_fit: "Potential fit",
};

function formatCurrency(value: number) {
  if (value >= 1e9) return `€${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `€${(value / 1e6).toFixed(1)}M`;
  return `€${value.toLocaleString()}`;
}

export default function AnalysisPage() {
  const [region, setRegion] = useState(regions[0]);
  const [sector, setSector] = useState(sectors[0]);
  const [idea, setIdea] = useState("");
  const [submitted, setSubmitted] = useState({ region: "", sector: "" });
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setSubmitted({ region, sector });
    setLoadingMessage(loadingMessages[0]);
    let messageIndex = 0;
    const interval = setInterval(() => {
      messageIndex = (messageIndex + 1) % loadingMessages.length;
      setLoadingMessage(loadingMessages[messageIndex]);
    }, 2500);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, sector, idea }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The analysis could not be completed.");
      setResult(data as AnalysisResult);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "The analysis could not be completed.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const negative = result?.status === "sector_mismatch" || result?.status === "poor_fit";
  const caution = result?.status === "needs_detail" || result?.status === "no_comparables";
  const canShowComparables = result?.status === "poor_fit" || result?.status === "plausible_fit";
  const cardStyle = negative
    ? "border-red-300 bg-gradient-to-br from-red-50 to-white"
    : caution
      ? "border-amber-300 bg-gradient-to-br from-amber-50 to-white"
      : "border-brand-200 bg-gradient-to-br from-brand-50 to-white";
  const accentStyle = negative ? "bg-red-600" : caution ? "bg-amber-500" : "bg-brand";
  const badgeStyle = negative ? "bg-red-100 text-red-800" : caution ? "bg-amber-100 text-amber-800" : "bg-brand-100 text-brand-800";

  return (
    <div className="flex flex-col flex-1 bg-slate-50">
      <AppHeader active="analysis" />
      <main className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-8 flex-1">
        <div>
          <div className="font-mono text-xs font-medium tracking-[0.1em] uppercase text-brand mb-2">AI analysis</div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Analyze an opportunity</h1>
          <p className="mt-1 text-sm text-slate-500">Practice checking a project idea against a bundled dataset, then examine where the AI’s answer is useful or uncertain.</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950 leading-relaxed">
          <strong>For learning, not financing advice.</strong> The model may miss context or misread a comparable. Treat its range and verdict as prompts for further research, and verify source records and current EIB requirements independently.
        </div>

        {error && <div role="alert" className="bg-red-50 text-red-800 rounded-lg p-4 text-sm border border-red-200">{error}</div>}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="region" className="block text-sm font-medium text-slate-700 mb-1.5">Region</label>
              <select id="region" value={region} onChange={(event) => setRegion(event.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                {regions.map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sector" className="block text-sm font-medium text-slate-700 mb-1.5">Sector</label>
              <select id="sector" value={sector} onChange={(event) => setSector(event.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20">
                {sectors.map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="idea" className="block text-sm font-medium text-slate-700 mb-1.5">Project idea</label>
            <textarea id="idea" rows={4} maxLength={4000} value={idea} onChange={(event) => setIdea(event.target.value)} required placeholder="e.g. 120MW solar-plus-storage serving an industrial cluster, backed by a 15-year offtake…" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 resize-none" />
            <p className="mt-1.5 text-xs text-slate-500">Include location, scale, estimated cost, financing structure, and climate measures if known.</p>
          </div>
          <div className="flex items-center justify-end pt-1">
            <button type="submit" disabled={loading} className="h-10 px-5 rounded-lg text-sm font-medium text-white bg-brand hover:bg-brand-700 disabled:opacity-55 shadow-sm">{loading ? "Checking project..." : "Run analysis"}</button>
          </div>
        </form>

        <section aria-live="polite" className="space-y-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.1em] uppercase text-slate-400">Results</p>
          {!result && !loading && !error && <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-10 text-center"><h2 className="font-semibold text-slate-900">Your analysis will appear here</h2><p className="text-sm text-slate-500 mt-1">A sector mismatch will stop before comparing unrelated projects.</p></div>}
          {loading && <div className="bg-white rounded-xl border border-slate-200 p-10 text-center"><div className="animate-spin h-8 w-8 border-4 border-slate-200 border-t-brand rounded-full mx-auto mb-4" /><h2 className="font-semibold text-slate-900">{loadingMessage}</h2></div>}

          {result && <div className={`relative rounded-xl border shadow-sm p-6 pl-7 overflow-hidden space-y-6 ${cardStyle}`}>
            <div className={`absolute left-0 inset-y-0 w-1 ${accentStyle}`} />
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex px-2.5 py-1 rounded-md text-[11px] font-semibold font-mono tracking-wide uppercase ${badgeStyle}`}>{labels[result.status]}</span>
              <span className="font-mono text-[11px] text-slate-500">Indicative screen · not an EIB decision</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight">{submitted.region} · {submitted.sector}</h2>
              <p className="mt-2 text-slate-700 leading-relaxed text-sm">{result.verdict}</p>
            </div>

            {result.status === "sector_mismatch" && <button type="button" onClick={() => document.getElementById("sector")?.focus()} className="text-sm font-semibold text-red-700 underline underline-offset-2">Review the selected sector</button>}

            {result.status === "plausible_fit" && result.fundingRange && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-brand-100 bg-white/80 p-4"><div className="font-mono text-[10px] tracking-wide uppercase text-slate-500">Indicative funding range</div><div className="mt-1 font-mono text-lg font-semibold text-slate-900">{formatCurrency(result.fundingRange.low)} – {formatCurrency(result.fundingRange.high)}</div></div>
              <div className="rounded-lg border border-brand-100 bg-white/80 p-4"><div className="font-mono text-[10px] tracking-wide uppercase text-slate-500">Matching dataset records</div><div className="mt-1 font-mono text-lg font-semibold text-slate-900">{result.matchedProjectCount.toLocaleString()}</div></div>
            </div>}

            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-semibold text-slate-900 text-sm mb-2">{result.status === "sector_mismatch" ? "Why the screen stopped" : "Assessment"}</h3>
              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line bg-white/70 p-4 rounded-lg border border-slate-100">{result.analysis}</p>
            </div>

            {canShowComparables && result.comparables.length > 0 && <div className="border-t border-slate-200 pt-5">
              <h3 className="font-semibold text-slate-900 text-sm mb-3">Relevant records from the dataset</h3>
              <div className="space-y-3">{result.comparables.map((comp, index) => <div key={`${comp.name}-${index}`} className="bg-white/80 rounded-lg p-3.5 border border-slate-200 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2 font-semibold text-slate-800"><span>{comp.name}</span><span className="font-mono text-slate-700">{comp.signedAmount}</span></div>
                <div className="text-slate-500 mt-1">{comp.country} · {comp.sector}</div>
                <p className="text-slate-600 mt-2 leading-relaxed">{comp.oneLineWhy}</p>
              </div>)}</div>
            </div>}

            {result.nextSteps.length > 0 && <div className="border-t border-slate-200 pt-5">
              <h3 className="font-semibold text-slate-900 text-sm mb-3">Next steps</h3>
              <ol className="space-y-2 text-sm text-slate-700">{result.nextSteps.map((step, index) => <li key={index} className="flex items-start gap-2 leading-relaxed"><span className={`shrink-0 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-semibold ${badgeStyle}`}>{index + 1}</span><span>{step}</span></li>)}</ol>
            </div>}
          </div>}
        </section>
      </main>
    </div>
  );
}
