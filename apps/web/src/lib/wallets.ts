import {
  SaySixError,
  createPasskey,
  deployPasskeyWallet,
  forgetBrowserWallet,
  fundPasskeyWallet,
  loadOrCreateBrowserWallet,
  passkeySigner,
  prepareTestnetUsdc,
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
export async function passkeyWallet(currency: Currency): Promise<Wallet> {
  const fees = await loadOrCreateBrowserWallet(`saysix.testnet.${PASSKEY_FEES}`, window.localStorage);
  let record = loadPasskey();
  if (!record?.contractId) {
    const made = record ?? (await createPasskey());
    window.localStorage.setItem(PASSKEY_KEY, JSON.stringify(made));
    const { contractId } = await deployPasskeyWallet(fees.keypair, made);
    record = { ...made, contractId };
    window.localStorage.setItem(PASSKEY_KEY, JSON.stringify(record));
  }
  const contractId = record.contractId!;
  const top = BigInt(PASSKEY_FUND[currency]) * STROOPS;
  const balance = await getClient(currency).balance(contractId);
  if (balance < top / 2n) {
    if (currency === "USDC") await prepareTestnetUsdc(fees.keypair, { buy: String(PASSKEY_FUND.USDC) });
    await fundPasskeyWallet(fees.keypair, contractId, top - balance, getConfig(currency));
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
