/** A thin bar that empties as time runs out, with the seconds as text. */
export function Countdown({
  secondsLeft,
  total,
  label,
}: {
  secondsLeft: number | null;
  total: number;
  label: string;
}) {
  const left = secondsLeft ?? total;
  const pct = Math.max(0, Math.min(1, left / total));
  const low = left <= 10;
  // Long codes (a five-minute Bayarin code) read better as minutes and seconds.
  const text = total >= 120 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : `${left}s`;
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-baseline justify-between text-micro">
        <span className="text-muted">{label}</span>
        <span className={`font-mono tabular ${low ? "text-error" : "text-muted"}`} aria-live="off">
          {text}
        </span>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-[250ms] ease-linear ${low ? "bg-error" : "bg-white/40"}`}
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
    </div>
  );
}
