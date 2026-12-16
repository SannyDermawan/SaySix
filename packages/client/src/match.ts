/** The eight shapes a match mark can take. */
export const SHAPES = ["circle", "square", "triangle", "diamond", "hexagon", "star", "plus", "ring"] as const;

export type Shape = (typeof SHAPES)[number];

export interface MatchMark {
  shape: Shape;
  /** Two digits, "00" to "99". */
  number: string;
}

/**
 * A short mark both screens show for one charge, derived only from its
 * charge_id. If the phone and the till show the same mark, they are looking at
 * the same charge. It is a visual aid: the contract still checks the full ID.
 */
export function matchMark(chargeId: Uint8Array | string): MatchMark {
  const bytes = typeof chargeId === "string" ? hexToBytes(chargeId) : chargeId;
  if (bytes.length !== 32) throw new Error("charge_id must be 32 bytes");
  const shape = SHAPES[bytes[0]! % SHAPES.length]!;
  const value = ((bytes[1]! << 24) | (bytes[2]! << 16) | (bytes[3]! << 8) | bytes[4]!) >>> 0;
  return { shape, number: (value % 100).toString().padStart(2, "0") };
}

export function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})*$/i.test(hex)) throw new Error("Not hex");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
