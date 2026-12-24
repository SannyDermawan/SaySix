import {
  SaySixError,
  createPasskey,
  deployPasskeyWallet,
  forgetBrowserWallet,
  fundPasskeyWallet,
  fundWithFriendbot,
  hasTestnetUsdcTrustline,
  keypairSigner,
  loadBrowserWallet,
  loadOrCreateBrowserWallet,
  makeBrowserWallet,
  passkeySigner,
  prepareTestnetUsdc,
  testnetAccountExists,
  topUpTestnetXlm,
  STROOPS,
  type PasskeyRecord,
  type Signer,
} from "@saysix/client";
import { getClient, getConfig, type Currency } from "./client.ts";

export type WalletSlot = "pay" | "till" | "hero-pay" | "hero-till";

export interface Wallet {
  signer: Signer;
  address: string;
  /**
   * "browser": a testnet key made in this browser. "extension": a wallet app.
   * "passkey": a wallet contract that only your device's passkey can approve.
   */
  kind: "browser" | "extension" | "passkey";
}

const key = (slot: WalletSlot) => `saysix.testnet.${slot}`;

/** How much test USDC a phone wallet keeps on hand, bought with test XLM. */
const PHONE_USDC = "20";

/**
 * A testnet wallet made and funded in this browser, stored in localStorage.
 * For USDC it also adds the USDC trustline and, for a phone, buys test USDC
 * with test XLM on the testnet DEX. Each step is skipped once done.
 */
export async function browserWallet(slot: WalletSlot, currency: Currency = "XLM"): Promise<Wallet> {
  const w = await loadOrCreateBrowserWallet(key(slot), window.localStorage);
  if (currency === "USDC") {
    const phone = slot === "pay" || slot === "hero-pay";
    await prepareTestnetUsdc(w.keypair, phone ? { buy: PHONE_USDC } : {});
  }
  return { signer: w.signer, address: w.address, kind: "browser" };
}

export function hasBrowserWallet(slot: WalletSlot): boolean {
  return window.localStorage.getItem(key(slot)) !== null;
}

export function resetBrowserWallet(slot: WalletSlot) {
  forgetBrowserWallet(key(slot), window.localStorage);
}

/** Forgets this page's demo wallet. A new one is made, fresh, next time. */
export function forgetDemoWallet(slot: "pay" | "till") {
  resetBrowserWallet(slot);
}

/**
 * Connects a wallet app through Stellar Wallets Kit. Loaded on demand so the
 * landing page never pays for it.
 */
export async function extensionWallet(): Promise<Wallet> {
  const { StellarWalletsKit, Networks } = await import("@stellar-wallets-kit/kit");
  const { defaultModules } = await import("@stellar-wallets-kit/kit/modules/utils");
  StellarWalletsKit.init({ modules: defaultModules(), network: Networks.TESTNET });
  let address: string;
  try {
    ({ address } = await StellarWalletsKit.authModal());
  } catch (e) {
    throw new SaySixError("SignatureDeclined", { cause: e });
  }
  return {
    address,
    kind: "extension",
    signer: {
      address,
      async signTransaction(txXdr, networkPassphrase) {
        const { signedTxXdr } = await StellarWalletsKit.signTransaction(txXdr, {
          networkPassphrase,
          address,
        });
        return signedTxXdr;
      },
    },
  };
}

const PASSKEY_KEY = "saysix.testnet.passkey";
/** The throwaway testnet account that pays network fees for the passkey wallet. */
const PASSKEY_FEES = "pay-fees";
/** What the passkey wallet is topped up to when it runs low, per currency. */
const PASSKEY_FUND: Record<Currency, number> = { USDC: 20, XLM: 50 };

function loadPasskey(): PasskeyRecord | null {
  try {
    const saved = window.localStorage.getItem(PASSKEY_KEY);
    return saved ? (JSON.parse(saved) as PasskeyRecord) : null;
  } catch {
    return null;
  }
}

export function hasPasskeyWallet(): boolean {
  return loadPasskey()?.contractId !== undefined;
}

/**
 * A wallet contract on testnet that only this device's passkey can approve
 * (fingerprint, face or screen lock). Nothing to install.
 *
 * The first time, the device makes a passkey and the contract is deployed with
 * its public key. A throwaway testnet account made in this browser pays the
 * network fees and tops the wallet up with test money; a real deployment would
 * use a fee relayer instead.
 */
