import {
  Asset,
  BASE_FEE,
  Keypair,
  Operation,
  TransactionBuilder,
  rpc,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";
import { TESTNET, TESTNET_USDC_ASSET, type NetworkConfig } from "./config.ts";
import { SaySixError } from "./errors.ts";
import { keypairSigner, type Signer } from "./contract.ts";

/**
 * A throwaway testnet account, funded by Friendbot with test XLM.
 * Test XLM has no value. Never use this for real money.
 */
export async function createTestnetAccount(config: NetworkConfig = TESTNET): Promise<Keypair> {
  const keypair = Keypair.random();
  await fundWithFriendbot(keypair.publicKey(), config);
  return keypair;
}

export async function fundWithFriendbot(address: string, config: NetworkConfig = TESTNET) {
  const url = `${config.friendbotUrl}/?addr=${encodeURIComponent(address)}`;
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    // Friendbot answers 400 "createAccountAlreadyExist" for funded accounts.
    if (res.status === 400 && /already/i.test(body)) return;
    throw new SaySixError("Network", { cause: new Error(`Friendbot ${res.status}: ${body}`) });
  }
}

export interface StoredWallet {
  signer: Signer;
  address: string;
  /** The testnet key itself, for one-off setup such as a USDC trustline. */
  keypair: Keypair;
}

/**
 * Keeps a testnet keypair in localStorage under `key`, creating and funding it
 * on first use. Only for testnet demo wallets made in this browser.
 */
export async function loadOrCreateBrowserWallet(
  key: string,
  storage: Storage,
  config: NetworkConfig = TESTNET,
): Promise<StoredWallet> {
  const saved = storage.getItem(key);
  if (saved) {
    try {
      const keypair = Keypair.fromSecret(saved);
      return { signer: keypairSigner(keypair), address: keypair.publicKey(), keypair };
    } catch {
      storage.removeItem(key);
    }
  }
  const keypair = await createTestnetAccount(config);
  storage.setItem(key, keypair.secret());
  return { signer: keypairSigner(keypair), address: keypair.publicKey(), keypair };
}

export function forgetBrowserWallet(key: string, storage: Storage) {
  storage.removeItem(key);
}

/** The testnet wallet kept under `key`, or null when there is none. Never makes one. */
export function loadBrowserWallet(key: string, storage: Storage): StoredWallet | null {
  const saved = storage.getItem(key);
  if (!saved) return null;
  try {
    const keypair = Keypair.fromSecret(saved);
    return { signer: keypairSigner(keypair), address: keypair.publicKey(), keypair };
  } catch {
    storage.removeItem(key);
    return null;
  }
}

/**
 * A new testnet key kept in `storage` under `key`, not yet funded: the account
 * appears on chain once Friendbot (or anyone) sends it XLM. Testnet only.
 */
export function makeBrowserWallet(key: string, storage: Storage): StoredWallet {
  const keypair = Keypair.random();
  storage.setItem(key, keypair.secret());
  return { signer: keypairSigner(keypair), address: keypair.publicKey(), keypair };
}

/** True once the account exists on testnet (someone has funded it). */
export async function testnetAccountExists(
  address: string,
  config: NetworkConfig = TESTNET,
): Promise<boolean> {
  const server = new rpc.Server(config.rpcUrl);
  const key = xdr.LedgerKey.account(
    new xdr.LedgerKeyAccount({ accountId: Keypair.fromPublicKey(address).xdrAccountId() }),
  );
  try {
    const { entries } = await server.getLedgerEntries(key);
    return entries.length > 0;
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
}

/**
 * Adds test XLM to a testnet account. A new account is funded by Friendbot
 * directly. Friendbot funds each account once, so an account that already
 * exists gets a fresh Friendbot account merged into it instead, which moves
 * that account's test XLM over. Nothing to sign for `address`. Testnet only.
 */
export async function topUpTestnetXlm(address: string, config: NetworkConfig = TESTNET): Promise<void> {
  if (!(await testnetAccountExists(address, config))) {
    await fundWithFriendbot(address, config);
    return;
  }
  const helper = Keypair.random();
  await fundWithFriendbot(helper.publicKey(), config);
  const server = new rpc.Server(config.rpcUrl);
  let account;
  try {
    account = await server.getAccount(helper.publicKey());
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: config.networkPassphrase })
    .addOperation(Operation.accountMerge({ destination: address }))
    .setTimeout(60)
    .build();
  tx.sign(helper);
  await submitAndWait(server, tx, "Top-up");
}

