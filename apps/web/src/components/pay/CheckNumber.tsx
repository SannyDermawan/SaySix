import { AnimatePresence, motion } from "motion/react";
import { checkChoices, matchMark, type Charge } from "@saysix/client";
import { useReducedMotion } from "../../lib/clock.ts";
import { DUR, EASE_OUT, SPRING } from "../../lib/motion.ts";
import { MatchMarkIcon } from "../MatchMarkIcon.tsx";
import { AutoHeight } from "./motionBits.tsx";

/**
 * "Which number does the till show?" The phone shows the shape but not the
 * number; the buyer reads the number off the till and picks it from three.
 */
export function CheckNumber({
  charge,
  picked,
  disabled,
  onPick,
  tab,
}: {
  charge: Charge;
  picked: string | undefined;
  disabled: boolean;
  onPick: (value: string) => void;
  tab: number | undefined;
}) {
  const reduced = useReducedMotion();
  const mark = matchMark(charge.id);
  const choices = checkChoices(charge.id);
  const right = picked !== undefined && picked === mark.number;
  const wrong = picked !== undefined && !right;
  const fade = { duration: reduced ? 0.1 : DUR.quick, ease: EASE_OUT };
  return (
    <div className="mt-3">
      {/* The choices give way to "Matches the till", and the warning opens below a wrong
          pick; the height follows smoothly so what sits underneath slides, not jumps. */}
      <AutoHeight reduced={reduced}>
        <AnimatePresence mode="wait" initial={false}>
          {right ? (
            <motion.div
              key="match"
              className="flex items-center gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              <motion.span
                className="inline-flex"
                initial={reduced ? false : { scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={SPRING}
              >
                <MatchMarkIcon mark={mark} />
              </motion.span>
              <motion.span
                className="text-small text-paid"
                initial={reduced ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...fade, delay: reduced ? 0 : 0.06 }}
              >
                Matches the till
              </motion.span>
            </motion.div>
          ) : (
            <motion.div
              key="choices"
              role="group"
              aria-label="Which number does the till show?"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
            >
              <p className="text-small text-muted" aria-hidden="true">
                Which number does the till show?
              </p>
              <div className="mt-2 flex items-center gap-2">
                <MatchMarkIcon mark={mark} hideNumber />
                {choices.map((n) => (
                  <motion.button
                    key={n}
                    type="button"
                    onClick={() => onPick(n)}
                    disabled={disabled}
                    tabIndex={tab}
                    aria-pressed={picked === n}
                    // A small give under the finger; the picked number settles as it turns red.
                    whileTap={reduced ? undefined : { scale: 0.95, transition: { duration: DUR.tap } }}
                    initial={false}
                    animate={{ scale: picked === n && !reduced ? [0.95, 1.03, 1] : 1 }}
                    transition={{ duration: DUR.step, ease: EASE_OUT }}
                    className={`h-10 flex-1 rounded-button border font-mono text-[18px] font-semibold tabular transition-colors duration-200 ${
                      picked === n
                        ? "border-error/40 bg-error/[0.08] text-error"
                        : "border-line bg-white/[0.05] text-text enabled:hover:bg-white/[0.08] disabled:text-faint"
                    }`}
                  >
                    {n}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {wrong && (
            <motion.p
              key="wrong"
              role="alert"
              className="mt-2 rounded-[10px] border border-error/25 bg-error/[0.06] px-3 py-2 text-small text-error"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ ...fade, delay: reduced ? 0 : 0.08 }}
            >
              That is not this charge&apos;s number. Do not approve; ask the shop to check.
            </motion.p>
          )}
        </AnimatePresence>
      </AutoHeight>
    </div>
  );
}
