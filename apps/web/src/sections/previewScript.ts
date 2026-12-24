import { RULES, matchMark, type Charge } from "@saysix/client";
import type { PayView } from "../flows/usePayFlow.ts";
import type { TillView } from "../flows/useTillFlow.ts";

/**
 * The scripted loop the hero plays until someone touches it. Made-up data,
 * always labelled "Preview". Nothing here talks to the network.
 */
const CODE = 428_913;
const ID = "7c3e91a40b5d2f86e1c7a93b4d0f2e6a8b1c5d7e9f203a4b6c8d0e2f4a6b8c0d";
const NOW = 1_800_000_000;
const charge: Charge = {
  id: ID,
  merchant: "GDEMOPREVIEWXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  amount: 50_000_000n,
  label: "SaySix Coffee",
  reference: 1n,
  chargedAt: NOW,
  approveBy: NOW + 60,
};
const tillCharge = {
  code: CODE,
  currency: "XLM" as const,
  id: ID,
  mark: matchMark(ID),
  amount: charge.amount,
  label: charge.label,
  approveBy: NOW + 60,
  startLedger: 0,
};

export interface PreviewFrame {
  pay: PayView;
  payLit: number;
  till: TillView;
  tillCode: string;
  /** Which device the eye should be on, for a subtle highlight. */
  focus: "pay" | "till" | "both";
  /** The check number the buyer has picked on the phone, once they have read it off the till. */
  payPick?: string;
  /** Seconds shown on the visible countdown, ticking with the loop. */
  seconds: number;
}

/** Total loop length in ms. */
export const PREVIEW_LENGTH = 14_000;

export function previewFrame(t: number): PreviewFrame {
  // Code countdown starts when the code opens (2.0 s); the approve countdown when the charge lands (7.0 s).
  const seconds =
    t < 7000
      ? RULES.codeSeconds - Math.max(0, Math.floor((t - 2000) / 1000))
      : RULES.approveSeconds - Math.floor((t - 7000) / 1000);
  return { ...frameAt(t), seconds };
}

function frameAt(t: number): Omit<PreviewFrame, "seconds"> {
  const code = "428913";
  const open: PayView = { step: "open", code: CODE, expiresAt: NOW + RULES.codeSeconds, now: NOW };
  const form: TillView = { step: "form" };
  if (t < 1200) return { pay: { step: "start" }, payLit: 0, till: form, tillCode: "", focus: "pay" };
  if (t < 2000)
    return {
      pay: { step: "opening", code: CODE, tx: "sent" },
      payLit: 0,
      till: form,
      tillCode: "",
      focus: "pay",
    };
  if (t < 3600) {
    const lit = Math.min(6, Math.floor((t - 2000) / 160) + 1);
    return { pay: open, payLit: lit, till: form, tillCode: "", focus: "pay" };
  }
  if (t < 6000) {
    const typed = Math.min(6, Math.floor((t - 3600) / 300) + 1);
    return { pay: open, payLit: 6, till: form, tillCode: code.slice(0, typed), focus: "till" };
  }
  if (t < 7000)
    return { pay: open, payLit: 6, till: { step: "charging", tx: "sent" }, tillCode: code, focus: "till" };
  // The buyer reads the number off the till and picks it (8.2 s), then approves.
  const pick = t >= 8200 ? tillCharge.mark.number : undefined;
  if (t < 9400)
    return {
      pay: { step: "charged", code: CODE, charge, now: NOW + 2 },
      ...(pick ? { payPick: pick } : {}),
      payLit: 6,
      till: { step: "waiting", charge: tillCharge, now: NOW + 2 },
      tillCode: code,
      focus: "both",
    };
  if (t < 10_400)
    return {
      pay: { step: "approving", code: CODE, charge, tx: "sent" },
      payPick: tillCharge.mark.number,
      payLit: 6,
      till: { step: "waiting", charge: tillCharge, now: NOW + 5 },
      tillCode: code,
      focus: "pay",
    };
  return {
    pay: { step: "paid", code: CODE, charge, hash: "0".repeat(64) },
    payLit: 6,
    till: { step: "paid", charge: tillCharge, hash: "0".repeat(64) },
    tillCode: code,
    focus: "both",
  };
}
