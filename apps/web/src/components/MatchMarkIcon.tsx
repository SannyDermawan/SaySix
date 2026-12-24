import type { MatchMark, Shape } from "@saysix/client";

const PATHS: Record<Shape, React.ReactNode> = {
  circle: <circle cx="12" cy="12" r="8" />,
  square: <rect x="4.5" y="4.5" width="15" height="15" rx="2" />,
  triangle: <path d="M12 4 20.5 19H3.5Z" />,
  diamond: <path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" />,
  hexagon: <path d="M12 3.5 19.4 7.75v8.5L12 20.5l-7.4-4.25v-8.5Z" />,
  star: <path d="m12 3.5 2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.8l-5.4 2.9 1.2-5.9-4.4-4.1 6-.7Z" />,
  plus: <path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6Z" />,
  ring: (
    <path
      fillRule="evenodd"
      d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm0 4.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
    />
  ),
};

/** The shape and two digits both screens show for the same charge. */
export function MatchMarkIcon({
  mark,
  size = "md",
  hideNumber = false,
}: {
  mark: MatchMark;
  size?: "sm" | "md" | "lg";
  /** Show the shape only, so the buyer has to read the number off the till. */
  hideNumber?: boolean;
}) {
  const box = size === "lg" ? "h-14 px-4 gap-2.5" : size === "sm" ? "h-8 px-2.5 gap-1.5" : "h-10 px-3 gap-2";
  const icon = size === "lg" ? "size-7" : size === "sm" ? "size-4" : "size-5";
  const text = size === "lg" ? "text-[28px]" : size === "sm" ? "text-[15px]" : "text-[18px]";
  return (
    <span
      className={`inline-flex items-center rounded-full border border-accent/30 bg-accent/[0.08] text-accent ${box}`}
      role="img"
      aria-label={hideNumber ? `Match shape: ${mark.shape}` : `Match mark: ${mark.shape} ${mark.number}`}
    >
      <svg viewBox="0 0 24 24" className={icon} fill="currentColor" aria-hidden="true">
        {PATHS[mark.shape]}
      </svg>
      {!hideNumber && (
        <span className={`font-mono font-semibold tabular leading-none ${text}`} aria-hidden="true">
          {mark.number}
        </span>
      )}
    </span>
  );
}
