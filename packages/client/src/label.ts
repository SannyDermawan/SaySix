import { RULES } from "./config.ts";

const encoder = new TextEncoder();

/**
 * Cleans a merchant label. Returns null when it is empty, longer than 32
 * bytes, contains angle brackets, or contains control or bidirectional
 * override characters that could make the label read differently from what it
 * says. Labels are always rendered as text; this is a second line of defence.
 */
export function cleanLabel(input: string): string | null {
  const text = input.normalize("NFC").replace(/\s+/g, " ").trim();
  if (text.length === 0) return null;
  // C0/C1 controls, zero-width characters and bidi overrides.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/.test(text)) {
    return null;
  }
  if (/[<>]/.test(text)) return null;
  if (encoder.encode(text).length > RULES.maxLabelBytes) return null;
  return text;
}
