/** Contract error codes, matching `Error` in contracts/saysix/src/lib.rs. */
export const CONTRACT_ERRORS = {
  1: "CodeOutOfRange",
  2: "CodeInUse",
  3: "SessionNotFound",
  4: "CodeExpired",
  5: "NotPayer",
  6: "SelfCharge",
  7: "InvalidAmount",
  8: "InvalidLabel",
  9: "AlreadyCharged",
  10: "NotCharged",
  11: "ApprovalExpired",
  12: "ChargeMismatch",
  13: "AlreadyPaid",
  14: "SessionClosed",
  15: "InsufficientBalance",
  16: "CodeUsed",
} as const;

export type ContractErrorName = (typeof CONTRACT_ERRORS)[keyof typeof CONTRACT_ERRORS];

export type ErrorKind =
  | ContractErrorName
  | "Network"
  | "NotDeployed"
  | "WrongCurrency"
  | "NoTrustline"
  | "AccountMissing"
  | "SignatureDeclined"
  | "PasskeyUnsupported"
  | "PasskeyFailed"
  | "TxFailed"
  | "TxTimeout"
  | "Unknown";

/** Plain-language message for every error a person can run into. */
export const MESSAGES: Record<ErrorKind, string> = {
  CodeOutOfRange: "That is not a six-digit code.",
  CodeInUse: "That code is already in use. Open a new one.",
  SessionNotFound: "No one has opened that code.",
  CodeExpired: "That code has expired. Ask for a new one.",
  NotPayer: "Only the phone that opened this code can do that.",
  SelfCharge: "You cannot charge your own code.",
  InvalidAmount: "The amount must be more than zero.",
  InvalidLabel: "The shop name must be 1 to 32 characters.",
  AlreadyCharged: "This code already has a charge waiting.",
  NotCharged: "There is no charge on this code yet.",
  ApprovalExpired: "The charge waited more than 60 seconds, so it was voided.",
  ChargeMismatch: "This is not the charge you saw. Nothing was paid.",
  AlreadyPaid: "This charge is already paid. It cannot be paid twice.",
  SessionClosed: "This code is closed. Ask for a new code.",
  InsufficientBalance: "Not enough in this wallet to pay.",
  CodeUsed: "This code already had a charge. A code takes one charge only. Ask for a new code.",
  Network: "Could not reach the Stellar testnet. Try again in a moment.",
  NotDeployed: "The contract is not deployed yet.",
  WrongCurrency: "That code was opened for the other currency. Switch the till, or ask for a new code.",
  NoTrustline: "This wallet cannot hold testnet USDC yet. Add a USDC trustline first.",
  AccountMissing: "This wallet does not exist on testnet yet.",
  SignatureDeclined: "The signature was declined. Nothing was sent.",
  PasskeyUnsupported: "This browser cannot make a passkey. Use the test wallet or a wallet app instead.",
  PasskeyFailed: "The passkey answer could not be read. Nothing was sent.",
  TxFailed: "The network rejected the transaction. Nothing moved.",
  TxTimeout: "The network did not confirm in time. Check the link before trying again.",
  Unknown: "Something went wrong. Nothing was paid.",
};

export class SaySixError extends Error {
  readonly kind: ErrorKind;
  /** Contract error number, when the contract raised it. */
  readonly code: number | undefined;
  /** Transaction hash, when a transaction was sent. */
  readonly txHash: string | undefined;

  constructor(kind: ErrorKind, options: { cause?: unknown; code?: number; txHash?: string } = {}) {
    super(MESSAGES[kind], { cause: options.cause });
    this.name = "SaySixError";
    this.kind = kind;
    this.code = options.code;
    this.txHash = options.txHash;
  }
}

/** Finds "Error(Contract, #12)" in a simulation or host error string. */
export function contractErrorCode(text: string): number | null {
  const match = /Error\(Contract, #(\d+)\)/.exec(text);
  return match ? Number(match[1]) : null;
}

/** Turns anything thrown while talking to the network into a SaySixError. */
export function toSaySixError(error: unknown): SaySixError {
  if (error instanceof SaySixError) return error;
  const text = describe(error);
  const code = contractErrorCode(text);
  if (code !== null) {
    const name = (CONTRACT_ERRORS as Record<number, ContractErrorName | undefined>)[code];
    return new SaySixError(name ?? "Unknown", { cause: error, code });
  }
  if (/declin|reject|denied|cancel/i.test(text) && /sign|user|wallet/i.test(text)) {
    return new SaySixError("SignatureDeclined", { cause: error });
  }
  if (/fetch failed|network|ECONN|ETIMEDOUT|ENOTFOUND|Failed to fetch|503|502|504|429/i.test(text)) {
    return new SaySixError("Network", { cause: error });
  }
  if (/Account not found|account.*does not exist/i.test(text)) {
    return new SaySixError("AccountMissing", { cause: error });
  }
  return new SaySixError("Unknown", { cause: error });
}

function describe(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message} ${describe(error.cause ?? "")}`;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}
