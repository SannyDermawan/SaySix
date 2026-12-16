import { SaySixError, forgetBrowserWallet, loadOrCreateBrowserWallet, type Signer } from "@saysix/client";

export type WalletSlot = "pay" | "till" | "hero-pay" | "hero-till";

export interface Wallet {
  signer: Signer;
  address: string;
  /** "browser": a testnet key made in this browser. "extension": a wallet app. */
  kind: "browser" | "extension";
}

const key = (slot: WalletSlot) => `saysix.testnet.${slot}`;

/** A testnet wallet made and funded in this browser, stored in localStorage. */
export async function browserWallet(slot: WalletSlot): Promise<Wallet> {
  const w = await loadOrCreateBrowserWallet(key(slot), window.localStorage);
  return { ...w, kind: "browser" };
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
