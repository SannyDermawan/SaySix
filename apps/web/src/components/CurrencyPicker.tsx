import { useId } from "react";
import { motion } from "motion/react";
import { CURRENCIES, type Currency } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { SPRING, pressable } from "../lib/motion.ts";

const NOTES: Record<Currency, string> = {
  USDC: "Test dollars",
  XLM: "Stellar's own coin",
};

/** Two-way switch between the USDC and XLM deployments. The highlight slides to the choice. */
export function CurrencyPicker({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: Currency;
  onChange: (c: Currency) => void;
  label: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotion();
  const pill = `currency-pill-${useId()}`;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="mb-3 grid grid-cols-2 gap-1 rounded-[10px] border border-line p-1"
    >
      {CURRENCIES.map((c) => {
        const on = c === value;
        return (
          <motion.button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(c)}
            {...(disabled ? {} : pressable(reduced))}
            className={`relative flex flex-col items-start rounded-[7px] px-3 py-1.5 text-left transition-colors disabled:opacity-50 ${
              on ? "text-text" : "text-muted hover:text-text"
            }`}
          >
            {on && (
              <motion.span
                aria-hidden
                layoutId={pill}
                transition={reduced ? { duration: 0 } : SPRING}
                className="absolute inset-0 rounded-[7px] bg-white/[0.08]"
              />
            )}
            <span className="relative text-small font-medium">{c}</span>
            <span className="relative text-micro text-faint">{NOTES[c]}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
