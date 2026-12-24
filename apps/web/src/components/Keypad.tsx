import { motion, useAnimate } from "motion/react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../lib/clock.ts";
import { DUR, EASE_OUT, pressable } from "../lib/motion.ts";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"] as const;
type Key = (typeof KEYS)[number];

/**
 * A physical-feeling number pad. Also listens to the keyboard (0-9, Backspace,
 * Escape) while `listen` is true, so the till works without a mouse. Each key
 * gives under the finger, and a key typed on the keyboard lights on the pad.
 * The handler always runs first; the motion only follows it.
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
  const reduced = useReducedMotion();
  // Which key last lit, a count so the same key lights again, and whether it
  // came from the keyboard (a tap already dipped the key under the finger).
  const [hit, setHit] = useState<{ key: Key; n: number; typed: boolean } | null>(null);
  const hits = useRef(0);
  const light = useCallback((key: Key, typed: boolean) => setHit({ key, n: ++hits.current, typed }), []);

  const press = useCallback(
    (k: Key) => {
      if (k === "back") onBack();
      else if (k === "clear") onClear();
      else onDigit(k);
    },
    [onBack, onClear, onDigit],
  );

  useEffect(() => {
    if (!listen || disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (/^\d$/.test(e.key)) {
        onDigit(e.key);
        e.preventDefault();
        light(e.key as Key, true);
      } else if (e.key === "Backspace") {
        onBack();
        e.preventDefault();
        light("back", true);
      } else if (e.key === "Escape") {
        onClear();
        light("clear", true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listen, disabled, onDigit, onBack, onClear, light]);

  const size = compact ? "h-11 text-[17px]" : "h-14 text-[20px]";
  return (
    <div className="grid grid-cols-3 content-start gap-2" role="group" aria-label="Number pad">
      {KEYS.map((k) => (
        <PadKey
          key={k}
          k={k}
          size={size}
          disabled={disabled}
          reduced={reduced}
          hitN={hit?.key === k ? hit.n : 0}
          typed={hit?.key === k && hit.typed}
          onPress={press}
          onLight={light}
        />
      ))}
    </div>
  );
}

const PadKey = memo(function PadKey({
  k,
  size,
  disabled,
  reduced,
  hitN,
  typed,
  onPress,
  onLight,
}: {
  k: Key;
  size: string;
  disabled: boolean;
  reduced: boolean;
  /** Changes each time this key is typed on the keyboard or tapped. */
  hitN: number;
  /** The last hit came from the physical keyboard. */
  typed: boolean;
  onPress: (k: Key) => void;
  onLight: (k: Key, typed: boolean) => void;
}) {
  const [scope, animate] = useAnimate<HTMLButtonElement>();

  // A key typed on the keyboard dips as if tapped. A tap already dipped (whileTap).
  useEffect(() => {
    if (!hitN || !typed || reduced || !scope.current) return;
    void animate(scope.current, { scale: [0.96, 1] }, { duration: DUR.step, ease: EASE_OUT });
  }, [hitN, typed, reduced, animate, scope]);

  const label = k === "back" ? "Delete digit" : k === "clear" ? "Clear code" : k;
  // Motion drives the transform here, so the CSS transform transition and
  // :active scale step aside; colours keep their CSS transitions.
  const motionOwnsTransform = !reduced;
  return (
    <motion.button
      ref={scope}
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={() => {
        onPress(k);
        onLight(k, false);
      }}
      {...(disabled ? {} : pressable(reduced))}
      style={
        motionOwnsTransform
          ? {
              transition:
                "background-color var(--duration-hover) var(--ease-link), border-color var(--duration-hover) var(--ease-link)",
            }
          : undefined
      }
      className={`key ${size} relative grid min-w-11 place-items-center font-medium tabular text-text hover:border-white/[0.12] hover:bg-white/[0.06] ${motionOwnsTransform ? "" : "active:scale-[0.97]"} disabled:opacity-40`}
    >
      {hitN > 0 && (
        <motion.span
          key={hitN}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-white/[0.09]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.15 : 0.4, ease: EASE_OUT }}
        />
      )}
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
    </motion.button>
  );
});
