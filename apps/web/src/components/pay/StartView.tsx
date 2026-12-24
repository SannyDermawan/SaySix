import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RULES } from "@saysix/client";
import { durationText, useReducedMotion } from "../../lib/clock.ts";
import type { Currency } from "../../lib/client.ts";
import { Button } from "../Button.tsx";
import { revealProps } from "../till/motion.ts";
import { SwapText, rise } from "./motionBits.tsx";

/** The first screen: what SaySix does, and the buttons that open a code. */
export function StartView({
  busy,
  preview,
  currency,
  startExtra,
  onStart,
  onStartRemote,
  tab,
}: {
  /** True while the wallet is being fetched for the first code. */
  busy: boolean;
  preview: boolean;
  currency: Currency;
  startExtra?: ReactNode;
  onStart?: () => void;
  onStartRemote?: () => void;
  tab: number | undefined;
}) {
  const reduced = useReducedMotion();
  const up = rise(reduced);
  // Outside a preview, no onStart means no wallet is ready yet: `startExtra` holds the
  // wallet step instead, and the buttons appear once it is done.
  const ready = preview || onStart !== undefined;
  return (
    <div className="flex flex-1 flex-col">
      <motion.p variants={up} className="text-[22px] font-semibold leading-7 tracking-[-0.3px] text-balance">
        Pay at the till by reading out six digits.
      </motion.p>
      <motion.p variants={up} className="mt-2 text-small text-muted">
        The code lasts {durationText(RULES.codeSeconds)}. Nothing moves until you approve.
      </motion.p>
      {!preview && (
        <motion.ol
          variants={up}
          className="mt-8 space-y-2.5 border-t border-line-soft pt-6 text-small text-muted"
        >
          {[
            "Show your code and read it out at the till.",
            "Check the amount, and pick the number the till shows.",
            `Approve, and the ${currency} moves on Stellar.`,
          ].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="font-mono text-faint tabular">{i + 1}</span>
              {step}
            </li>
          ))}
        </motion.ol>
      )}
      <motion.div variants={up} className="mt-auto pt-6">
        {startExtra}
        <AnimatePresence initial={false}>
          {ready && (
            <motion.div key="buttons" {...revealProps(reduced)}>
              <Button size="lg" className="w-full" onClick={onStart} disabled={busy} tabIndex={tab}>
                <SwapText text={busy ? "Getting your wallet…" : "Show my code"} reduced={reduced} />
              </Button>
              {onStartRemote && (
                <>
                  <Button
                    variant="secondary"
                    size="lg"
                    className="mt-2 w-full"
                    onClick={onStartRemote}
                    disabled={busy}
                    tabIndex={tab}
                  >
                    Pay for someone else (Bayarin)
                  </Button>
                  <p className="mt-2 text-center text-micro text-faint">
                    A code that lasts {durationText(RULES.remoteCodeSeconds)}, sent by chat to someone at a
                    shop. You approve from here.
                  </p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
