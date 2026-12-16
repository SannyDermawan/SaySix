import { RULES } from "./config.ts";

type RandomSource = (buf: Uint32Array) => Uint32Array;

const webRandom: RandomSource = (buf) => globalThis.crypto.getRandomValues(buf);

/**
 * A uniformly random six-digit code (000000 to 999999).
 *
 * Uses rejection sampling so no code is more likely than another: values at
 * or above the largest multiple of 1,000,000 below 2^32 are thrown away.
 */
export function randomCode(random: RandomSource = webRandom): number {
  const range = RULES.maxCode + 1;
  const limit = Math.floor(0x1_0000_0000 / range) * range;
  const buf = new Uint32Array(1);
  for (;;) {
    const value = random(buf)[0]!;
    if (value < limit) return value % range;
  }
}

/** "042195" for 42195. */
export function formatCode(code: number): string {
  if (!isCode(code)) throw new RangeError("Code must be 0 to 999999");
  return code.toString().padStart(6, "0");
}

/** Accepts exactly six digits, with optional spaces, e.g. "042 195". */
export function parseCode(input: string): number | null {
  const digits = input.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(digits)) return null;
  return Number(digits);
}

export function isCode(code: number): boolean {
  return Number.isInteger(code) && code >= 0 && code <= RULES.maxCode;
}
