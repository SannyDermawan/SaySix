import { AnimatePresence, motion } from "motion/react";
import { RULES, formatAmount, formatCode, txUrl } from "@saysix/client";
import type { TillCharge } from "../../flows/useTillFlow.ts";
import type { Currency } from "../../lib/client.ts";
import { DUR, EASE_OUT } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { Countdown } from "../Countdown.tsx";
import { MatchMarkIcon } from "../MatchMarkIcon.tsx";
import { popVariants, riseVariants, swapProps } from "./motion.ts";

/** The amount and shop name, as the waiting and paid states show them. */
function Sale({ charge, currency, reduced }: { charge: TillCharge; currency: Currency; reduced: boolean }) {
  const rise = riseVariants(reduced);
  return (
    <>
      <motion.p variants={rise} className="mt-2 text-[36px] font-semibold leading-10 tracking-[-1px] tabular">
        {formatAmount(charge.amount)}
        <span className="ml-1.5 text-[16px] font-medium tracking-normal text-muted">{currency}</span>
      </motion.p>
      <motion.p variants={rise} className="truncate text-body text-muted">
        {charge.label}
      </motion.p>
    </>
  );
}

/** The charge is on chain; the phone has the 60 seconds to approve it. */
export function TillWaiting({
  charge,
  currency,
  compact,
  secondsLeft,
  reduced,
}: {
  charge: TillCharge;
  currency: Currency;
  compact: boolean;
  secondsLeft: number | null;
  reduced: boolean;
}) {
  const rise = riseVariants(reduced);
  return (
    <>
      <motion.p variants={rise} className="text-small text-muted">
        Waiting for approval on {formatCode(charge.code).replace(/(\d{3})(\d{3})/, "$1 $2")}
      </motion.p>
      <Sale charge={charge} currency={currency} reduced={reduced} />
      <motion.div variants={rise} className="mt-4 flex items-center gap-3">
        <motion.span variants={popVariants(reduced)} className="inline-flex origin-left">
          <MatchMarkIcon mark={charge.mark} size={compact ? "md" : "lg"} />
        </motion.span>
        <span className="text-small text-muted">Ask them to pick this number on their phone</span>
      </motion.div>
      <motion.div variants={rise} className="mt-auto">
        <Countdown secondsLeft={secondsLeft} total={RULES.approveSeconds} label="Phone can approve for" />
      </motion.div>
    </>
  );
}

export function TillPaid({
  charge,
  hash,
  currency,
  preview,
  tab,
  onNewSale,
  reduced,
}: {
  charge: TillCharge;
  hash: string | null;
  currency: Currency;
  preview: boolean;
  tab: number | undefined;
  onNewSale?: () => void;
  reduced: boolean;
}) {
  const rise = riseVariants(reduced);
  return (
    <>
      <motion.div variants={rise} className="flex items-center gap-2 text-paid">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <motion.path
            d="m5 12.5 4.5 4.5L19 7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: DUR.page, ease: EASE_OUT, delay: 0.08 }}
          />
        </svg>
        <span className="text-body font-medium">Paid on chain</span>
      </motion.div>
      <Sale charge={charge} currency={currency} reduced={reduced} />
      <motion.div variants={rise} className="mt-auto flex flex-wrap items-center gap-2">
        <AnimatePresence mode="wait" initial={false}>
          {preview ? null : hash ? (
            <motion.a
              key="link"
              {...swapProps(reduced)}
              href={txUrl(hash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center rounded-button border border-line-strong px-4 text-[15px] hover:bg-white/[0.04]"
            >
              View transaction ↗
            </motion.a>
          ) : (
            <motion.span key="finding" {...swapProps(reduced)} className="text-small text-faint">
              Finding the transaction link…
            </motion.span>
          )}
        </AnimatePresence>
        <Button variant="ghost" onClick={onNewSale} tabIndex={tab}>
          New sale
        </Button>
      </motion.div>
    </>
  );
}

export function TillDeclined({
  reason,
  tab,
  onNewSale,
  reduced,
}: {
  reason: "rejected" | "timeout" | "cancelled";
  tab: number | undefined;
  onNewSale?: () => void;
  reduced: boolean;
}) {
  const rise = riseVariants(reduced);
  return (
    <>
      <motion.p variants={rise} className="text-[22px] font-semibold leading-7 tracking-[-0.3px]">
        {reason === "rejected"
          ? "Rejected on the phone."
          : reason === "cancelled"
            ? "The customer cancelled the code."
            : "Not approved in time."}
      </motion.p>
      <motion.p variants={rise} className="mt-2 text-small text-muted">
        Nothing was paid. A code takes one charge only, so ask the customer for a new code.
      </motion.p>
      <motion.div variants={rise} className="mt-auto">
        <Button size="lg" className="w-full" onClick={onNewSale} tabIndex={tab}>
          New sale
        </Button>
      </motion.div>
    </>
  );
}
