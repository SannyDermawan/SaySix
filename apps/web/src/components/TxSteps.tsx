import { motion } from "motion/react";
import type { TxStatus } from "@saysix/client";
import { useReducedMotion } from "../lib/clock.ts";

const STEPS: { id: TxStatus; label: string }[] = [
  { id: "preparing", label: "Preparing" },
  { id: "waiting-signature", label: "Signing" },
  { id: "sent", label: "Sent" },
  { id: "confirmed", label: "Confirmed" },
];

/** Shows where a transaction is. Only "Confirmed" means it happened. */
export function TxSteps({ status }: { status: TxStatus }) {
  const reduced = useReducedMotion();
  const at = STEPS.findIndex((s) => s.id === status);
  return (
    <ol className="flex items-center gap-1.5 text-micro text-faint" aria-label="Transaction progress">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-1.5" aria-current={i === at ? "step" : undefined}>
          {/* Colours fade as the steps move on; the dot that becomes current gives a small pulse. */}
          <motion.span
            className={`size-1.5 rounded-full transition-colors duration-300 ${i < at ? "bg-muted" : i === at ? "bg-accent animate-pulse" : "bg-line-strong"}`}
            initial={false}
            animate={{ scale: i === at && !reduced ? [1, 1.7, 1] : 1 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            aria-hidden="true"
          />
          <span
            className={`transition-colors duration-300 ${i === at ? "text-text" : i < at ? "text-muted" : ""}`}
          >
            {s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