/** Sends a signed transaction and waits up to 40 seconds for it to be confirmed. */
async function submitAndWait(server: rpc.Server, tx: Transaction, what: string): Promise<void> {
  try {
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") throw new Error(`${what} failed: ${sent.hash}`);
    for (let i = 0; i < 40; i++) {
      const got = await server.getTransaction(sent.hash);
      if (got.status === rpc.Api.GetTransactionStatus.SUCCESS) return;
      if (got.status === rpc.Api.GetTransactionStatus.FAILED) throw new Error(`${what} failed: ${sent.hash}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw new Error(`${what} timed out: ${sent.hash}`);
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
}

/**
 * Gets a testnet account ready to hold Circle's testnet USDC: adds the
 * trustline if it is missing and, when `buy` is set, buys that much USDC with
 * test XLM on the testnet DEX (one path payment to itself, at most 30 XLM per
 * USDC). Does nothing that is already done. With `below`, it buys only when
 * the balance is under that amount, so a top-up doesn't happen on every visit.
 * Testnet only.
 */
export async function prepareTestnetUsdc(
  keypair: Keypair,
  options: { buy?: string; below?: string } = {},
  config: NetworkConfig = TESTNET,
): Promise<void> {
  const server = new rpc.Server(config.rpcUrl);
  const usdc = TESTNET_USDC_ASSET;
  let hasTrustline = false;
  let balance = 0;
  try {
    const { entries } = await server.getLedgerEntries(trustlineKey(keypair.publicKey(), usdc));
    if (entries[0]) {
      hasTrustline = true;
      const data = entries[0].val;
      if (data instanceof xdr.LedgerEntryDataTrustline) balance = Number(data.trustLine.balance) / 1e7;
    }
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
  const want = options.buy ? Number(options.buy) : 0;
  const floor = options.below !== undefined ? Number(options.below) : want;
  const buy = want > 0 && balance < floor;
  if (hasTrustline && !buy) return;

  let account;
  try {
    account = await server.getAccount(keypair.publicKey());
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  });
  if (!hasTrustline) builder.addOperation(Operation.changeTrust({ asset: usdc }));
  if (buy) {
    builder.addOperation(
      Operation.pathPaymentStrictReceive({
        sendAsset: Asset.native(),
        sendMax: String(Math.ceil(want * 30)),
        destination: keypair.publicKey(),
        destAsset: usdc,
        destAmount: want.toFixed(7),
        path: [],
      }),
    );
  }
  const tx = builder.setTimeout(60).build();
  tx.sign(keypair);
  await submitAndWait(server, tx, "USDC setup");
}

/** True when the account has a trustline for Circle's testnet USDC. */
export async function hasTestnetUsdcTrustline(
  address: string,
  config: NetworkConfig = TESTNET,
): Promise<boolean> {
  const server = new rpc.Server(config.rpcUrl);
  try {
    const { entries } = await server.getLedgerEntries(trustlineKey(address, TESTNET_USDC_ASSET));
    return entries.length > 0;
  } catch (e) {
    throw new SaySixError("Network", { cause: e });
  }
}

function trustlineKey(accountId: string, asset: Asset) {
  return xdr.LedgerKey.trustline(
    new xdr.LedgerKeyTrustLine({
      accountId: Keypair.fromPublicKey(accountId).xdrAccountId(),
      asset: asset.toTrustLineXDRObject(),
    }),
  );
}
