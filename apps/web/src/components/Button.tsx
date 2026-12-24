import { motion, type HTMLMotionProps } from "motion/react";
import { useReducedMotion } from "../lib/clock.ts";
import { pressable } from "../lib/motion.ts";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const STYLES: Record<Variant, string> = {
  primary: "btn-solid",
  secondary:
    "bg-white/[0.05] text-text border border-line hover:bg-[#191a1b] active:bg-surface-2 disabled:text-faint",
  ghost: "text-muted hover:text-text hover:bg-white/[0.06] disabled:text-faint",
  danger: "text-error border border-error/30 hover:bg-error/10 disabled:opacity-50",
};

// Colours ease when a button turns on or off (Approve opening once the number is
// picked), set inline so it wins over the variant's own transition. The press itself
// is motion's: a CSS transition on transform would drag behind it.
const COLOURS =
  "background-color 220ms var(--ease-link), color 220ms var(--ease-link), border-color 220ms var(--ease-link)";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  pill = false,
  style,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** Fully rounded, for marketing calls to action. */
  pill?: boolean;
}) {
  const reduced = useReducedMotion();
  const height =
    size === "lg" ? "h-11 px-5 text-[15px]" : size === "sm" ? "h-8 px-3 text-small" : "h-10 px-4 text-[14px]";
  // With reduced motion there is no motion press, so the plain CSS press stays.
  const press = reduced ? "active:scale-[0.98]" : "";
  return (
    <motion.button
      type="button"
      {...(props as HTMLMotionProps<"button">)}
      {...pressable(reduced)}
      style={{ transition: reduced ? `${COLOURS}, transform 160ms var(--ease-link)` : COLOURS, ...style }}
      className={`inline-flex select-none items-center justify-center gap-2 ${pill ? "rounded-full" : "rounded-button"} font-medium ${press} ${height} ${STYLES[variant]} ${className}`}
    />
  );
}