export async function passkeyWallet(
  currency: Currency,
  onProgress?: (p: SetupProgress) => void,
): Promise<Wallet> {
  const say = onProgress ?? (() => undefined);
  let record = loadPasskey();
  if (!record?.contractId) {
    say({ step: "make", detail: "passkey", attempt: 1, tries: 1 });
    const made = record ?? (await createPasskey());
    window.localStorage.setItem(PASSKEY_KEY, JSON.stringify(made));
    const fees = await retrying("fund", "faucet", say, () =>
      loadOrCreateBrowserWallet(`saysix.testnet.${PASSKEY_FEES}`, window.localStorage),
    );
    say({ step: "make", detail: "passkey-deploy", attempt: 1, tries: 1 });
    const { contractId } = await deployPasskeyWallet(fees.keypair, made);
    record = { ...made, contractId };
    window.localStorage.setItem(PASSKEY_KEY, JSON.stringify(record));
  }
  const contractId = record.contractId!;
  const fees = await retrying("fund", "faucet", say, () =>
    loadOrCreateBrowserWallet(`saysix.testnet.${PASSKEY_FEES}`, window.localStorage),
  );
  const top = BigInt(PASSKEY_FUND[currency]) * STROOPS;
  const balance = await retrying("fund", "balance", say, () => getClient(currency).balance(contractId));
  if (balance < top / 2n) {
    if (currency === "USDC") {
      await retrying("fund", "usdc", say, () =>
        prepareTestnetUsdc(fees.keypair, { buy: String(PASSKEY_FUND.USDC) }),
      );
    }
    await retrying("fund", "passkey-fund", say, () =>
      fundPasskeyWallet(fees.keypair, contractId, top - balance, getConfig(currency)),
    );
  }
  return {
    signer: passkeySigner(contractId, record.credentialId, fees.keypair),
    address: contractId,
    kind: "passkey",
  };
}

/** Forgets the passkey wallet here. The passkey itself stays on the device. */
export function resetPasskeyWallet() {
  window.localStorage.removeItem(PASSKEY_KEY);
}

// ---------------------------------------------------------------------------
// Demo wallets for /pay and /till, made and funded in one tap, with progress.
// ---------------------------------------------------------------------------

/** The three lines of the setup loader. Each is ticked only once it is really done. */
export type SetupStep = "make" | "fund" | "ready";

/**
 * What a setup step is doing right now. `detail` names the work ("faucet",
 * "usdc", ...); `attempt` counts tries of that work, from 1 to `tries`.
 */
export interface SetupProgress {
  step: SetupStep;
  detail: SetupDetail;
  attempt: number;
  tries: number;
}

export type SetupDetail =
  | "key"
  | "passkey"
  | "passkey-deploy"
  | "passkey-fund"
  | "faucet"
  | "topup"
  | "usdc"
  | "trustline"
  | "network"
  | "balance";

/** Why a setup step gave up after its tries: which service didn't answer. */
export type SetupReason = "faucet" | "usdc" | "network" | "declined";

export class SetupError extends Error {
  constructor(
    readonly step: SetupStep,
    readonly reason: SetupReason,
    options?: { cause?: unknown },
  ) {
    super(`Wallet setup stopped at ${step}: ${reason}`, options);
    this.name = "SetupError";
  }
}

/** Tries per step, and the waits between them. Testnet services are often slow, rarely down. */
export const SETUP_TRIES = 3;
const BACKOFF_MS = [1500, 3000];

/** Runs `work` up to SETUP_TRIES times, telling `say` which attempt is running. */
async function retrying<T>(
  step: SetupStep,
  detail: SetupDetail,
  say: (p: SetupProgress) => void,
  work: () => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    say({ step, detail, attempt, tries: SETUP_TRIES });
    try {
      return await work();
    } catch (e) {
      if (isDeclined(e)) throw new SetupError(step, "declined", { cause: e });
      if (attempt >= SETUP_TRIES) {
        const reason: SetupReason =
          detail === "usdc" ? "usdc" : detail === "faucet" || detail === "topup" ? "faucet" : "network";
        throw new SetupError(step, reason, { cause: e });
      }
      // Say which try comes next while waiting for it, so the loader never looks stuck.
      say({ step, detail, attempt: attempt + 1, tries: SETUP_TRIES });
      await new Promise((r) => setTimeout(r, BACKOFF_MS[attempt - 1] ?? 3000));
    }
  }
}

