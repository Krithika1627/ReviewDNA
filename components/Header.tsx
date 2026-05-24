export default function Header() {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">ReviewDNA</p>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">AI code review with team memory</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-emerald-600">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="font-medium">Active</span>
        </div>
      </div>
    </header>
  );
}
