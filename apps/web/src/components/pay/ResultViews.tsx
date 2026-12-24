import { motion } from "motion/react";
import { RULES, formatAmount, matchMark, txUrl, type Charge } from "@saysix/client";
import type { EndReason } from "../../flows/usePayFlow.ts";
import { useReducedMotion } from "../../lib/clock.ts";
import type { Currency } from "../../lib/client.ts";
import { EASE_OUT, pressable } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { MatchMarkIcon } from "../MatchMarkIcon.tsx";
import { rise } from "./motionBits.tsx";

/** The charge went through: the receipt. */
export function PaidView({
  charge,
  hash,
  currency,
  preview,
  onReset,
  tab,
}: {
  charge: Charge;
  hash: string;
  currency: Currency;
  preview: boolean;
  onReset?: () => void;
  tab: number | undefined;
}) {
  const reduced = useReducedMotion();
  const up = rise(reduced);
  return (
    <div className="flex flex-1 flex-col">
      <motion.div variants={up} className="flex items-center gap-2 text-paid">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          {/* The tick draws itself in. */}
          <motion.path
            d="m5 12.5 4.5 4.5L19 7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.15, ease: EASE_OUT }}
          />
        </svg>
        <span className="text-body font-medium">Paid</span>
      </motion.div>
      <motion.p
        variants={up}
        className="mt-3 text-[40px] font-semibold leading-[44px] tracking-[-1.2px] tabular"
      >
        {formatAmount(charge.amount)}
        <span className="ml-1.5 text-[18px] font-medium tracking-normal text-muted">{currency}</span>
      </motion.p>
      <motion.p variants={up} className="mt-1 truncate text-body">
        {charge.label}
      </motion.p>
      <motion.div variants={up} className="mt-4">
        <MatchMarkIcon mark={matchMark(charge.id)} size="sm" />
      </motion.div>
      <motion.div variants={up} className="mt-auto flex flex-col gap-2">
        {preview ? (
          <span className="text-center text-small text-faint">Receipt links to the real transaction</span>
        ) : (
          <motion.a
            {...pressable(reduced)}
            href={txUrl(hash)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-button border border-line-strong text-[15px] text-text hover:bg-white/[0.04]"
          >
            View transaction ↗
          </motion.a>
        )}
        <Button variant="ghost" onClick={onReset} tabIndex={tab}>
          Done
        </Button>
      </motion.div>
    </div>
  );
}

/** The code closed without a payment: expired, cancelled, rejected or voided. */
export function EndedView({
  reason,
  onNewCode,
  onReset,
  tab,
}: {
  reason: EndReason;
  onNewCode?: () => void;
  onReset?: () => void;
  tab: number | undefined;
}) {
  const up = rise(useReducedMotion());
  return (
    <div className="flex flex-1 flex-col">
      <motion.p variants={up} className="text-[22px] font-semibold leading-7 tracking-[-0.3px] text-balance">
        {ENDED[reason].title}
      </motion.p>
      <motion.p variants={up} className="mt-2 text-small text-muted">
        {ENDED[reason].body}
      </motion.p>
      <motion.div variants={up} className="mt-auto flex flex-col gap-2">
        <Button size="lg" className="w-full" onClick={onNewCode ?? onReset} tabIndex={tab}>
          Open a new code
        </Button>
        {onNewCode && (
          <Button variant="ghost" onClick={onReset} tabIndex={tab}>
            Done
          </Button>
        )}
      </motion.div>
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
