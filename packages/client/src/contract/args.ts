import { Address, nativeToScVal, type xdr } from "@stellar/stellar-sdk";
import { SaySixError } from "../errors.ts";
import { hexToBytes } from "../match.ts";
import { isCode } from "../codes.ts";

export function assertCode(code: number) {
  if (!isCode(code)) throw new SaySixError("CodeOutOfRange");
}

export function addr(address: string): xdr.ScVal {
  return new Address(address).toScVal();
}

export function u32(n: number): xdr.ScVal {
  return nativeToScVal(n, { type: "u32" });
}

export function bytes32(hex: string): xdr.ScVal {
  const bytes = hexToBytes(hex);
  if (bytes.length !== 32) throw new SaySixError("ChargeMismatch");
  return nativeToScVal(bytes);
}
