import Link from "next/link";

type Section = "overview" | "analysis" | "portfolio";

const navigation: { label: string; href: string; section: Section }[] = [
  { label: "Overview", href: "/", section: "overview" },
  { label: "Analysis", href: "/analysis", section: "analysis" },
  { label: "Portfolio", href: "/portfolio", section: "portfolio" },
];

export function AppHeader({ active }: { active: Section }) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 min-h-16 flex flex-wrap items-center justify-between gap-3 py-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="EIB Explorer overview">
          <span className="w-7 h-7 rounded-md bg-brand flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 17l6-6 4 4 8-8" /><path d="M17 7h4v4" />
            </svg>
          </span>
          <span className="font-semibold text-slate-900 tracking-tight">EIB Explorer</span>
          <span className="hidden sm:inline-flex ml-2 rounded-full bg-brand-50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-brand-700">Learning tool</span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1 text-sm overflow-x-auto max-w-full">
          {navigation.map((item) => (
            <Link
              key={item.section}
              href={item.href}
              aria-current={active === item.section ? "page" : undefined}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap font-medium transition-colors ${active === item.section ? "text-slate-900 bg-slate-100" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
