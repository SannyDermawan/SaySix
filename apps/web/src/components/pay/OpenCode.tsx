import type { ReactNode } from "react";
import { motion } from "motion/react";
import { formatCode } from "@saysix/client";
import { useReducedMotion } from "../../lib/clock.ts";
import { Button } from "../Button.tsx";
import { Digits } from "../Digits.tsx";
import { rise } from "./motionBits.tsx";

/** A normal code, open and waiting for the till to charge it. */
export function OpenCode({
  code,
  lit,
  notice,
  preview,
  onCancel,
  tab,
  children,
}: {
  code: number;
  lit: number;
  notice?: string;
  preview: boolean;
  onCancel?: () => void;
  tab: number | undefined;
  /** The countdown. */
  children: ReactNode;
}) {
  const up = rise(useReducedMotion());
  return (
    <div className="flex flex-1 flex-col">
      <motion.p variants={up} className="text-small text-muted">
        Read this out at the till
      </motion.p>
      <div className="mt-3">
        <Digits
          value={formatCode(code)}
          lit={lit}
          label={`Your code is ${formatCode(code).split("").join(" ")}`}
        />
      </div>
      <motion.div variants={up} className="mt-5">
        {children}
      </motion.div>
      {notice && (
        <motion.p variants={up} className="mt-4 text-small text-muted">
          {notice}
        </motion.p>
      )}
      <motion.p variants={up} className="mt-5 flex items-center gap-2 text-small text-faint">
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/50" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        Waiting for the till
      </motion.p>
      {!preview && (
        <motion.p
          variants={up}
          className="mt-4 rounded-key border border-line px-4 py-3 text-small text-muted"
        >
          When the till charges, the shop, the amount and a mark show up here. Nothing moves until you pick
          the till's number and tap Approve.
        </motion.p>
      )}
      <motion.div variants={up} className="mt-auto">
        <Button variant="ghost" className="w-full" onClick={onCancel} tabIndex={tab}>
          Cancel code
        </Button>
      </motion.div>
    </div>
  );
}
