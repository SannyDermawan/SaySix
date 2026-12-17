import { useEffect } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"] as const;

/**
 * A physical-feeling number pad. Also listens to the keyboard (0-9, Backspace,
 * Escape) while `listen` is true, so the till works without a mouse.
 */
export function Keypad({
  onDigit,
  onBack,
  onClear,
  disabled = false,
  listen = false,
  compact = false,
}: {
  onDigit: (d: string) => void;
  onBack: () => void;
  onClear: () => void;
  disabled?: boolean;
  listen?: boolean;
  compact?: boolean;
}) {
  useEffect(() => {
    if (!listen || disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (/^\d$/.test(e.key)) {
        onDigit(e.key);
        e.preventDefault();
      } else if (e.key === "Backspace") {
        onBack();
        e.preventDefault();
      } else if (e.key === "Escape") {
        onClear();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listen, disabled, onDigit, onBack, onClear]);

  const size = compact ? "h-11 text-[17px]" : "h-14 text-[20px]";
  return (
    <div className="grid grid-cols-3 content-start gap-2" role="group" aria-label="Number pad">
      {KEYS.map((k) => {
        const label = k === "back" ? "Delete digit" : k === "clear" ? "Clear code" : k;
        return (
          <button
            key={k}
            type="button"
            disabled={disabled}
            aria-label={label}
            onClick={() => (k === "back" ? onBack() : k === "clear" ? onClear() : onDigit(k))}
            className={`key ${size} grid min-w-11 place-items-center font-medium tabular text-text hover:border-white/[0.12] hover:bg-white/[0.06] active:scale-[0.97] disabled:opacity-40`}
          >
            {k === "back" ? (
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M9 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5-6Z" strokeLinejoin="round" />
                <path d="m12 10 4 4m0-4-4 4" strokeLinecap="round" />
              </svg>
            ) : k === "clear" ? (
              <span className="font-sans text-small text-muted">Clear</span>
            ) : (
              k
            )}
          </button>
        );
      })}
    </div>
  );
}
