import { CURRENCIES, type Currency } from "../lib/client.ts";

const NOTES: Record<Currency, string> = {
  USDC: "Test dollars",
  XLM: "Stellar's own coin",
};

/** Two-way switch between the USDC and XLM deployments. */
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
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="mb-3 grid grid-cols-2 gap-1 rounded-[10px] border border-line p-1"
    >
      {CURRENCIES.map((c) => {
        const on = c === value;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(c)}
            className={`flex flex-col items-start rounded-[7px] px-3 py-1.5 text-left transition-colors disabled:opacity-50 ${
              on ? "bg-white/[0.08] text-text" : "text-muted hover:text-text"
            }`}
          >
            <span className="text-small font-medium">{c}</span>
            <span className="text-micro text-faint">{NOTES[c]}</span>
          </button>
        );
      })}
    </div>
  );
}
