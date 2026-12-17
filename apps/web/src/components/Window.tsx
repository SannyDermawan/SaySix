/** The app window used across the site: hairline border, a title bar, a body. */
export function Window({
  bar,
  children,
  className = "",
}: {
  bar: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[14px] border border-white/[0.09] bg-surface-1 shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_24px_48px_-24px_rgb(0_0_0/0.9)] ${className}`}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-3 sm:px-4">
        {bar}
      </div>
      {children}
    </div>
  );
}

/** A small label in a title bar, like "Testnet". */
export function BarTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[6px] border border-line px-2 py-0.5 font-mono text-micro text-muted">
      {children}
    </span>
  );
}
