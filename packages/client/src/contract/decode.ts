import { Address, type xdr } from "@stellar/stellar-sdk";
import { bytesToHex } from "../match.ts";
import type { Charge, Session, SessionState } from "./types.ts";

const STATES: Record<number, SessionState> = {
  1: "Open",
  2: "Charged",
  3: "Paid",
  4: "Cancelled",
  5: "Expired",
};

export function parseSession(raw: unknown): Session {
  const v = raw as {
    code: number;
    payer: string;
    state: number;
    opened_at: bigint;
    expires_at: bigint;
    charge: [string] | [string, Record<string, unknown>];
    now: bigint;
  };
  const state = STATES[Number(v.state)];
  if (!state) throw new Error(`Unknown session state ${String(v.state)}`);
  let charge: Charge | null = null;
  if (v.charge[0] === "Some" && v.charge[1]) {
    const c = v.charge[1];
    charge = {
      id: bytesToHex(c.id as Uint8Array),
      merchant: c.merchant as string,
      amount: BigInt(c.amount as bigint),
      label: c.label as string,
      reference: BigInt(c.reference as bigint),
      chargedAt: Number(c.charged_at),
      approveBy: Number(c.approve_by),
    };
  }
  return {
    code: Number(v.code),
    payer: v.payer,
    state,
    openedAt: Number(v.opened_at),
    expiresAt: Number(v.expires_at),
    charge,
    now: Number(v.now),
  };
}

/** Finds the contract error code a failed transaction's diagnostic events carry. */
export function errorFromDiagnostics(events: xdr.DiagnosticEvent[]): number | null {
  for (const diagnostic of events) {
    const body = diagnostic.event.body;
    if (body.type !== "v0") continue;
    for (const val of [...body.v0.topics, body.v0.data]) {
      if (val.type !== "scvError") continue;
      if (val.error.type === "sceContract") return val.error.contractCode;
    }
  }
  return null;
}

/** The address an authorization entry asks to sign, or null for source-account credentials. */
export function credentialAddress(entry: xdr.SorobanAuthorizationEntry): string | null {
  const c = entry.credentials as unknown as {
    address?: { address: xdr.ScAddress };
    addressV2?: { address: xdr.ScAddress };
  };
  const creds = c.address ?? c.addressV2;
  return creds ? Address.fromScAddress(creds.address).toString() : null;
}
