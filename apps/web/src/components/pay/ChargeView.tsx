import { AnimatePresence, motion } from "motion/react";
import { RULES, formatAmount, formatCode } from "@saysix/client";
import type { PayView } from "../../flows/usePayFlow.ts";
import { useReducedMotion } from "../../lib/clock.ts";
import { shortAddress, type Currency } from "../../lib/client.ts";
import { DUR, EASE_OUT } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { Countdown } from "../Countdown.tsx";
import { TxSteps } from "../TxSteps.tsx";
import { CheckNumber } from "./CheckNumber.tsx";
import { SwapText, rise } from "./motionBits.tsx";

type ChargeStep = Extract<PayView, { step: "charged" | "approving" | "rejecting" }>;

/** A charge came in: the amount, the shop, the check number, and Approve or Reject. */
export function ChargeView({
  view,
  currency,
  picked,
  checked,
  onPick,
  approveLeft,
  onApprove,
  onReject,
  tab,
}: {
  view: ChargeStep;
  currency: Currency;
  picked: string | undefined;
  /** The buyer picked the till's number. */
  checked: boolean;
  onPick: (value: string) => void;
  approveLeft: number | null;
  onApprove?: () => void;
  onReject?: () => void;
  tab: number | undefined;
}) {
  const reduced = useReducedMotion();
  const up = rise(reduced);
  const swap = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 } };
  return (
    <div className="flex flex-1 flex-col">
      <motion.p variants={up} className="text-small text-muted">
        Charge on {formatCode(view.code).replace(/(\d{3})(\d{3})/, "$1 $2")}
      </motion.p>
      <motion.p
        variants={up}
        className="mt-2 text-[40px] font-semibold leading-[44px] tracking-[-1.2px] tabular"
      >
        {formatAmount(view.charge.amount)}
        <span className="ml-1.5 text-[18px] font-medium tracking-normal text-muted">{currency}</span>
      </motion.p>
      <motion.div variants={up} className="mt-1 flex min-w-0 items-center gap-2">
        <p className="min-w-0 truncate text-body">{view.charge.label}</p>
        <span className="shrink-0 rounded-full border border-line-strong px-2 py-0.5 text-[11px] leading-4 text-muted">
          Shop name not verified
        </span>
      </motion.div>
      <motion.p variants={up} className="text-micro text-faint">
        from {shortAddress(view.charge.merchant)}
      </motion.p>
      <motion.div variants={up}>
        <CheckNumber
          charge={view.charge}
          picked={picked}
          disabled={view.step !== "charged" || picked !== undefined}
          onPick={onPick}
          tab={tab}
        />
      </motion.div>
      <motion.div variants={up} className="mt-3">
        {/* The countdown hands over to the transaction's progress once Approve is tapped. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view.step === "approving" ? "tx" : "countdown"}
            {...swap}
            transition={{ duration: reduced ? 0.1 : DUR.quick, ease: EASE_OUT }}
          >
            {view.step === "approving" ? (
              <TxSteps status={view.tx} />
            ) : (
              <Countdown secondsLeft={approveLeft} total={RULES.approveSeconds} label="Approve within" />
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <motion.div variants={up} className="mt-auto grid grid-cols-[1fr_1.4fr] gap-2">
        <Button
          variant="secondary"
          size="lg"
          onClick={onReject}
          disabled={view.step !== "charged"}
          tabIndex={tab}
        >
          <SwapText text={view.step === "rejecting" ? "Rejecting…" : "Reject"} reduced={reduced} />
        </Button>
        <Button size="lg" onClick={onApprove} disabled={view.step !== "charged" || !checked} tabIndex={tab}>
          <SwapText text={view.step === "approving" ? "Approving…" : "Approve"} reduced={reduced} />
        </Button>
      </motion.div>
    </div>
  );
}
