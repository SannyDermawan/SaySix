import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { RULES, formatCode } from "@saysix/client";
import { durationText, useReducedMotion } from "../../lib/clock.ts";
import { pressable } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { Digits } from "../Digits.tsx";
import { SwapText, rise } from "./motionBits.tsx";

/** A Bayarin code: shown big, with a way to send it by chat to someone at the shop. */
export function RemoteCode({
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
  const reduced = useReducedMotion();
  const up = rise(reduced);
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
      <motion.p variants={up} className="text-small text-muted">
        Bayarin code: send it to the person at the shop
      </motion.p>
      <div className="mt-3">
        <Digits value={digits} lit={lit} label={`Your code is ${digits.split("").join(" ")}`} />
      </div>
      <motion.div variants={up} className="mt-5">
        {children}
      </motion.div>
      <motion.div variants={up} className="mt-4 grid grid-cols-[1fr_88px] gap-2">
        <motion.a
          {...pressable(reduced)}
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          tabIndex={tab}
          className="inline-flex h-10 items-center justify-center rounded-button border border-line-strong text-[14px] font-medium text-text hover:bg-white/[0.04]"
        >
          Send by WhatsApp ↗
        </motion.a>
        <Button variant="secondary" onClick={copy} tabIndex={tab}>
          <SwapText text={copied ? "Copied" : "Copy"} reduced={reduced} />
        </Button>
      </motion.div>
      <motion.p variants={up} className="mt-4 rounded-key border border-line px-4 py-3 text-small text-muted">
        Ask the person at the shop which number the till shows before you approve.
      </motion.p>
      <motion.p variants={up} className="mt-4 flex items-center gap-2 text-small text-faint">
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/50" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        Waiting for the shop to charge it
      </motion.p>
      <motion.div variants={up} className="mt-auto pt-4">
        <Button variant="ghost" className="w-full" onClick={onCancel} tabIndex={tab}>
          Cancel code
        </Button>
      </motion.div>
    </div>
  );
}
