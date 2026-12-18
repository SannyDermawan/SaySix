/**
 * Passkey wallets for SaySix buyers, on Stellar testnet.
 *
 * A passkey wallet is a small Soroban custom account (contracts/passkey-account)
 * that holds one P-256 public key made by the buyer's device. The buyer approves
 * each SaySix step with Face ID, a fingerprint or the device PIN; no wallet app
 * and no seed phrase.
 *
 * A contract account cannot be a transaction's source, so a second, throwaway
 * Friendbot account made in the same browser pays the network fees and sends
 * the transaction. On testnet that costs nothing. A real deployment would use a
 * fee relayer instead; that is not built here.
 */
import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  Operation,
  TransactionBuilder,
  authorizeEntry,
  hash,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import passkeyDeployment from "../../../deployments/testnet-passkey.json" with { type: "json" };
import { TESTNET, type NetworkConfig } from "./config.ts";
import { keypairSigner, type Signer } from "./contract.ts";
import { SaySixError, toSaySixError } from "./errors.ts";
import { bytesToHex, hexToBytes } from "./match.ts";

/** The uploaded passkey wallet code every buyer's wallet is deployed from. */
export const PASSKEY_WASM_HASH: string = passkeyDeployment.wasmHash;

/** The parts of a WebAuthn assertion the wallet contract checks. */
export interface PasskeyAssertion {
  authenticatorData: Uint8Array;
  clientDataJson: Uint8Array;
  /** 64-byte r || s, with s in low form. */
  signature: Uint8Array;
}

/** What this browser remembers about a buyer's passkey wallet. */
export interface PasskeyRecord {
  /** WebAuthn credential id, base64url. */
  credentialId: string;
  /** Uncompressed P-256 public key, hex (65 bytes). */
  publicKey: string;
  /** The wallet contract's C address, once deployed. */
  contractId?: string;
}

export type PasskeySign = (credentialId: string, challenge: Uint8Array) => Promise<PasskeyAssertion>;

// ---------- encoding helpers (pure, unit tested) ----------

export function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;

function toBigInt(bytes: Uint8Array): bigint {
  return bytes.length === 0 ? 0n : BigInt("0x" + bytesToHex(bytes));
}

function to32(n: bigint): Uint8Array {
  return hexToBytes(n.toString(16).padStart(64, "0"));
}

/**
 * Turns the DER signature a browser returns into the 64-byte r || s the
 * Soroban host verifies, with s in low form (the host rejects high-S).
 */
export function derToCompact(der: Uint8Array): Uint8Array {
  const fail = () => new SaySixError("PasskeyFailed", { cause: new Error("Bad DER signature") });
  if (der[0] !== 0x30) throw fail();
  let i = 2;
  const read = () => {
    if (der[i] !== 0x02) throw fail();
    const len = der[i + 1]!;
    const value = der.slice(i + 2, i + 2 + len);
    i += 2 + len;
    return toBigInt(value);
  };
  const r = read();
  let s = read();
  if (r <= 0n || r >= P256_N || s <= 0n || s >= P256_N) throw fail();
  if (s > P256_N / 2n) s = P256_N - s;
  const out = new Uint8Array(64);
  out.set(to32(r), 0);
  out.set(to32(s), 32);
  return out;
}

/** The DER header of a P-256 SubjectPublicKeyInfo, before the 65-byte point. */
const SPKI_P256_PREFIX = "3059301306072a8648ce3d020106082a8648ce3d030107034200";

/** Takes the uncompressed point out of the SPKI a browser's getPublicKey() returns. */
export function publicKeyFromSpki(spki: Uint8Array): Uint8Array {
  const hex = bytesToHex(spki);
  if (spki.length !== 91 || !hex.startsWith(SPKI_P256_PREFIX) || spki[26] !== 0x04) {
    throw new SaySixError("PasskeyFailed", { cause: new Error("Not a P-256 public key") });
  }
  return spki.slice(26);
}

/** The wallet contract's `Signature` struct: a map with its fields in name order. */
export function passkeySignatureScVal(a: PasskeyAssertion): xdr.ScVal {
  const field = (name: string, bytes: Uint8Array) =>
    new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(name), val: xdr.ScVal.scvBytes(bytes) });
  return xdr.ScVal.scvMap([
    field("authenticator_data", a.authenticatorData),
    field("client_data_json", a.clientDataJson),
    field("signature", a.signature),
  ]);
}

/** The salt a wallet is deployed with, so the same passkey always maps to one address. */
export function walletSalt(credentialId: string): Uint8Array {
  return new Uint8Array(hash(Buffer.from(fromBase64url(credentialId))));
}

// ---------- browser: WebAuthn ----------

/**
 * Asks the device for a new passkey (ES256). Returns its id and public key.
 * The passkey is tied to this site's domain.
 */
