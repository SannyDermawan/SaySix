import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";
import { TESTNET, type NetworkConfig } from "./config.ts";
import { SaySixError, toSaySixError } from "./errors.ts";
import { bytesToHex, hexToBytes } from "./match.ts";
import { isCode } from "./codes.ts";
import { cleanLabel } from "./label.ts";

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

const STATES: Record<number, SessionState> = {
  1: "Open",
  2: "Charged",
  3: "Paid",
  4: "Cancelled",
  5: "Expired",
};

/** An all-zero account: fine as the source of a read-only simulation. */
const READ_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

/** Every call to the SaySix contract goes through this class. */
export class SaySixClient {
  readonly config: NetworkConfig;
  readonly server: rpc.Server;
  private readonly contract: Contract;

  constructor(config: NetworkConfig = TESTNET) {
    if (!config.contractId) throw new SaySixError("NotDeployed");
    this.config = config;
    this.server = new rpc.Server(config.rpcUrl);
    this.contract = new Contract(config.contractId);
  }

  /**
   * Payer: claim a code for 60 seconds, or 300 seconds with `remote` (Bayarin,
   * when someone far away pays). Returns when it expires (unix seconds).
   */
  openCode(
    payer: Signer,
    code: number,
    options?: TxOptions & { remote?: boolean },
  ): Promise<TxResult<number>> {
    assertCode(code);
    const method = options?.remote ? "open_remote" : "open";
    return this.send(payer, method, [addr(payer.address), u32(code)], options).then((r) => ({
      ...r,
      value: Number(r.value as bigint),
    }));
  }

  /** Merchant: charge an open code. Returns the charge_id the payer must approve. */
  charge(
    merchant: Signer,
    input: { code: number; amount: bigint; label: string; reference?: bigint },
    options?: TxOptions,
  ): Promise<TxResult<string>> {
    assertCode(input.code);
    const label = cleanLabel(input.label);
    if (label === null) throw new SaySixError("InvalidLabel");
    if (input.amount <= 0n) throw new SaySixError("InvalidAmount");
    const args = [
      addr(merchant.address),
      u32(input.code),
      nativeToScVal(input.amount, { type: "i128" }),
      nativeToScVal(label, { type: "string" }),
      nativeToScVal(input.reference ?? 0n, { type: "u64" }),
    ];
    return this.send(merchant, "charge", args, options).then((r) => ({
      ...r,
      value: bytesToHex(r.value as Uint8Array),
    }));
  }

  /** Payer: approve the exact charge they saw. Moves the tokens. */
  approve(payer: Signer, code: number, chargeId: string, options?: TxOptions) {
    assertCode(code);
    return this.send(payer, "approve", [addr(payer.address), u32(code), bytes32(chargeId)], options);
  }

  /** Payer: throw away the waiting charge. The code stays open. */
  reject(payer: Signer, code: number, options?: TxOptions) {
    assertCode(code);
    return this.send(payer, "reject", [addr(payer.address), u32(code)], options);
  }

  /** Payer: close the code for good. */
  cancel(payer: Signer, code: number, options?: TxOptions) {
    assertCode(code);
    return this.send(payer, "cancel", [addr(payer.address), u32(code)], options);
  }

  /** Reads a code's session. Null when nobody has opened it (or it was cleaned up). */
  async readSession(code: number): Promise<Session | null> {
    assertCode(code);
    const value = await this.simulate(READ_SOURCE, "session", [u32(code)]);
    return value === undefined ? null : parseSession(value);
  }

  /**
   * Asks the live contract what would happen, without sending anything.
   * Resolves when the call would succeed, rejects with the contract's error.
   * Used by "Try to cheat".
   */
  async dryRun(
    source: string,
    method: "open" | "charge" | "approve" | "reject" | "cancel",
    args: xdr.ScVal[],
  ): Promise<void> {
    await this.simulate(source, method, args);
  }

