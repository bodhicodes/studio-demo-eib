export function AppFooter() {
  return (
    <footer className="bg-brand-900 text-white border-t-4 border-brand-400">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 md:py-12 grid gap-8 md:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-200">A learning tool</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Explore the data. Question the answer.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-brand-100">
            This classroom demo uses a bundled EIB project dataset and AI-generated screening to practice working with data and uncertainty. It is not an EIB service or a financing decision. Check original records and current requirements before using any result in real work.
          </p>
        </div>
        <div className="md:border-l md:border-brand-700 md:pl-8 flex flex-col justify-center">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-brand-200">Built by</p>
          <a href="https://www.project3rdrock.com/" className="mt-1 text-xl font-semibold text-white underline decoration-brand-400 underline-offset-4 hover:text-brand-100">Project 3rd Rock ↗</a>
          <p className="mt-4 font-mono text-xs uppercase tracking-[0.12em] text-brand-200">For the</p>
          <a href="https://studio.terra.do/intensive" className="mt-1 text-lg font-semibold text-white underline decoration-brand-400 underline-offset-4 hover:text-brand-100">Terra Studio Intensive program ↗</a>
        </div>
      </div>
    </footer>
  );
}
