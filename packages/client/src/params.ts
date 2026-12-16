import { parseAmount } from "./amount.ts";
import { cleanLabel } from "./label.ts";

export interface TillPrefill {
  amount: bigint | null;
  label: string | null;
  reference: bigint | null;
  /** Parameters that were present but rejected, for an honest notice. */
  rejected: string[];
}

const MAX_REF = 2n ** 64n - 1n;

/**
 * Reads /till?amount=5&label=Kopi+SaySix&ref=42. Every value is validated;
 * anything that does not pass is dropped and listed in `rejected`. Values are
 * only ever shown as text, never as HTML or links.
 */
export function parseTillParams(search: string | URLSearchParams): TillPrefill {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const out: TillPrefill = { amount: null, label: null, reference: null, rejected: [] };

  const amount = params.get("amount");
  if (amount !== null) {
    out.amount = amount.length <= 16 ? parseAmount(amount) : null;
    if (out.amount === null) out.rejected.push("amount");
  }

  const label = params.get("label");
  if (label !== null) {
    out.label = label.length <= 64 ? cleanLabel(label) : null;
    if (out.label === null) out.rejected.push("label");
  }

  const ref = params.get("ref");
  if (ref !== null) {
    const ok = /^\d{1,20}$/.test(ref) && BigInt(ref) <= MAX_REF;
    out.reference = ok ? BigInt(ref) : null;
    if (!ok) out.rejected.push("ref");
  }
  return out;
}
