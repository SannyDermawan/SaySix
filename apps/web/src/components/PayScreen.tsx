import { useState, type ReactNode } from "react";
import {
  RULES,
  checkChoices,
  formatAmount,
  formatCode,
  matchMark,
  txUrl,
  type Charge,
  type SaySixError,
} from "@saysix/client";
import type { EndReason, PayView } from "../flows/usePayFlow.ts";
import { durationText, useSecondsLeft } from "../lib/clock.ts";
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
              The code lasts {durationText(RULES.codeSeconds)}. Nothing moves until you approve.
            </p>
            {!preview && (
              <ol className="mt-8 space-y-2.5 border-t border-line-soft pt-6 text-small text-muted">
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
              {onStartRemote && (
                <>
                  <Button
                    variant="secondary"
                    size="lg"
                    className="mt-2 w-full"
                    onClick={onStartRemote}
                    disabled={view.step === "wallet"}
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
            </div>
          </div>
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
              <Countdown secondsLeft={codeLeft} total={codeTotal} label="Code expires in" />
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
                pick the till's number and tap Approve.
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
            <div className="mt-1 flex min-w-0 items-center gap-2">
              <p className="min-w-0 truncate text-body">{view.charge.label}</p>
              <span className="shrink-0 rounded-full border border-line-strong px-2 py-0.5 text-[11px] leading-4 text-muted">
                Shop name not verified
              </span>
            </div>
            <p className="text-micro text-faint">from {shortAddress(view.charge.merchant)}</p>
            <CheckNumber
              charge={view.charge}
              picked={picked}
              disabled={view.step !== "charged" || picked !== undefined}
              onPick={(value) => setPick({ id: view.charge.id, value })}
              tab={tab}
            />
            <div className="mt-3">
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
              <Button
                size="lg"
                onClick={onApprove}
                disabled={view.step !== "charged" || !checked}
                tabIndex={tab}
              >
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
              {ENDED[view.reason].title}
            </p>
            <p className="mt-2 text-small text-muted">{ENDED[view.reason].body}</p>
            <div className="mt-auto flex flex-col gap-2">
              <Button size="lg" className="w-full" onClick={onNewCode ?? onReset} tabIndex={tab}>
                Open a new code
              </Button>
              {onNewCode && (
                <Button variant="ghost" onClick={onReset} tabIndex={tab}>
                  Done
                </Button>
              )}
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

const ENDED: Record<EndReason, { title: string; body: string }> = {
  expired: { title: "Code expired.", body: "Nothing was paid." },
  cancelled: { title: "Code cancelled.", body: "Nothing was paid." },
  rejected: {
    title: "Charge rejected. This code is closed.",
    body: "Nothing was paid. A code takes one charge only, so the shop cannot charge it again. Open a new code to pay.",
  },
  voided: {
    title: "Charge voided. This code is closed.",
    body: `The charge waited ${RULES.approveSeconds} seconds without an answer, so nothing was paid. Open a new code to pay.`,
  },
};

/**
 * "Which number does the till show?" The phone shows the shape but not the
 * number; the buyer reads the number off the till and picks it from three.
 */
function CheckNumber({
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
  const mark = matchMark(charge.id);
  const choices = checkChoices(charge.id);
  const right = picked !== undefined && picked === mark.number;
  const wrong = picked !== undefined && !right;
  return (
    <div className="mt-3">
      {right ? (
        <div className="flex items-center gap-3">
          <MatchMarkIcon mark={mark} />
          <span className="text-small text-paid">Matches the till</span>
        </div>
      ) : (
        <div role="group" aria-label="Which number does the till show?">
          <p className="text-small text-muted" aria-hidden="true">
            Which number does the till show?
          </p>
          <div className="mt-2 flex items-center gap-2">
            <MatchMarkIcon mark={mark} hideNumber />
            {choices.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onPick(n)}
                disabled={disabled}
                tabIndex={tab}
                aria-pressed={picked === n}
                className={`h-10 flex-1 rounded-button border font-mono text-[18px] font-semibold tabular transition-colors ${
                  picked === n
                    ? "border-error/40 bg-error/[0.08] text-error"
                    : "border-line bg-white/[0.05] text-text enabled:hover:bg-white/[0.08] disabled:text-faint"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}
      {wrong && (
        <p
          role="alert"
          className="mt-2 rounded-[10px] border border-error/25 bg-error/[0.06] px-3 py-2 text-small text-error"
        >
          That is not this charge&apos;s number. Do not approve; ask the shop to check.
        </p>
      )}
    </div>
  );
}

/** A Bayarin code: shown big, with a way to send it by chat to someone at the shop. */
function RemoteCode({
  code,
  lit,
  preview,
  onCancel,
  children,
}: {
  code: number;
  lit: number;
  preview: boolean;
  onCancel?: () => void;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const digits = formatCode(code);
  const spaced = digits.replace(/(\d{3})(\d{3})/, "$1 $2");
  const message = `SaySix code ${spaced}. Give it to the shop; I will approve the payment from my phone. It lasts ${durationText(RULES.remoteCodeSeconds)}.`;
  const tab = preview ? -1 : undefined;
  const copy = () => {
    void navigator.clipboard?.writeText(spaced).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => undefined,
    );
  };
  return (
    <div className="flex flex-1 flex-col">
      <p className="text-small text-muted">Bayarin code: send it to the person at the shop</p>
      <div className="mt-3">
        <Digits value={digits} lit={lit} label={`Your code is ${digits.split("").join(" ")}`} />
      </div>
      <div className="mt-5">{children}</div>
      <div className="mt-4 grid grid-cols-[1fr_88px] gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          tabIndex={tab}
          className="inline-flex h-10 items-center justify-center rounded-button border border-line-strong text-[14px] font-medium text-text hover:bg-white/[0.04]"
        >
          Send by WhatsApp ↗
        </a>
        <Button variant="secondary" onClick={copy} tabIndex={tab}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <p className="mt-4 rounded-key border border-line px-4 py-3 text-small text-muted">
        Ask the person at the shop which number the till shows before you approve.
      </p>
      <p className="mt-4 flex items-center gap-2 text-small text-faint">
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/50" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        Waiting for the shop to charge it
      </p>
      <div className="mt-auto pt-4">
        <Button variant="ghost" className="w-full" onClick={onCancel} tabIndex={tab}>
          Cancel code
        </Button>
      </div>
    </div>
  );
}
