/** Stroops per XLM. */
export const STROOPS = 10_000_000n;

/** Largest amount the till accepts, to keep typos from emptying a test wallet. */
export const MAX_AMOUNT_XLM = 1_000;

/**
 * Parses a decimal XLM amount ("5", "0.25", "12.5000001") into stroops.
 * Returns null for anything that is not a plain positive number with at most
 * 7 decimals and not above MAX_AMOUNT_XLM.
 */
export function parseAmount(input: string): bigint | null {
  const text = input.trim();
  const match = /^(\d{1,7})(?:\.(\d{1,7}))?$/.exec(text);
  if (!match) return null;
  const whole = BigInt(match[1]!);
  const frac = BigInt((match[2] ?? "").padEnd(7, "0"));
  const stroops = whole * STROOPS + frac;
  if (stroops <= 0n || stroops > BigInt(MAX_AMOUNT_XLM) * STROOPS) return null;
  return stroops;
}

/** 50000000n → "5", 2500000n → "0.25". */
export function formatAmount(stroops: bigint): string {
  const negative = stroops < 0n;
  const abs = negative ? -stroops : stroops;
  const whole = abs / STROOPS;
  const frac = (abs % STROOPS).toString().padStart(7, "0").replace(/0+$/, "");
  return (negative ? "-" : "") + whole.toString() + (frac ? "." + frac : "");
}
