import { Keypair } from "@stellar/stellar-sdk";
import { TESTNET, type NetworkConfig } from "./config.ts";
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
      return { signer: keypairSigner(keypair), address: keypair.publicKey() };
    } catch {
      storage.removeItem(key);
    }
  }
  const keypair = await createTestnetAccount(config);
  storage.setItem(key, keypair.secret());
  return { signer: keypairSigner(keypair), address: keypair.publicKey() };
}

export function forgetBrowserWallet(key: string, storage: Storage) {
  storage.removeItem(key);
}
