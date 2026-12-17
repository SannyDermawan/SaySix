type Variant = "primary" | "secondary" | "ghost" | "danger";

const STYLES: Record<Variant, string> = {
  primary:
    "bg-primary text-on-primary hover:bg-white active:bg-[#d4d4d6] disabled:bg-white/[0.08] disabled:text-faint",
  secondary:
    "bg-white/[0.05] text-text border border-line hover:bg-[#191a1b] active:bg-surface-2 disabled:text-faint",
  ghost: "text-muted hover:text-text hover:bg-white/[0.06] disabled:text-faint",
  danger: "text-error border border-error/30 hover:bg-error/10 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  pill = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** Fully rounded, for marketing calls to action. */
  pill?: boolean;
}) {
  const height =
    size === "lg" ? "h-11 px-5 text-[15px]" : size === "sm" ? "h-8 px-3 text-small" : "h-10 px-4 text-[14px]";
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex select-none items-center justify-center gap-2 ${pill ? "rounded-full" : "rounded-button"} font-medium transition-[background-color,color,transform] duration-[160ms] ease-link active:scale-[0.98] ${height} ${STYLES[variant]} ${className}`}
    />
  );
}