export async function createPasskey(name = "SaySix testnet wallet"): Promise<PasskeyRecord> {
  if (typeof navigator === "undefined" || !navigator.credentials) {
    throw new SaySixError("PasskeyUnsupported");
  }
  let cred: PublicKeyCredential | null;
  try {
    cred = (await navigator.credentials.create({
      publicKey: {
        rp: { name: "SaySix" },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name, displayName: name },
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
        timeout: 120_000,
      },
    })) as PublicKeyCredential | null;
  } catch (e) {
    throw new SaySixError("SignatureDeclined", { cause: e });
  }
  if (!cred) throw new SaySixError("SignatureDeclined");
  const response = cred.response as AuthenticatorAttestationResponse;
  const spki = response.getPublicKey?.();
  if (!spki) throw new SaySixError("PasskeyUnsupported");
  return {
    credentialId: base64url(new Uint8Array(cred.rawId)),
    publicKey: bytesToHex(publicKeyFromSpki(new Uint8Array(spki))),
  };
}

/** Asks the device to sign `challenge` with the passkey. */
export const signWithPasskey: PasskeySign = async (credentialId, challenge) => {
  let cred: PublicKeyCredential | null;
  try {
    cred = (await navigator.credentials.get({
      publicKey: {
        challenge: new Uint8Array(challenge),
        allowCredentials: [{ type: "public-key", id: new Uint8Array(fromBase64url(credentialId)) }],
        userVerification: "preferred",
        timeout: 120_000,
      },
    })) as PublicKeyCredential | null;
  } catch (e) {
    throw new SaySixError("SignatureDeclined", { cause: e });
  }
  if (!cred) throw new SaySixError("SignatureDeclined");
  const r = cred.response as AuthenticatorAssertionResponse;
  return {
    authenticatorData: new Uint8Array(r.authenticatorData),
    clientDataJson: new Uint8Array(r.clientDataJSON),
    signature: derToCompact(new Uint8Array(r.signature)),
  };
};

// ---------- chain ----------

/**
 * A signer for a passkey wallet. SaySixClient sends its calls from `feePayer`
 * and asks the passkey to sign the Soroban authorization for the wallet.
 */
export function passkeySigner(
  contractId: string,
  credentialId: string,
  feePayer: Keypair,
  sign: PasskeySign = signWithPasskey,
): Signer {
  const payer = keypairSigner(feePayer);
  return {
    address: contractId,
    source: feePayer.publicKey(),
    signTransaction: payer.signTransaction,
    async signAuthEntry(entry, validUntilLedger, networkPassphrase) {
      return authorizeEntry(
        entry,
        async (_preimage, payload) => ({
          signatureScVal: passkeySignatureScVal(await sign(credentialId, payload)),
        }),
        validUntilLedger,
        networkPassphrase,
      );
    },
  };
}

/** Sends one Soroban operation from a plain testnet key and waits for it. */
async function submit(feePayer: Keypair, op: xdr.Operation, config: NetworkConfig) {
  const server = new rpc.Server(config.rpcUrl);
  try {
    const account = await server.getAccount(feePayer.publicKey());
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: config.networkPassphrase })
      .addOperation(op)
      .setTimeout(60)
      .build();
    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) throw toSaySixError(sim.error);
    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(feePayer);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === "ERROR") throw new SaySixError("TxFailed", { txHash: sent.hash });
    for (let i = 0; i < 45; i++) {
      const got = await server.getTransaction(sent.hash);
      if (got.status === rpc.Api.GetTransactionStatus.SUCCESS) return { hash: sent.hash, result: got };
      if (got.status === rpc.Api.GetTransactionStatus.FAILED) {
        throw new SaySixError("TxFailed", { txHash: sent.hash });
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw new SaySixError("TxTimeout", { txHash: sent.hash });
  } catch (e) {
    throw toSaySixError(e);
  }
}

/** Deploys the buyer's wallet contract with their passkey's public key. */
export async function deployPasskeyWallet(
  feePayer: Keypair,
  record: PasskeyRecord,
  config: NetworkConfig = TESTNET,
): Promise<{ contractId: string; hash: string }> {
  const op = Operation.createCustomContract({
    address: new Address(feePayer.publicKey()),
    wasmHash: Buffer.from(hexToBytes(PASSKEY_WASM_HASH)),
    salt: Buffer.from(walletSalt(record.credentialId)),
    constructorArgs: [nativeToScVal(Buffer.from(hexToBytes(record.publicKey)))],
  });
  const { hash: txHash, result } = await submit(feePayer, op, config);
  return { contractId: scValToNative(result.returnValue!) as string, hash: txHash };
}

/** Moves `amount` (in the token's smallest unit) from the fee payer to the wallet. */
export async function fundPasskeyWallet(
  feePayer: Keypair,
  contractId: string,
  amount: bigint,
  config: NetworkConfig = TESTNET,
): Promise<string> {
  const op = new Contract(config.tokenId).call(
    "transfer",
    new Address(feePayer.publicKey()).toScVal(),
    new Address(contractId).toScVal(),
    nativeToScVal(amount, { type: "i128" }),
  );
  return (await submit(feePayer, op, config)).hash;
}
