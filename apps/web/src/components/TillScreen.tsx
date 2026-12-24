import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { RULES, type SaySixError } from "@saysix/client";
import type { TillView } from "../flows/useTillFlow.ts";
import { useReducedMotion, useSecondsLeft } from "../lib/clock.ts";
import type { Currency } from "../lib/client.ts";
import { revealProps } from "./till/motion.ts";
import { SaleForm } from "./till/SaleForm.tsx";
import { TillDeclined, TillPaid, TillWaiting } from "./till/TillResults.tsx";
import { TillStep } from "./till/TillStep.tsx";
import { useHeightHold } from "./till/useHeightHold.ts";

export interface TillScreenProps {
  view: TillView;
  error?: SaySixError | null;
  code: string;
  onCode?: (code: string) => void;
  amount: string;
  onAmount?: (a: string) => void;
  label: string;
  onLabel?: (l: string) => void;
  canCharge: boolean;
  onCharge?: () => void;
  onNewSale?: () => void;
  /** Listen to the physical keyboard for digits. */
  listen?: boolean;
  compact?: boolean;
  preview?: boolean;
  /** Preview only: seconds to show on the countdown. */
  previewSeconds?: number;
  /** Show the screen's own top line. Off when a pane header already names it. */
  header?: boolean;
  /** The token this till charges in. */
  currency?: Currency;
  /** Shown above the amount, for example a currency picker. */
  formExtra?: ReactNode;
}

/**
 * The till. Pure view: give it a state and handlers. Each state leaves before
 * the next comes in (AnimatePresence keyed by state); typing a sale, wallet
 * set-up and charging are one state, so the form stays put while they change.
 */
export function TillScreen({
  view,
  error,
  code,
  onCode,
  amount,
  onAmount,
  label,
  onLabel,
  canCharge,
  onCharge,
  onNewSale,
  listen = false,
  compact = false,
  preview = false,
  previewSeconds,
  header = true,
  currency = "XLM",
  formExtra,
}: TillScreenProps) {
  const reduced = useReducedMotion();
  const box = useHeightHold(reduced);
  const approveBy = view.step === "waiting" ? view.charge.approveBy : null;
  const liveSecondsLeft = useSecondsLeft(approveBy, view.step === "waiting" && !preview ? view.now : null);
  const secondsLeft = preview ? (previewSeconds ?? RULES.approveSeconds) : liveSecondsLeft;
  const editable = view.step === "form" && !preview;
  const tab = preview ? -1 : undefined;
  const step = { reduced, onEnter: box.settle };

  return (
    <div ref={box.ref} className={`flex h-full flex-1 flex-col text-text ${compact ? "p-4" : "p-6"}`}>
      {header && (
        <div className="mb-4 flex items-center justify-between text-micro text-faint">
          <span className="font-medium text-muted">Till</span>
          <span>Testnet</span>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {view.step === "form" || view.step === "wallet" || view.step === "charging" ? (
          <TillStep key="sale" {...step} className="flex flex-1 flex-col">
            <SaleForm
              view={view}
              code={code}
              onCode={onCode}
              amount={amount}
              onAmount={onAmount}
              label={label}
              onLabel={onLabel}
              canCharge={canCharge}
              onCharge={onCharge}
              listen={listen}
              compact={compact}
              editable={editable}
              tab={tab}
              currency={currency}
              formExtra={formExtra}
              reduced={reduced}
            />
          </TillStep>
        ) : view.step === "waiting" ? (
          <TillStep key="waiting" {...step} className="flex flex-1 flex-col" live>
            <TillWaiting
              charge={view.charge}
              currency={currency}
              compact={compact}
              secondsLeft={secondsLeft}
              reduced={reduced}
            />
          </TillStep>
        ) : view.step === "paid" ? (
          <TillStep key="paid" {...step} className="flex flex-1 flex-col" live>
            <TillPaid
              charge={view.charge}
              hash={view.hash}
              currency={currency}
              preview={preview}
              tab={tab}
              onNewSale={onNewSale}
              reduced={reduced}
            />
          </TillStep>
        ) : (
          <TillStep key="declined" {...step} className="flex flex-1 flex-col" live>
            <TillDeclined reason={view.reason} tab={tab} onNewSale={onNewSale} reduced={reduced} />
          </TillStep>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {error ? (
          <motion.div key="error" {...revealProps(reduced)}>
            <p
              role="alert"
              className="mt-3 rounded-[10px] border border-error/25 bg-error/[0.06] px-3 py-2 text-small text-error"
            >
              {error.message}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
