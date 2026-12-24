import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useCallback, useEffect, useId, useRef, type ReactNode } from "react";
import type { TillView } from "../../flows/useTillFlow.ts";
import type { Currency } from "../../lib/client.ts";
import { DUR, EASE_OUT } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { Digits } from "../Digits.tsx";
import { Keypad } from "../Keypad.tsx";
import { TxSteps } from "../TxSteps.tsx";
import { revealProps, swapProps } from "./motion.ts";

const FIELD =
  "h-10 w-full min-w-0 rounded-[8px] border border-line bg-white/[0.03] px-2.5 text-[16px] text-text outline-none transition-[border-color,background-color] duration-200 ease-out focus:border-white/40";

/** Runs a small animation on `scope` each time `when` turns true. */
function usePulseOn(when: boolean, reduced: boolean, keyframes: Record<string, number[]>) {
  const [scope, run] = useAnimate<HTMLDivElement>();
  const was = useRef(when);
  useEffect(() => {
    if (when && !was.current && !reduced && scope.current) {
      void run(scope.current, keyframes, { duration: DUR.step, ease: EASE_OUT });
    }
    was.current = when;
  }, [when, reduced, run, scope, keyframes]);
  return scope;
}

/** The code settles when the sixth digit lands; Charge wakes when it can be pressed. */
const SETTLE = { scale: [1, 1.025, 1] };
const WAKE = { scale: [1, 1.015, 1] };

/** The sale being typed: amount, shop name, the customer's code, the pad and Charge. */
export function SaleForm({
  view,
  code,
  onCode,
  amount,
  onAmount,
  label,
  onLabel,
  canCharge,
  onCharge,
  listen,
  compact,
  editable,
  tab,
  currency,
  formExtra,
  reduced,
}: {
  view: Extract<TillView, { step: "form" | "wallet" | "charging" }>;
  code: string;
  onCode?: (code: string) => void;
  amount: string;
  onAmount?: (a: string) => void;
  label: string;
  onLabel?: (l: string) => void;
  canCharge: boolean;
  onCharge?: () => void;
  listen: boolean;
  compact: boolean;
  editable: boolean;
  tab: number | undefined;
  currency: Currency;
  formExtra?: ReactNode;
  reduced: boolean;
}) {
  const ids = useId();
  const digit = useCallback((d: string) => onCode?.((code + d).slice(0, 6)), [code, onCode]);
  const back = useCallback(() => onCode?.(code.slice(0, -1)), [code, onCode]);
  const clear = useCallback(() => onCode?.(""), [onCode]);

  const ready = canCharge && view.step === "form";
  const codeScope = usePulseOn(code.length === 6, reduced, SETTLE);
  const chargeScope = usePulseOn(ready, reduced, WAKE);

  return (
    <div
      className={`grid flex-1 gap-4 ${compact ? "grid-cols-[minmax(0,1fr)_minmax(140px,220px)]" : "md:grid-cols-[1fr_240px]"}`}
    >
      <div className="flex min-w-0 flex-col">
        <AnimatePresence initial={false}>
          {formExtra ? (
            <motion.div key="extra" {...revealProps(reduced)}>
              {formExtra}
            </motion.div>
          ) : null}
        </AnimatePresence>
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
              className={`${FIELD} tabular`}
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
                className={FIELD}
              />
            </label>
          )}
        </div>
        <p className={`text-small text-muted ${compact ? "mt-4" : "mt-6"}`}>Code from the customer</p>
        <div ref={codeScope} className="mt-2 origin-left">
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
        {/* Held at the button's height, so the steps that replace it don't shift the pad. */}
        <div className="mt-auto flex min-h-[60px] flex-col justify-end pt-4">
          <AnimatePresence mode="wait" initial={false}>
            {view.step === "charging" ? (
              <motion.div key="steps" {...swapProps(reduced)}>
                <TxSteps status={view.tx} />
              </motion.div>
            ) : (
              <motion.div
                key="charge"
                {...swapProps(reduced)}
                transition={reduced ? { duration: 0.1 } : { duration: DUR.tap, ease: EASE_OUT }}
              >
                <div ref={chargeScope}>
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={onCharge}
                    disabled={!canCharge || view.step === "wallet"}
                    tabIndex={tab}
                  >
                    <motion.span
                      key={view.step}
                      initial={reduced ? false : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={reduced ? { duration: 0 } : { duration: DUR.quick, ease: EASE_OUT }}
                    >
                      {view.step === "wallet"
                        ? "Making a testnet wallet…"
                        : `Charge ${formatSafe(amount)} ${currency}`}
                    </motion.span>
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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
  );
}

function formatSafe(amount: string): string {
  return /^\d{1,7}(\.\d{1,7})?$/.test(amount.trim()) ? amount.trim() : "…";
}
