import type { Page, Route } from "@playwright/test";
import {
  Address,
  Asset,
  Keypair,
  Networks,
  SorobanDataBuilder,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";

/**
 * A small stand-in for Stellar testnet, for browser tests that must not depend on
 * the real network: Friendbot, and the few Soroban RPC calls that wallet setup
 * makes (account and trustline reads, token balances, and simple classic
 * transactions: trustline, path payment, merge). Every other call fails, as if
 * the network were down. Amounts are kept in stroops, per account.
 */
export interface FakeTestnet {
  /** Friendbot fails this many more times (HTTP 503) before it answers again. */
  failFriendbot(times: number): void;
  /** Friendbot always fails until this is called with false. */
  breakFriendbot(broken: boolean): void;
  /** How many times Friendbot was asked. */
  friendbotCalls(): number;
  /** Sets an account's balances (in whole units), creating it if needed. */
  setAccount(address: string, xlm: number, usdc?: number | null): void;
  balances(address: string): { xlm: bigint; usdc: bigint | null } | undefined;
}

const STROOPS = 10_000_000n;
const USDC = new Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const XLM_SAC = Asset.native().contractId(Networks.TESTNET);
const USDC_SAC = USDC.contractId(Networks.TESTNET);

interface Account {
  xlm: bigint;
  usdc: bigint | null;
  seq: bigint;
}

export async function fakeTestnet(
  page: Page,
  options: { friendbotDelayMs?: number } = {},
): Promise<FakeTestnet> {
  const accounts = new Map<string, Account>();
  const sent = new Map<string, string>();
  let friendbotFailures = 0;
  let friendbotBroken = false;
  let friendbotCalls = 0;
  let ledger = 1000;

  await page.route(/friendbot\.stellar\.org/, async (route) => {
    friendbotCalls++;
    if (options.friendbotDelayMs) await new Promise((r) => setTimeout(r, options.friendbotDelayMs));
    const addr = new URL(route.request().url()).searchParams.get("addr") ?? "";
    const cors = { "access-control-allow-origin": "*" };
    if (friendbotBroken || friendbotFailures > 0) {
      friendbotFailures = Math.max(0, friendbotFailures - 1);
      await route.fulfill({ status: 503, headers: cors, body: "friendbot is down" });
      return;
    }
    if (accounts.has(addr)) {
      await route.fulfill({ status: 400, headers: cors, body: '{"detail":"createAccountAlreadyExist"}' });
      return;
    }
    accounts.set(addr, { xlm: 10_000n * STROOPS, usdc: null, seq: BigInt(ledger) << 32n });
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: '{"successful":true}',
    });
  });

  await page.route(/soroban-testnet\.stellar\.org/, async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders() });
      return;
    }
    const req = route.request().postDataJSON() as {
      id: number;
      method: string;
      params: Record<string, unknown>;
    };
    ledger++;
    try {
      const result = answer(req.method, req.params ?? {});
      await reply(route, { jsonrpc: "2.0", id: req.id, result });
    } catch (e) {
      if (process.env.FAKE_TESTNET_DEBUG) console.log("fake testnet:", req.method, e);
      await reply(route, { jsonrpc: "2.0", id: req.id, error: { code: -32600, message: String(e) } });
    }
  });

  function answer(method: string, params: Record<string, unknown>): unknown {
    switch (method) {
      case "getLatestLedger":
        return { id: "fake", protocolVersion: 23, sequence: ledger };
      case "getNetwork":
        return { passphrase: Networks.TESTNET, protocolVersion: 23 };
      case "getLedgerEntries":
        return {
          latestLedger: ledger,
          entries: (params.keys as string[]).flatMap((k) => {
            const entry = ledgerEntry(k);
            return entry ? [{ key: k, xdr: entry, lastModifiedLedgerSeq: ledger - 1 }] : [];
          }),
        };
      case "simulateTransaction":
        return simulate(params.transaction as string);
      case "sendTransaction": {
        const tx = TransactionBuilder.fromXDR(params.transaction as string, Networks.TESTNET) as Transaction;
        const hash = Buffer.from(tx.hash()).toString("hex");
        apply(tx);
        sent.set(hash, params.transaction as string);
        return { status: "PENDING", hash, latestLedger: ledger, latestLedgerCloseTime: String(now()) };
      }
      case "getTransaction": {
        const hash = params.hash as string;
        const envelope = sent.get(hash);
        if (!envelope) return { status: "NOT_FOUND", latestLedger: ledger, oldestLedger: 1 };
        return {
          status: "SUCCESS",
          txHash: hash,
          latestLedger: ledger,
          latestLedgerCloseTime: String(now()),
          oldestLedger: 1,
          oldestLedgerCloseTime: String(now() - 1000),
          ledger: ledger - 1,
          createdAt: String(now()),
          applicationOrder: 1,
          feeBump: false,
          envelopeXdr: envelope,
          resultXdr: xdr.TransactionResult.fromXdrObject({
            feeCharged: 100n,
            result: { code: 0, results: [] },
            ext: { v: 0 },
          }).toXdr("base64"),
          resultMetaXdr: xdr.TransactionMeta.fromXdrObject({ v: 0, operations: [] }).toXdr("base64"),
        };
      }
      default:
        throw new Error(`fake testnet: ${method} is not supported`);
    }
  }

  function ledgerEntry(keyXdr: string): string | null {
    const key = xdr.LedgerKey.fromXdr(keyXdr, "base64").toXdrObject() as {
      type: number;
      account?: { accountId: { ed25519: Uint8Array } };
      trustLine?: { accountId: { ed25519: Uint8Array } };
    };
    if (key.type === 0 && key.account) {
      const address = StrKey.encodeEd25519PublicKey(Buffer.from(key.account.accountId.ed25519));
      const a = accounts.get(address);
      if (!a) return null;
      return xdr.LedgerEntryData.fromXdrObject({
        type: 0,
        account: {
          accountId: { type: 0, ed25519: key.account.accountId.ed25519 },
          balance: a.xlm,
          seqNum: a.seq,
          numSubEntries: a.usdc === null ? 0 : 1,
          inflationDest: null,
          flags: 0,
          homeDomain: "",
          thresholds: new Uint8Array([1, 0, 0, 0]),
          signers: [],
          ext: { v: 0 },
        },
      } as never).toXdr("base64");
    }
    if (key.type === 1 && key.trustLine) {
      const address = StrKey.encodeEd25519PublicKey(Buffer.from(key.trustLine.accountId.ed25519));
      const a = accounts.get(address);
      if (!a || a.usdc === null) return null;
      return xdr.LedgerEntryData.fromXdrObject({
        type: 1,
        trustLine: {
          accountId: { type: 0, ed25519: key.trustLine.accountId.ed25519 },
          asset: USDC.toTrustLineXDRObject().toXdrObject(),
          balance: a.usdc,
          limit: 9_223_372_036_854_775_807n,
          flags: 1,
          ext: { v: 0 },
        },
      } as never).toXdr("base64");
    }
    return null;
  }

  function simulate(txXdr: string): unknown {
    const tx = TransactionBuilder.fromXDR(txXdr, Networks.TESTNET) as Transaction;
    const op = tx.operations[0];
    const base = { latestLedger: ledger, events: [] };
    if (op?.type !== "invokeHostFunction") return { ...base, error: "fake testnet: not a contract call" };
    const invoke = (
      op.func as unknown as {
        invokeContract?: { contractAddress: xdr.ScAddress; functionName: string; args: xdr.ScVal[] };
      }
    ).invokeContract;
    if (!invoke) return { ...base, error: "fake testnet: not a contract call" };
    const contract = Address.fromScAddress(invoke.contractAddress).toString();
    const fn = String(invoke.functionName);
    if (fn !== "balance" || (contract !== XLM_SAC && contract !== USDC_SAC)) {
      return { ...base, error: `fake testnet: ${fn} on ${contract} is not supported` };
    }
    const who = String(scValToNative(invoke.args[0]!));
    const a = accounts.get(who);
    let amount: bigint;
    if (contract === XLM_SAC) {
      if (!a) return { ...base, error: "HostError: Error(Storage, MissingValue) account missing" };
      amount = a.xlm;
    } else {
      if (!a || a.usdc === null)
        return { ...base, error: "HostError: Error(Contract, #13) trustline missing" };
      amount = a.usdc;
    }
    return {
      ...base,
      minResourceFee: "100",
      transactionData: new SorobanDataBuilder().build().toXdr("base64"),
      results: [{ auth: [], xdr: nativeToScVal(amount, { type: "i128" }).toXdr("base64") }],
    };
  }

  function apply(tx: Transaction) {
    const source = accounts.get(tx.source);
    if (!source) throw new Error("fake testnet: source account missing");
    source.seq += 1n;
    for (const op of tx.operations) {
      if (op.type === "changeTrust") source.usdc ??= 0n;
      else if (op.type === "pathPaymentStrictReceive") {
        const amount = BigInt(Math.round(Number(op.destAmount) * 1e7));
        source.xlm -= amount * 10n;
        source.usdc = (source.usdc ?? 0n) + amount;
      } else if (op.type === "accountMerge") {
        const to = accounts.get(op.destination);
        if (!to) throw new Error("fake testnet: merge destination missing");
        to.xlm += source.xlm;
        accounts.delete(tx.source);
      } else throw new Error(`fake testnet: ${op.type} is not supported`);
    }
  }

  return {
    failFriendbot: (times) => (friendbotFailures = times),
    breakFriendbot: (broken) => (friendbotBroken = broken),
    friendbotCalls: () => friendbotCalls,
    setAccount: (address, xlm, usdc = null) =>
      accounts.set(address, {
        xlm: BigInt(Math.round(xlm * 1e7)),
        usdc: usdc === null ? null : BigInt(Math.round(usdc * 1e7)),
        seq: 1n << 32n,
      }),
    balances: (address) => {
      const a = accounts.get(address);
      return a ? { xlm: a.xlm, usdc: a.usdc } : undefined;
    },
  };
}

/** A fresh testnet key, for seeding a remembered wallet in localStorage. */
export function newKey(): { secret: string; address: string } {
  const k = Keypair.random();
  return { secret: k.secret(), address: k.publicKey() };
}

function now() {
  return Math.floor(Date.now() / 1000);
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "*",
  };
}

async function reply(route: Route, body: unknown) {
  await route.fulfill({
    status: 200,
    headers: corsHeaders(),
    contentType: "application/json",
    body: JSON.stringify(body, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v)),
  });
}

/** Makes the page start with a remembered demo wallet for /pay or /till, as on a return visit. */
export async function rememberWallet(page: Page, slot: "pay" | "till", secret: string) {
  await page.addInitScript(
    ([s, k]) => {
      window.localStorage.setItem(`saysix.testnet.${s}`, k);
      window.localStorage.setItem(`saysix.testnet.${s}.choice`, "browser");
    },
    [slot, secret] as const,
  );
}