  /**
   * Polls a code until `stop` returns true or the signal aborts. Calls
   * `onChange` whenever the session changes. Pauses while the page is hidden.
   */
  watchSession(
    code: number,
    onChange: (session: Session | null) => void,
    options: { intervalMs?: number; signal?: AbortSignal; onError?: (e: SaySixError) => void } = {},
  ): () => void {
    const interval = options.intervalMs ?? 1000;
    let stopped = false;
    let last = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
    options.signal?.addEventListener("abort", stop);
    const tick = async () => {
      if (stopped) return;
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      if (!hidden) {
        try {
          const session = await this.readSession(code);
          const key = JSON.stringify(session, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v));
          if (!stopped && key !== last) {
            last = key;
            onChange(session);
          }
        } catch (e) {
          options.onError?.(toSaySixError(e));
        }
      }
      if (!stopped) timer = setTimeout(tick, interval);
    };
    void tick();
    return stop;
  }

  /**
   * Finds the transaction that paid `chargeId` on `code`, from the contract's
   * Paid event. Lets the till link the same receipt the phone shows.
   * Returns null if not found yet (RPC keeps events for a limited window).
   */
  async findPaidTx(code: number, chargeId: string, startLedger: number): Promise<string | null> {
    const topic = (value: unknown, type: "symbol" | "u32") => nativeToScVal(value, { type }).toXDR("base64");
    let res: rpc.Api.GetEventsResponse;
    try {
      res = await this.server.getEvents({
        startLedger,
        filters: [
          {
            type: "contract",
            contractIds: [this.config.contractId],
            topics: [[topic("saysix", "symbol"), topic("paid", "symbol"), topic(code, "u32")]],
          },
        ],
        limit: 20,
      });
    } catch (e) {
      throw toSaySixError(e);
    }
    for (const event of res.events) {
      const data = scValToNative(event.value) as { charge_id?: Uint8Array };
      if (data.charge_id && bytesToHex(data.charge_id) === chargeId) return event.txHash;
    }
    return null;
  }

  /** Latest ledger sequence, to bound event searches. */
  async latestLedger(): Promise<number> {
    try {
      return (await this.server.getLatestLedger()).sequence;
    } catch (e) {
      throw toSaySixError(e);
    }
  }

  /** Native XLM balance in stroops, read through the token contract. */
  async balance(address: string): Promise<bigint> {
    const token = new Contract(this.config.tokenId);
    const tx = this.build(new Account(READ_SOURCE, "0"), token.call("balance", addr(address)));
    const sim = await this.server.simulateTransaction(tx).catch((e: unknown) => {
      throw toSaySixError(e);
    });
    if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
    return scValToNative(sim.result!.retval) as bigint;
  }

  private build(source: Account, op: xdr.Operation) {
    return new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: this.config.networkPassphrase,
    })
      .addOperation(op)
      .setTimeout(60)
      .build();
  }

  private async simulate(source: string, method: string, args: xdr.ScVal[]): Promise<unknown> {
    const tx = this.build(new Account(source, "0"), this.contract.call(method, ...args));
    let sim: rpc.Api.SimulateTransactionResponse;
    try {
      sim = await this.server.simulateTransaction(tx);
    } catch (e) {
      throw toSaySixError(e);
    }
    if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
    const retval = sim.result?.retval;
    return retval ? scValToNative(retval) : undefined;
  }

  private async send(
    signer: Signer,
    method: string,
    args: xdr.ScVal[],
    options: TxOptions = {},
  ): Promise<TxResult<unknown>> {
    const { onStatus } = options;
    onStatus?.("preparing");
    let prepared;
    try {
      const source = signer.source ?? signer.address;
      let tx = this.build(await this.server.getAccount(source), this.contract.call(method, ...args));
      let sim = await this.server.simulateTransaction(tx);
      if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
      if (signer.signAuthEntry) {
        // A contract account signs its own authorization entries; the source
        // account then signs the envelope. Simulating again with the signed
        // entries makes the host run the wallet's __check_auth, so the fee
        // covers it.
        onStatus?.("waiting-signature");
        const validUntil = sim.latestLedger + 60;
        const auth: xdr.SorobanAuthorizationEntry[] = [];
        for (const entry of sim.result?.auth ?? []) {
          const mine = credentialAddress(entry) === signer.address;
          auth.push(
            mine ? await signer.signAuthEntry(entry, validUntil, this.config.networkPassphrase) : entry,
          );
        }
        const func = (tx.operations[0] as Operation.InvokeHostFunction).func;
        tx = this.build(await this.server.getAccount(source), Operation.invokeHostFunction({ func, auth }));
        sim = await this.server.simulateTransaction(tx);
        if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
      }
      prepared = rpc.assembleTransaction(tx, sim).build();
    } catch (e) {
      throw toSaySixError(e);
    }

    onStatus?.("waiting-signature");
    let signedXdr: string;
    try {
      signedXdr = await signer.signTransaction(prepared.toXDR(), this.config.networkPassphrase);
    } catch (e) {
      throw new SaySixError("SignatureDeclined", { cause: e });
    }

    const signed = TransactionBuilder.fromXDR(signedXdr, this.config.networkPassphrase);
    let hash: string;
    try {
      const sent = await this.server.sendTransaction(signed);
      hash = sent.hash;
      if (sent.status === "ERROR") {
        throw new SaySixError("TxFailed", { txHash: hash, cause: sent.errorResult });
      }
    } catch (e) {
      throw toSaySixError(e);
    }
    onStatus?.("sent", hash);

    const deadline = Date.now() + 45_000;
    while (Date.now() < deadline) {
      let got: rpc.Api.GetTransactionResponse;
      try {
        got = await this.server.getTransaction(hash);
      } catch {
        await sleep(1000);
        continue;
      }
      if (got.status === rpc.Api.GetTransactionStatus.SUCCESS) {
        onStatus?.("confirmed", hash);
        return {
          value: got.returnValue ? scValToNative(got.returnValue) : undefined,
          hash,
          ledger: got.ledger,
          fee: BigInt(got.resultXdr.feeCharged),
        };
      }
      if (got.status === rpc.Api.GetTransactionStatus.FAILED) {
        const code = errorFromDiagnostics(got.diagnosticEventsXdr ?? []);
        throw code === null
          ? new SaySixError("TxFailed", { txHash: hash })
          : Object.assign(toSaySixError(`Error(Contract, #${code})`), { txHash: hash });
      }
      await sleep(1000);
    }
    throw new SaySixError("TxTimeout", { txHash: hash });
  }
}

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
function credentialAddress(entry: xdr.SorobanAuthorizationEntry): string | null {
  const c = entry.credentials as unknown as {
    address?: { address: xdr.ScAddress };
    addressV2?: { address: xdr.ScAddress };
  };
  const creds = c.address ?? c.addressV2;
  return creds ? Address.fromScAddress(creds.address).toString() : null;
}

function assertCode(code: number) {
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
