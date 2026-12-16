type Variant = "primary" | "secondary" | "ghost" | "danger";

const STYLES: Record<Variant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-[#ffdb4d] active:bg-[#f2c500] disabled:bg-accent/40 disabled:text-on-accent/70",
  secondary:
    "bg-surface-3 text-text border border-line-strong hover:bg-[#202124] active:bg-surface-2 disabled:text-faint",
  ghost: "text-muted hover:text-text hover:bg-white/[0.06] disabled:text-faint",
  danger: "text-error border border-error/30 hover:bg-error/10 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
}) {
  const height =
    size === "lg" ? "h-12 px-5 text-body" : size === "sm" ? "h-9 px-3 text-small" : "h-11 px-4 text-[15px]";
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-button font-medium transition-[background-color,color,transform] duration-[150ms] ease-out active:scale-[0.98] ${height} ${STYLES[variant]} ${className}`}
    />
  );
}
