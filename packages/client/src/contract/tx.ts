import {
  Account,
  BASE_FEE,
  Contract,
  Operation,
  TransactionBuilder,
  rpc,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";
import type { NetworkConfig } from "../config.ts";
import { SaySixError, toSaySixError } from "../errors.ts";
import { credentialAddress, errorFromDiagnostics } from "./decode.ts";
import type { Signer, TxOptions, TxResult } from "./types.ts";

/** An all-zero account: fine as the source of a read-only simulation. */
export const READ_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

/** What a contract call needs: the network, its RPC server and the SaySix contract. */
export interface TxContext {
  config: NetworkConfig;
  server: rpc.Server;
  contract: Contract;
}

export function buildTx(config: NetworkConfig, source: Account, op: xdr.Operation) {
  return new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(op)
    .setTimeout(60)
    .build();
}

export async function simulateCall(
  ctx: TxContext,
  source: string,
  method: string,
  args: xdr.ScVal[],
): Promise<unknown> {
  const tx = buildTx(ctx.config, new Account(source, "0"), ctx.contract.call(method, ...args));
  let sim: rpc.Api.SimulateTransactionResponse;
  try {
    sim = await ctx.server.simulateTransaction(tx);
  } catch (e) {
    throw toSaySixError(e);
  }
  if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
  const retval = sim.result?.retval;
  return retval ? scValToNative(retval) : undefined;
}

export async function sendCall(
  ctx: TxContext,
  signer: Signer,
  method: string,
  args: xdr.ScVal[],
  options: TxOptions = {},
): Promise<TxResult<unknown>> {
  const { config, server, contract } = ctx;
  const { onStatus } = options;
  onStatus?.("preparing");
  let prepared;
  try {
    const source = signer.source ?? signer.address;
    let tx = buildTx(config, await server.getAccount(source), contract.call(method, ...args));
    let sim = await server.simulateTransaction(tx);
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
        auth.push(mine ? await signer.signAuthEntry(entry, validUntil, config.networkPassphrase) : entry);
      }
      const func = (tx.operations[0] as Operation.InvokeHostFunction).func;
      tx = buildTx(config, await server.getAccount(source), Operation.invokeHostFunction({ func, auth }));
      sim = await server.simulateTransaction(tx);
      if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
    }
    prepared = rpc.assembleTransaction(tx, sim).build();
  } catch (e) {
    throw toSaySixError(e);
  }

  onStatus?.("waiting-signature");
  let signedXdr: string;
  try {
    signedXdr = await signer.signTransaction(prepared.toXDR(), config.networkPassphrase);
  } catch (e) {
    throw new SaySixError("SignatureDeclined", { cause: e });
  }

  const signed = TransactionBuilder.fromXDR(signedXdr, config.networkPassphrase);
  let hash: string;
  try {
    const sent = await server.sendTransaction(signed);
    hash = sent.hash;
    if (sent.status === "ERROR") {
      throw new SaySixError("TxFailed", { txHash: hash, cause: sent.errorResult });
    }
  } catch (e) {
    throw toSaySixError(e);
  }
  onStatus?.("sent", hash);
  return waitForTx(server, hash, onStatus);
}

/** Polls a sent transaction for up to 45 seconds until it succeeds or fails. */
async function waitForTx(
  server: rpc.Server,
  hash: string,
  onStatus: TxOptions["onStatus"],
): Promise<TxResult<unknown>> {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    let got: rpc.Api.GetTransactionResponse;
    try {
      got = await server.getTransaction(hash);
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
