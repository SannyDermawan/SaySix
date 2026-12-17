import { useId } from "react";

/** The SaySix mark: a teal-to-blue tile with six dots, one for each digit of the code. */
export function Logo({ size = 24, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${id})`} />
      {[19, 32, 45].map((x) =>
        [25, 39].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.6" fill="#fff" />),
      )}
    </svg>
  );
}
