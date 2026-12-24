import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../lib/clock.ts";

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
  const reduced = useReducedMotion();
  const left = secondsLeft ?? total;
  const low = left <= 10;
  // Long codes (a five-minute Bayarin code) read better as minutes and seconds.
  const text = total >= 120 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : `${left}s`;

  // The seconds tick in whole steps. Rather than jump once a second, the bar heads for
  // where the time will be a second from now and takes that second to get there, so it
  // drains in one steady line, level with the seconds shown. It starts full and sets
  // off on the next frame.
  const [running, setRunning] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setRunning(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const smooth = !reduced && running && secondsLeft !== null && left > 0;
  const pct = Math.max(0, Math.min(1, (smooth ? left - 1 : left) / total));
  // Time only runs down; if it is ever set back up, the bar refills at once.
  const last = useRef(pct);
  const refill = pct > last.current;
  useEffect(() => {
    last.current = pct;
  });
  const ms = refill ? 0 : smooth ? 1000 : 250;

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-baseline justify-between text-micro">
        <span className="text-muted">{label}</span>
        <span
          className={`font-mono tabular transition-colors duration-300 ${low ? "text-error" : "text-muted"}`}
          aria-live="off"
        >
          {text}
        </span>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
        <div
          className={`h-full origin-left rounded-full ${low ? "bg-error" : "bg-white/40"}`}
          style={{
            transform: `scaleX(${pct})`,
            transition: `transform ${ms}ms linear, background-color 300ms ease`,
          }}
        />
      </div>
    </div>
  );
}
