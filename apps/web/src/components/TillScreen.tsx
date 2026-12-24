import { useCallback, useId, type ReactNode } from "react";
import { RULES, formatAmount, formatCode, txUrl, type SaySixError } from "@saysix/client";
import type { TillView } from "../flows/useTillFlow.ts";
import { useSecondsLeft } from "../lib/clock.ts";
import type { Currency } from "../lib/client.ts";
import { Button } from "./Button.tsx";
import { Countdown } from "./Countdown.tsx";
import { Digits } from "./Digits.tsx";
import { Keypad } from "./Keypad.tsx";
import { MatchMarkIcon } from "./MatchMarkIcon.tsx";
import { TxSteps } from "./TxSteps.tsx";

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

/** The till. Pure view: give it a state and handlers. */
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
  const ids = useId();
  const approveBy = view.step === "waiting" ? view.charge.approveBy : null;
  const liveSecondsLeft = useSecondsLeft(approveBy, view.step === "waiting" && !preview ? view.now : null);
  const secondsLeft = preview ? (previewSeconds ?? RULES.approveSeconds) : liveSecondsLeft;
  const editable = view.step === "form" && !preview;
  const tab = preview ? -1 : undefined;

  const digit = useCallback((d: string) => onCode?.((code + d).slice(0, 6)), [code, onCode]);
  const back = useCallback(() => onCode?.(code.slice(0, -1)), [code, onCode]);
  const clear = useCallback(() => onCode?.(""), [onCode]);

  return (
    <div className={`flex h-full flex-1 flex-col text-text ${compact ? "p-4" : "p-6"}`}>
      {header && (
        <div className="mb-4 flex items-center justify-between text-micro text-faint">
          <span className="font-medium text-muted">Till</span>
          <span>Testnet</span>
        </div>
      )}

      {(view.step === "form" || view.step === "wallet" || view.step === "charging") && (
        <div
          className={`grid flex-1 gap-4 ${compact ? "grid-cols-[minmax(0,1fr)_minmax(140px,220px)]" : "md:grid-cols-[1fr_240px]"}`}
        >
          <div className="flex min-w-0 flex-col">
            {formExtra}
            <div className={compact ? "max-w-[260px]" : "grid grid-cols-[0.55fr_1.45fr] gap-2"}>
              <label className="flex flex-col gap-1" htmlFor={`${ids}-amount`}>
                <span className="text-micro text-muted">Amount ({currency})</span>
                <input
                  id={`${ids}-amount`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  readOnly={!editable}
                  tabIndex={tab}
                  onChange={(e) => onAmount?.(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-[8px] border border-line bg-white/[0.03] px-2.5 text-[16px] tabular text-text outline-none focus:border-white/40"
                />
              </label>
              {!compact && (
                <label className="flex flex-col gap-1" htmlFor={`${ids}-label`}>
                  <span className="text-micro text-muted">Shop name</span>
                  <input
                    id={`${ids}-label`}
                    autoComplete="off"
                    maxLength={32}
                    value={label}
                    readOnly={!editable}
                    tabIndex={tab}
                    onChange={(e) => onLabel?.(e.target.value)}
                    className="h-10 w-full min-w-0 rounded-[8px] border border-line bg-white/[0.03] px-2.5 text-[16px] text-text outline-none focus:border-white/40"
                  />
                </label>
              )}
            </div>
            <p className={`text-small text-muted ${compact ? "mt-4" : "mt-6"}`}>Code from the customer</p>
            <div className="mt-2">
              <Digits
                value={code}
                lit={code.length}
                size={compact ? "md" : "xl"}
                active={editable}
                label={`Code typed: ${code.length} of 6 digits`}
              />
            </div>
            {!compact && (
              <p className="mt-3 text-small text-faint">
                The customer reads it from their phone. Your keyboard works too.
              </p>
            )}
            <div className="mt-auto pt-4">
              {view.step === "charging" ? (
                <TxSteps status={view.tx} />
              ) : (
                <Button
                  size="lg"
                  className="w-full"
                  onClick={onCharge}
                  disabled={!canCharge || view.step === "wallet"}
                  tabIndex={tab}
                >
                  {view.step === "wallet"
                    ? "Making a testnet wallet…"
                    : `Charge ${formatSafe(amount)} ${currency}`}
                </Button>
              )}
            </div>
          </div>
          <Keypad
            onDigit={digit}
            onBack={back}
            onClear={clear}
            disabled={!editable}
            listen={listen && editable}
            compact={compact}
          />
        </div>
      )}

      {view.step === "waiting" && (
        <div className="flex flex-1 flex-col" aria-live="polite">
          <p className="text-small text-muted">
            Waiting for approval on {formatCode(view.charge.code).replace(/(\d{3})(\d{3})/, "$1 $2")}
          </p>
          <p className="mt-2 text-[36px] font-semibold leading-10 tracking-[-1px] tabular">
            {formatAmount(view.charge.amount)}
            <span className="ml-1.5 text-[16px] font-medium tracking-normal text-muted">{currency}</span>
          </p>
          <p className="truncate text-body text-muted">{view.charge.label}</p>
          <div className="mt-4 flex items-center gap-3">
            <MatchMarkIcon mark={view.charge.mark} size={compact ? "md" : "lg"} />
            <span className="text-small text-muted">Ask them to pick this number on their phone</span>
          </div>
          <div className="mt-auto">
            <Countdown secondsLeft={secondsLeft} total={RULES.approveSeconds} label="Phone can approve for" />
          </div>
        </div>
      )}

      {view.step === "paid" && (
        <div className="flex flex-1 flex-col" aria-live="polite">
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
            <span className="text-body font-medium">Paid on chain</span>
          </div>
          <p className="mt-2 text-[36px] font-semibold leading-10 tracking-[-1px] tabular">
            {formatAmount(view.charge.amount)}
            <span className="ml-1.5 text-[16px] font-medium tracking-normal text-muted">{currency}</span>
          </p>
          <p className="truncate text-body text-muted">{view.charge.label}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            {preview ? null : view.hash ? (
              <a
                href={txUrl(view.hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center rounded-button border border-line-strong px-4 text-[15px] hover:bg-white/[0.04]"
              >
                View transaction ↗
              </a>
            ) : (
              <span className="text-small text-faint">Finding the transaction link…</span>
            )}
            <Button variant="ghost" onClick={onNewSale} tabIndex={tab}>
              New sale
            </Button>
          </div>
        </div>
      )}

      {view.step === "declined" && (
        <div className="flex flex-1 flex-col" aria-live="polite">
          <p className="text-[22px] font-semibold leading-7 tracking-[-0.3px]">
            {view.reason === "rejected"
              ? "Rejected on the phone."
              : view.reason === "cancelled"
                ? "The customer cancelled the code."
                : "Not approved in time."}
          </p>
          <p className="mt-2 text-small text-muted">
            Nothing was paid. A code takes one charge only, so ask the customer for a new code.
          </p>
          <div className="mt-auto">
            <Button size="lg" className="w-full" onClick={onNewSale} tabIndex={tab}>
              New sale
            </Button>
          </div>
        </div>
      )}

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

function formatSafe(amount: string): string {
  return /^\d{1,7}(\.\d{1,7})?$/.test(amount.trim()) ? amount.trim() : "…";
}
