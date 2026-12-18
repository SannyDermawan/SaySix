import { createHash, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { scValToNative } from "@stellar/stellar-sdk";
import {
  base64url,
  bytesToHex,
  derToCompact,
  fromBase64url,
  passkeySignatureScVal,
  publicKeyFromSpki,
  walletSalt,
} from "../src/index.ts";

const N = BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551");
const big = (b: Uint8Array) => BigInt("0x" + (bytesToHex(b) || "0"));

describe("passkey helpers", () => {
  it("base64url round-trips without padding", () => {
    for (const len of [0, 1, 2, 3, 31, 32, 33]) {
      const bytes = new Uint8Array(len).map((_, i) => (i * 37 + 11) & 0xff);
      const text = base64url(bytes);
      expect(text).toBe(Buffer.from(bytes).toString("base64url"));
      expect(Array.from(fromBase64url(text))).toEqual(Array.from(bytes));
    }
  });

  it("turns a DER signature into a low-S r||s that still verifies", () => {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const message = Buffer.from("SaySix passkey test");
    for (let i = 0; i < 20; i++) {
      const der = sign("sha256", message, privateKey);
      const compact = derToCompact(new Uint8Array(der));
      expect(compact.length).toBe(64);
      expect(big(compact.slice(32)) <= N / 2n).toBe(true);
      expect(verify("sha256", message, { key: publicKey, dsaEncoding: "ieee-p1363" }, compact)).toBe(true);
    }
  });

  it("reads the 65-byte public key out of an SPKI key", () => {
    const { publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const spki = new Uint8Array(publicKey.export({ format: "der", type: "spki" }));
    const raw = publicKeyFromSpki(spki);
    expect(raw.length).toBe(65);
    expect(raw[0]).toBe(4);
    const jwk = createPublicKey({ key: Buffer.from(spki), format: "der", type: "spki" }).export({
      format: "jwk",
    });
    expect(bytesToHex(raw.slice(1, 33))).toBe(Buffer.from(jwk.x!, "base64url").toString("hex"));
    expect(() => publicKeyFromSpki(spki.slice(1))).toThrow();
  });

  it("builds the signature map with keys in the contract's sorted order", () => {
    const sv = passkeySignatureScVal({
      authenticatorData: new Uint8Array(37),
      clientDataJson: new TextEncoder().encode("{}"),
      signature: new Uint8Array(64),
    });
    const keys = Object.keys(scValToNative(sv) as Record<string, unknown>);
    expect(keys).toEqual(["authenticator_data", "client_data_json", "signature"]);
  });

  it("derives the same wallet salt from the same passkey id", () => {
    const id = base64url(new Uint8Array([1, 2, 3, 4]));
    const expected = createHash("sha256")
      .update(Buffer.from([1, 2, 3, 4]))
      .digest("hex");
    expect(bytesToHex(walletSalt(id))).toBe(expected);
  });
});
