import { Account, Contract, nativeToScVal, rpc, scValToNative, type xdr } from "@stellar/stellar-sdk";
import { TESTNET, type NetworkConfig } from "../config.ts";
import { SaySixError, toSaySixError } from "../errors.ts";
import { bytesToHex } from "../match.ts";
import { cleanLabel } from "../label.ts";
import { addr, assertCode, bytes32, u32 } from "./args.ts";
import { parseSession } from "./decode.ts";
import { READ_SOURCE, buildTx, sendCall, simulateCall, type TxContext } from "./tx.ts";
import type { Session, Signer, TxOptions, TxResult } from "./types.ts";
import { pollSession, type WatchOptions } from "./watch.ts";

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
    options: WatchOptions = {},
  ): () => void {
    return pollSession(() => this.readSession(code), onChange, options);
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
    const tx = buildTx(this.config, new Account(READ_SOURCE, "0"), token.call("balance", addr(address)));
    const sim = await this.server.simulateTransaction(tx).catch((e: unknown) => {
      throw toSaySixError(e);
    });
    if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
    return scValToNative(sim.result!.retval) as bigint;
  }

  private get ctx(): TxContext {
    return { config: this.config, server: this.server, contract: this.contract };
  }

  private simulate(source: string, method: string, args: xdr.ScVal[]): Promise<unknown> {
    return simulateCall(this.ctx, source, method, args);
  }

  private send(signer: Signer, method: string, args: xdr.ScVal[], options?: TxOptions) {
    return sendCall(this.ctx, signer, method, args, options);
  }
}
