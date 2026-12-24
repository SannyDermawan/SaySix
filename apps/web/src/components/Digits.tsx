import { motion } from "motion/react";
import { useState } from "react";
import { useReducedMotion } from "../lib/clock.ts";

/**
 * The six-digit code, in two groups of three.
 *
 * - "lg" (the phone): large numerals with no boxes, like a code in a bank app.
 *   Digits rise in one by one as they light; a code shown all at once still rises
 *   digit by digit, left to right.
 * - "md" and "xl" (the till): one segmented field, "xl" for the full-size till. The next cell to type in shows a caret.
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
  size?: "md" | "lg" | "xl";
  /** Shows a caret in the next empty cell, for typing on the till. */
  active?: boolean;
  label: string;
}) {
  const reduced = useReducedMotion();
  // Digits already lit when the code first shows rise in turn; ones lit later (the
  // landing page lights them one by one itself) rise straight away.
  const [litAtMount] = useState(lit);
  const cells = value.padEnd(6, " ").slice(0, 6).split("");
  const groups = [cells.slice(0, 3), cells.slice(3)];

  if (size === "lg") {
    return (
      <div className="@container w-full" role="group" aria-label={label}>
        <div className="flex gap-[0.3em] text-[min(18cqw,52px)] font-medium leading-none tracking-[-0.04em] tabular">
          {groups.map((g, gi) => (
            <span key={gi} className="flex">
              {g.map((ch, j) => {
                const i = gi * 3 + j;
                const filled = i < lit && ch !== " ";
                return (
                  <span
                    key={i}
                    className="relative inline-grid w-[0.64em] place-items-center overflow-hidden"
                  >
                    <span className="invisible" aria-hidden="true">
                      0
                    </span>
                    {filled ? (
                      <motion.span
                        key={`${i}-${ch}`}
                        className="absolute inset-0 grid place-items-center text-text"
                        initial={reduced ? false : { y: "55%", opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{
                          duration: 0.36,
                          ease: [0.23, 1, 0.32, 1],
                          delay: i < litAtMount ? 0.06 + i * 0.05 : 0,
                        }}
                      >
                        {ch}
                      </motion.span>
                    ) : (
                      <span
                        className="absolute bottom-[0.12em] h-[3px] w-[0.42em] rounded-full bg-white/15"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const next = active ? Math.min(lit, 6) : -1;
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      {groups.map((g, gi) => (
        <div
          key={gi}
          className={`flex ${size === "xl" ? "h-16" : "h-11"} divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-white/[0.02]`}
        >
          {g.map((ch, j) => {
            const i = gi * 3 + j;
            const filled = i < lit && ch !== " ";
            return (
              <span
                key={i}
                className={`relative grid ${size === "xl" ? "w-14 text-[30px]" : "w-[26px] text-[18px] sm:w-9 sm:text-[20px]"} place-items-center font-medium tabular transition-colors duration-[160ms] ${
                  i === next ? "bg-white/[0.05]" : ""
                }`}
              >
                {filled ? (
                  <motion.span
                    key={`${i}-${ch}`}
                    initial={reduced ? false : { y: 6, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  >
                    {ch}
                  </motion.span>
                ) : i === next ? (
                  <span className="h-[45%] w-px animate-pulse bg-white/70" aria-hidden="true" />
                ) : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