function isDeclined(e: unknown): boolean {
  if (e instanceof SaySixError && e.kind === "SignatureDeclined") return true;
  return e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "AbortError");
}

/** Below this a phone demo wallet is topped up by itself, before the next code. */
const LOW: Record<Currency, bigint> = { USDC: 5n * STROOPS, XLM: 20n * STROOPS };

/** True when a phone wallet holding `balance` should be topped up first. */
export function isLow(balance: bigint, currency: Currency): boolean {
  return balance < LOW[currency];
}

/** The demo wallet kept in this browser for a page, if one was made before. */
export function rememberedDemoWallet(slot: "pay" | "till"): Wallet | null {
  const w = loadBrowserWallet(key(slot), window.localStorage);
  return w ? { signer: w.signer, address: w.address, kind: "browser" } : null;
}

/**
 * Makes (or reuses) this browser's demo wallet for /pay or /till and gets it
 * ready, telling `say` each step as it starts:
 *
 * 1. make: a fresh testnet key, kept in this browser.
 * 2. fund: test XLM from Friendbot, then for a phone paying in USDC, test USDC
 *    bought on the testnet exchange; for a till, the USDC trustline only.
 *    A phone wallet that is low is topped up the same way.
 * 3. ready: the balance read back from the network.
 *
 * Each step that calls a testnet service is tried SETUP_TRIES times. On failure
 * it throws SetupError; calling it again carries on with the same wallet.
 */
export async function setupDemoWallet(
  slot: "pay" | "till",
  currency: Currency,
  say: (p: SetupProgress) => void,
): Promise<{ wallet: Wallet; balance: bigint }> {
  say({ step: "make", detail: "key", attempt: 1, tries: 1 });
  const saved = loadBrowserWallet(key(slot), window.localStorage);
  const stored = saved ?? makeBrowserWallet(key(slot), window.localStorage);
  const wallet: Wallet = { signer: keypairSigner(stored.keypair), address: stored.address, kind: "browser" };

  const exists = saved
    ? await retrying("fund", "network", say, () => testnetAccountExists(wallet.address))
    : false;
  if (!exists) await retrying("fund", "faucet", say, () => fundWithFriendbot(wallet.address));
  if (slot === "till") {
    await retrying("fund", "trustline", say, () => prepareTestnetUsdc(stored.keypair));
  } else if (currency === "USDC") {
    await retrying("fund", "usdc", say, () =>
      prepareTestnetUsdc(stored.keypair, { buy: PHONE_USDC, below: String(LOW.USDC / STROOPS) }),
    );
  } else if (exists) {
    const xlm = await retrying("fund", "network", say, () => getClient("XLM").balance(wallet.address));
    if (isLow(xlm, "XLM")) await retrying("fund", "topup", say, () => topUpTestnetXlm(wallet.address));
  }

  const balance = await retrying("ready", "balance", say, () => getClient(currency).balance(wallet.address));
  return { wallet, balance };
}

/**
 * Quick check for a remembered wallet: its balance in `currency`, or null when
 * it can't be read (no account yet, no trustline, or the network didn't answer).
 */
export async function readBalance(address: string, currency: Currency): Promise<bigint | null> {
  try {
    return await getClient(currency).balance(address);
  } catch {
    return null;
  }
}

/** True when a till wallet can take USDC. Errors count as no. */
export async function tillReady(address: string): Promise<boolean> {
  return hasTestnetUsdcTrustline(address).catch(() => false);
}

/** Test XLM for any testnet account, such as a wallet app's, with the same loader and tries. */
export async function topUpWallet(
  wallet: Wallet,
  currency: Currency,
  say: (p: SetupProgress) => void,
): Promise<bigint> {
  await retrying("fund", "faucet", say, () => topUpTestnetXlm(wallet.address));
  return retrying("ready", "balance", say, () => getClient(currency).balance(wallet.address));
}

/** Which wallet a page last used, so a return visit can carry on with it. */
export type WalletKind = Wallet["kind"];
const choiceKey = (slot: "pay" | "till") => `saysix.testnet.${slot}.choice`;

export function rememberedChoice(slot: "pay" | "till"): WalletKind | null {
  const v = window.localStorage.getItem(choiceKey(slot));
  return v === "browser" || v === "passkey" || v === "extension" ? v : null;
}

export function rememberChoice(slot: "pay" | "till", kind: WalletKind | null) {
  if (kind) window.localStorage.setItem(choiceKey(slot), kind);
  else window.localStorage.removeItem(choiceKey(slot));
}
