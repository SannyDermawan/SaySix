import { Keypair, TransactionBuilder, type xdr } from "@stellar/stellar-sdk";

/** Anything that can sign a transaction for one address: a Keypair or a wallet. */
export interface Signer {
  address: string;
  signTransaction(txXdr: string, networkPassphrase: string): Promise<string>;
  /**
   * For a contract account (such as a passkey wallet): the G account that is
   * the transaction's source and pays its fee. `signTransaction` signs for it.
   */
  source?: string;
  /** For a contract account: signs the Soroban authorization entry for `address`. */
  signAuthEntry?(
    entry: xdr.SorobanAuthorizationEntry,
    validUntilLedger: number,
    networkPassphrase: string,
  ): Promise<xdr.SorobanAuthorizationEntry>;
}

export function keypairSigner(keypair: Keypair): Signer {
  return {
    address: keypair.publicKey(),
    async signTransaction(txXdr, networkPassphrase) {
      const tx = TransactionBuilder.fromXDR(txXdr, networkPassphrase);
      tx.sign(keypair);
      return tx.toXDR();
    },
  };
}

/** Where a transaction is. The UI shows each step; "confirmed" is the only success. */
export type TxStatus = "preparing" | "waiting-signature" | "sent" | "confirmed";

export interface TxOptions {
  onStatus?: (status: TxStatus, txHash?: string) => void;
}

export interface TxResult<T> {
  value: T;
  hash: string;
  ledger: number;
  /** Network fee charged for the transaction, in stroops. */
  fee: bigint;
}

export type SessionState = "Open" | "Charged" | "Paid" | "Cancelled" | "Expired";

export interface Charge {
  /** 64-char hex charge_id. */
  id: string;
  merchant: string;
  /** Stroops. */
  amount: bigint;
  label: string;
  reference: bigint;
  chargedAt: number;
  approveBy: number;
}

export interface Session {
  code: number;
  payer: string;
  state: SessionState;
  openedAt: number;
  expiresAt: number;
  charge: Charge | null;
  /** Ledger time (unix seconds) the state was read at. */
  now: number;
}
