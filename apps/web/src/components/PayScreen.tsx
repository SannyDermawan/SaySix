import { useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { RULES, matchMark, type Charge, type SaySixError } from "@saysix/client";
import type { PayView } from "../flows/usePayFlow.ts";
import { useReducedMotion, useSecondsLeft } from "../lib/clock.ts";
import type { Currency } from "../lib/client.ts";
import { Countdown } from "./Countdown.tsx";
import { Digits } from "./Digits.tsx";
import { TxSteps } from "./TxSteps.tsx";
import { ChargeView } from "./pay/ChargeView.tsx";
import { OpenCode } from "./pay/OpenCode.tsx";
import { RemoteCode } from "./pay/RemoteCode.tsx";
import { EndedView, PaidView } from "./pay/ResultViews.tsx";
import { StartView } from "./pay/StartView.tsx";
import { Collapse, Step } from "./pay/motionBits.tsx";

/** Which screen a view shows. States that share a screen share a key, so it stays put. */
function screenOf(view: PayView): string {
  switch (view.step) {
    case "start":
    case "wallet":
      return "start";
    case "charged":
    case "approving":
    case "rejecting":
      return `charge-${view.charge.id}`;
    case "open":
      return view.remote ? "open-remote" : "open";
    default:
      return view.step;
  }
}

export interface PayScreenProps {
  view: PayView;
  error?: SaySixError | null;
  /** How many digits are lit, for the reveal animation. */
  lit?: number;
  onStart?: () => void;
  /** Open a Bayarin code instead: five minutes, paid for someone else at a shop. */
  onStartRemote?: () => void;
  /** After a code closed: open another of the same kind. */
  onNewCode?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  onReset?: () => void;
  /** Preview mode: buttons look real but nothing is sent. */
  preview?: boolean;
  /** Preview only: seconds to show on whichever countdown is visible. */
  previewSeconds?: number;
  /** Show the screen's own top line. Off when a pane header already names it. */
  header?: boolean;
  /** The token this code is paid in. */
  currency?: Currency;
  /** Shown on the start screen, above the button: e.g. a currency picker. */
  startExtra?: ReactNode;
  /** Preview only: the check number the buyer has picked, if any. */
  previewPick?: string;
}

/** The phone. Pure view: give it a state and handlers. */
export function PayScreen({
  view,
  error,
  lit = 6,
  onStart,
  onStartRemote,
  onNewCode,
  onApprove,
  onReject,
  onCancel,
  onReset,
  preview = false,
  previewSeconds,
  header = true,
  currency = "XLM",
  startExtra,
  previewPick,
}: PayScreenProps) {
  const expiresAt = view.step === "open" ? view.expiresAt : null;
  const approveBy = view.step === "charged" || view.step === "approving" ? view.charge.approveBy : null;
  const ledgerNow = view.step === "open" || view.step === "charged" ? view.now : null;
  const liveCodeLeft = useSecondsLeft(expiresAt, preview ? null : ledgerNow);
  const liveApproveLeft = useSecondsLeft(approveBy, preview ? null : ledgerNow);
  const remote = (view.step === "open" || view.step === "opening") && view.remote === true;
  const codeTotal = remote ? RULES.remoteCodeSeconds : RULES.codeSeconds;
  const codeLeft = preview ? (previewSeconds ?? codeTotal) : liveCodeLeft;
  const approveLeft = preview ? (previewSeconds ?? RULES.approveSeconds) : liveApproveLeft;
  const tab = preview ? -1 : undefined;

  // The buyer must pick the till's check number before Approve opens. One pick per
  // charge: a wrong pick locks the choices, because guessing again would defeat it.
  const [pick, setPick] = useState<{ id: string; value: string } | null>(null);
  const charge: Charge | null =
    view.step === "charged" || view.step === "approving" || view.step === "rejecting" ? view.charge : null;
  const picked = charge && pick?.id === charge.id ? pick.value : preview ? previewPick : undefined;
  const checked = charge !== null && picked === matchMark(charge.id).number;
  const reduced = useReducedMotion();

  return (
    <div className="flex h-full flex-1 flex-col px-5 pb-5 pt-5 text-text">
      {header && (
        <div className="mb-6 flex items-center justify-between text-micro text-faint">
          <span className="font-medium text-muted">SaySix</span>
          <span>Testnet</span>
        </div>
      )}

      <div className="flex flex-1 flex-col" aria-live="polite">
        {/* One screen leaves, then the next rises in. Keyed by screen, not step, so a
            charge stays put while it is approved, and a code stays put while it ticks. */}
        <AnimatePresence mode="wait" initial={false}>
          <Step key={screenOf(view)} reduced={reduced} stagger={0.04}>
            {(view.step === "start" || view.step === "wallet") && (
              <StartView
                busy={view.step === "wallet"}
                preview={preview}
                currency={currency}
                startExtra={startExtra}
                onStart={onStart}
                onStartRemote={onStartRemote}
                tab={tab}
              />
            )}

            {view.step === "opening" && (
              <div className="flex flex-1 flex-col items-center justify-center gap-5">
                <Digits value="" lit={0} label="Code not ready yet" />
                <TxSteps status={view.tx} />
              </div>
            )}

            {view.step === "open" && view.remote && (
              <RemoteCode code={view.code} lit={lit} preview={preview} onCancel={onCancel}>
                <Countdown secondsLeft={codeLeft} total={codeTotal} label="Code expires in" />
              </RemoteCode>
            )}

            {view.step === "open" && !view.remote && (
              <OpenCode
                code={view.code}
                lit={lit}
                notice={view.notice}
                preview={preview}
                onCancel={onCancel}
                tab={tab}
              >
                <Countdown secondsLeft={codeLeft} total={codeTotal} label="Code expires in" />
              </OpenCode>
            )}

            {(view.step === "charged" || view.step === "approving" || view.step === "rejecting") && (
              <ChargeView
                view={view}
                currency={currency}
                picked={picked}
                checked={checked}
                onPick={(value) => setPick({ id: view.charge.id, value })}
                approveLeft={approveLeft}
                onApprove={onApprove}
                onReject={onReject}
                tab={tab}
              />
            )}

            {view.step === "paid" && (
              <PaidView
                charge={view.charge}
                hash={view.hash}
                currency={currency}
                preview={preview}
                onReset={onReset}
                tab={tab}
              />
            )}

            {view.step === "ended" && (
              <EndedView reason={view.reason} onNewCode={onNewCode} onReset={onReset} tab={tab} />
            )}
          </Step>
        </AnimatePresence>
      </div>

      <Collapse show={!!error} reduced={reduced}>
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-[10px] border border-error/25 bg-error/[0.06] px-3 py-2 text-small text-error"
          >
            {error.message}
          </p>
        )}
      </Collapse>
    </div>
  );
}
