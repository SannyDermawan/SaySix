import type { ReactNode } from "react";
import { RULES, formatAmount, formatCode, matchMark, txUrl, type SaySixError } from "@saysix/client";
import type { PayView } from "../flows/usePayFlow.ts";
import { useSecondsLeft } from "../lib/clock.ts";
import { shortAddress, type Currency } from "../lib/client.ts";
import { Button } from "./Button.tsx";
import { Countdown } from "./Countdown.tsx";
import { Digits } from "./Digits.tsx";
import { MatchMarkIcon } from "./MatchMarkIcon.tsx";
import { TxSteps } from "./TxSteps.tsx";

export interface PayScreenProps {
  view: PayView;
  error?: SaySixError | null;
  /** How many digits are lit, for the reveal animation. */
  lit?: number;
  onStart?: () => void;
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
}

/** The phone. Pure view: give it a state and handlers. */
export function PayScreen({
  view,
  error,
  lit = 6,
  onStart,
  onApprove,
  onReject,
  onCancel,
  onReset,
  preview = false,
  previewSeconds,
  header = true,
  currency = "XLM",
  startExtra,
}: PayScreenProps) {
  const expiresAt = view.step === "open" ? view.expiresAt : null;
  const approveBy = view.step === "charged" || view.step === "approving" ? view.charge.approveBy : null;
  const ledgerNow = view.step === "open" || view.step === "charged" ? view.now : null;
  const liveCodeLeft = useSecondsLeft(expiresAt, preview ? null : ledgerNow);
  const liveApproveLeft = useSecondsLeft(approveBy, preview ? null : ledgerNow);
  const codeLeft = preview ? (previewSeconds ?? RULES.codeSeconds) : liveCodeLeft;
  const approveLeft = preview ? (previewSeconds ?? RULES.approveSeconds) : liveApproveLeft;
  const tab = preview ? -1 : undefined;

  return (
    <div className="flex h-full flex-1 flex-col px-5 pb-5 pt-5 text-text">
      {header && (
        <div className="mb-6 flex items-center justify-between text-micro text-faint">
          <span className="font-medium text-muted">SaySix</span>
          <span>Testnet</span>
        </div>
      )}

      <div className="flex flex-1 flex-col" aria-live="polite">
        {(view.step === "start" || view.step === "wallet") && (
          <div className="flex flex-1 flex-col">
            <p className="text-[22px] font-semibold leading-7 tracking-[-0.3px] text-balance">
              Pay at the till by reading out six digits.
            </p>
            <p className="mt-2 text-small text-muted">
              The code lasts {RULES.codeSeconds / 60} minutes. Nothing moves until you approve.
            </p>
            {!preview && (
              <ol className="mt-8 space-y-2.5 border-t border-line-soft pt-6 text-small text-muted">
                {[
                  "Show your code and read it out at the till.",
                  "Check the shop, the amount and the mark that matches the till.",
                  `Approve, and the ${currency} moves on Stellar.`,
                ].map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="font-mono text-faint tabular">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-auto pt-6">
              {startExtra}
              <Button
                size="lg"
                className="w-full"
                onClick={onStart}
                disabled={view.step === "wallet"}
                tabIndex={tab}
              >
                {view.step === "wallet" ? "Making a testnet wallet…" : "Show my code"}
              </Button>
            </div>
          </div>
        )}

        {view.step === "opening" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-5">
            <Digits value="" lit={0} label="Code not ready yet" />
            <TxSteps status={view.tx} />
          </div>
        )}

        {view.step === "open" && (
          <div className="flex flex-1 flex-col">
            <p className="text-small text-muted">Read this out at the till</p>
            <div className="mt-3">
              <Digits
                value={formatCode(view.code)}
                lit={lit}
                label={`Your code is ${formatCode(view.code).split("").join(" ")}`}
              />
            </div>
            <div className="mt-5">
              <Countdown secondsLeft={codeLeft} total={RULES.codeSeconds} label="Code expires in" />
            </div>
            {view.notice && <p className="mt-4 text-small text-muted">{view.notice}</p>}
            <p className="mt-5 flex items-center gap-2 text-small text-faint">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/50" />
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              Waiting for the till
            </p>
            {!preview && (
              <p className="mt-4 rounded-key border border-line px-4 py-3 text-small text-muted">
                When the till charges, the shop, the amount and a mark show up here. Nothing moves until you
                tap Approve.
              </p>
            )}
            <div className="mt-auto">
              <Button variant="ghost" className="w-full" onClick={onCancel} tabIndex={tab}>
                Cancel code
              </Button>
            </div>
          </div>
        )}

        {(view.step === "charged" || view.step === "approving" || view.step === "rejecting") && (
          <div className="flex flex-1 flex-col">
            <p className="text-small text-muted">
              Charge on {formatCode(view.code).replace(/(\d{3})(\d{3})/, "$1 $2")}
            </p>
            <p className="mt-2 text-[40px] font-semibold leading-[44px] tracking-[-1.2px] tabular">
              {formatAmount(view.charge.amount)}
              <span className="ml-1.5 text-[18px] font-medium tracking-normal text-muted">{currency}</span>
            </p>
            <p className="mt-1 truncate text-body">{view.charge.label}</p>
            <p className="text-micro text-faint">
              from {shortAddress(view.charge.merchant)} · name not verified
            </p>
            <div className="mt-4 flex items-center gap-3">
              <MatchMarkIcon mark={matchMark(view.charge.id)} />
              <span className="text-small text-muted">Same mark on the till?</span>
            </div>
            <div className="mt-4">
              {view.step === "approving" ? (
                <TxSteps status={view.tx} />
              ) : (
                <Countdown secondsLeft={approveLeft} total={RULES.approveSeconds} label="Approve within" />
              )}
            </div>
            <div className="mt-auto grid grid-cols-[1fr_1.4fr] gap-2">
              <Button
                variant="secondary"
                size="lg"
                onClick={onReject}
                disabled={view.step !== "charged"}
                tabIndex={tab}
              >
                {view.step === "rejecting" ? "Rejecting…" : "Reject"}
              </Button>
              <Button size="lg" onClick={onApprove} disabled={view.step !== "charged"} tabIndex={tab}>
                {view.step === "approving" ? "Approving…" : "Approve"}
              </Button>
            </div>
          </div>
        )}

        {view.step === "paid" && (
          <div className="flex flex-1 flex-col">
            <div className="flex items-center gap-2 text-paid">
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-body font-medium">Paid</span>
            </div>
            <p className="mt-3 text-[40px] font-semibold leading-[44px] tracking-[-1.2px] tabular">
              {formatAmount(view.charge.amount)}
              <span className="ml-1.5 text-[18px] font-medium tracking-normal text-muted">{currency}</span>
            </p>
            <p className="mt-1 truncate text-body">{view.charge.label}</p>
            <div className="mt-4">
              <MatchMarkIcon mark={matchMark(view.charge.id)} size="sm" />
            </div>
            <div className="mt-auto flex flex-col gap-2">
              {preview ? (
                <span className="text-center text-small text-faint">
                  Receipt links to the real transaction
                </span>
              ) : (
                <a
                  href={txUrl(view.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center rounded-button border border-line-strong text-[15px] text-text hover:bg-white/[0.04]"
                >
                  View transaction ↗
                </a>
              )}
              <Button variant="ghost" onClick={onReset} tabIndex={tab}>
                Done
              </Button>
            </div>
          </div>
        )}

        {view.step === "ended" && (
          <div className="flex flex-1 flex-col">
            <p className="text-[22px] font-semibold leading-7 tracking-[-0.3px] text-balance">
              {view.reason === "expired" ? "Code expired." : "Code cancelled."}
            </p>
            <p className="mt-2 text-small text-muted">Nothing was paid.</p>
            <div className="mt-auto">
              <Button size="lg" className="w-full" onClick={onReset} tabIndex={tab}>
                New code
              </Button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-[10px] border border-error/25 bg-error/[0.06] px-3 py-2 text-small text-error"
        >
          {error.message}
        </p>
      )}
    </div>
  );
}
