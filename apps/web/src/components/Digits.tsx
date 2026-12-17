import { motion } from "motion/react";
import { useReducedMotion } from "../lib/clock.ts";

/**
 * Six digit cells. `lit` is how many are filled. Filled digits rise in one by
 * one; empty cells show a dim placeholder.
 */
export function Digits({
  value,
  lit = 6,
  size = "lg",
  active = false,
  label,
}: {
  value: string;
  lit?: number;
  size?: "md" | "lg";
  /** Highlights the next empty cell, for typing on the till. */
  active?: boolean;
  label: string;
}) {
  const reduced = useReducedMotion();
  const cells = value.padEnd(6, " ").slice(0, 6).split("");
  // "lg" fills its container's width (cells scale with it); "md" is a fixed size for the till.
  const cell =
    size === "lg"
      ? "aspect-[3/4] min-w-0 max-w-[60px] flex-1 text-[min(15cqw,44px)]"
      : "h-[40px] w-[24px] shrink-0 text-[22px]";
  return (
    <div
      className={`flex items-center ${"gap-1"} ${size === "lg" ? "@container w-full" : ""}`}
      role="group"
      aria-label={label}
    >
      {cells.map((ch, i) => {
        const filled = i < lit && ch !== " ";
        const next = active && i === Math.min(lit, 5) && !filled;
        return (
          <div key={i} className="contents">
            {i === 3 && <span className="w-1.5" aria-hidden="true" />}
            <div
              className={`relative grid place-items-center overflow-hidden rounded-[8px] border font-mono font-medium tabular transition-colors duration-[220ms] ${cell} ${
                filled
                  ? "border-line-strong bg-white/[0.04] text-text"
                  : next
                    ? "border-white/40 bg-white/[0.02] text-faint"
                    : "border-line bg-transparent text-faint"
              }`}
            >
              {filled ? (
                <motion.span
                  key={`${i}-${ch}`}
                  initial={reduced ? false : { y: "60%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                >
                  {ch}
                </motion.span>
              ) : (
                <span className="h-[2px] w-3 rounded-full bg-line-strong" aria-hidden="true" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
