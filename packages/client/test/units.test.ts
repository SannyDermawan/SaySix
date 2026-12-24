import { describe, expect, it, test } from "vitest";
import {
  CONTRACT_ERRORS,
  MESSAGES,
  SHAPES,
  cleanLabel,
  formatAmount,
  formatCode,
  checkChoices,
  matchMark,
  parseAmount,
  parseCode,
  parseTillParams,
  randomCode,
  toSaySixError,
  txUrl,
} from "../src/index.ts";

describe("randomCode", () => {
  it("stays in range and rejects values that would bias the result", () => {
    // 4_294_000_000 is the first value at or above the rejection limit.
    const values = [4_294_967_295, 4_294_000_000, 1_000_042];
    let i = 0;
    const fake = (buf: Uint32Array) => {
      buf[0] = values[i++]!;
      return buf;
    };
    expect(randomCode(fake)).toBe(42);
    expect(i).toBe(3);
  });

  it("is roughly uniform over the first digit", () => {
    const counts = new Array<number>(10).fill(0);
    const n = 50_000;
    for (let k = 0; k < n; k++) counts[Math.floor(randomCode() / 100_000)]!++;
    for (const c of counts) expect(Math.abs(c - n / 10)).toBeLessThan(n / 10 / 5);
  });
});

describe("codes", () => {
  it("formats and parses six digits", () => {
    expect(formatCode(42)).toBe("000042");
    expect(parseCode("004 211")).toBe(4211);
    expect(parseCode("12345")).toBeNull();
    expect(parseCode("1234567")).toBeNull();
    expect(parseCode("12a456")).toBeNull();
    expect(() => formatCode(1_000_000)).toThrow();
    expect(() => formatCode(-1)).toThrow();
  });
});

describe("matchMark", () => {
  const id = "ab".repeat(32);
  it("is deterministic", () => {
    expect(matchMark(id)).toEqual(matchMark(id));
  });
  it("uses one of eight shapes and two digits", () => {
    const m = matchMark(id);
    expect(SHAPES).toContain(m.shape);
    expect(m.number).toMatch(/^\d{2}$/);
  });
  it("changes when the charge changes", () => {
    const a = matchMark("00".repeat(32));
    const b = matchMark("01" + "00".repeat(31));
    expect(a).not.toEqual(b);
  });
  it("rejects ids that are not 32 bytes", () => {
    expect(() => matchMark("ab")).toThrow();
    expect(() => matchMark("zz".repeat(32))).toThrow();
  });
});

describe("amounts", () => {
  it("parses decimal XLM to stroops", () => {
    expect(parseAmount("5")).toBe(50_000_000n);
    expect(parseAmount("0.25")).toBe(2_500_000n);
    expect(parseAmount("0.0000001")).toBe(1n);
  });
  it("rejects bad amounts", () => {
    for (const bad of ["0", "-1", "1e3", "", "1.00000001", "abc", "1,5", "1001", " 5 5"]) {
      expect(parseAmount(bad), bad).toBeNull();
    }
  });
  it("formats stroops", () => {
    expect(formatAmount(50_000_000n)).toBe("5");
    expect(formatAmount(2_500_000n)).toBe("0.25");
    expect(formatAmount(-1n)).toBe("-0.0000001");
  });
});

describe("labels", () => {
  it("keeps normal names", () => {
    expect(cleanLabel("  Kopi   SaySix ")).toBe("Kopi SaySix");
    expect(cleanLabel("Café Ñ")).toBe("Café Ñ");
  });
  it("rejects empty, long, control and bidi tricks", () => {
    expect(cleanLabel("   ")).toBeNull();
    expect(cleanLabel("x".repeat(33))).toBeNull();
    expect(cleanLabel("é".repeat(17))).toBeNull(); // 34 bytes
    expect(cleanLabel("Shop‮eerf")).toBeNull();
    expect(cleanLabel("a\u0000b")).toBeNull();
    expect(cleanLabel("a​b")).toBeNull();
  });
});

describe("till URL params", () => {
  it("accepts the documented example", () => {
    const p = parseTillParams("?amount=5&label=Kopi+SaySix&ref=42");
    expect(p).toEqual({ amount: 50_000_000n, label: "Kopi SaySix", reference: 42n, rejected: [] });
  });
  it("drops dangerous or malformed values", () => {
    const p = parseTillParams("?amount=javascript:alert(1)&label=%3Cscript%3Ealert(1)%3C%2Fscript%3E&ref=-1");
    expect(p.amount).toBeNull();
    expect(p.label).toBeNull();
    expect(p.reference).toBeNull();
    expect(p.rejected).toEqual(["amount", "label", "ref"]);
  });
  it("rejects refs above u64", () => {
    expect(parseTillParams("?ref=18446744073709551616").reference).toBeNull();
    expect(parseTillParams("?ref=18446744073709551615").reference).toBe(2n ** 64n - 1n);
  });
  it("ignores absent params", () => {
    expect(parseTillParams("")).toEqual({ amount: null, label: null, reference: null, rejected: [] });
  });
});

describe("errors", () => {
  it("translates every contract error", () => {
    for (const [code, name] of Object.entries(CONTRACT_ERRORS)) {
      const e = toSaySixError(`HostError: Error(Contract, #${code})`);
      expect(e.kind).toBe(name);
      expect(e.code).toBe(Number(code));
      expect(e.message).toBe(MESSAGES[name]);
    }
  });
  it("has a message for every kind", () => {
    for (const m of Object.values(MESSAGES)) expect(m.length).toBeGreaterThan(5);
  });
  it("covers the contract's error enum exactly", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../../../contracts/saysix/src/lib.rs", import.meta.url), "utf8");
    const enumBody = /pub enum Error \{([\s\S]*?)\n\}/.exec(src)![1]!;
    const pairs = [...enumBody.matchAll(/(\w+) = (\d+),/g)].map((m) => [Number(m[2]), m[1]]);
    expect(Object.fromEntries(pairs)).toEqual(CONTRACT_ERRORS);
  });
  it("recognises network failures and declined signatures", () => {
    expect(toSaySixError(new TypeError("fetch failed")).kind).toBe("Network");
    expect(toSaySixError(new Error("User declined to sign the transaction")).kind).toBe("SignatureDeclined");
    expect(toSaySixError(42).kind).toBe("Unknown");
  });
});

describe("txUrl", () => {
  it("only links real hashes", () => {
    expect(txUrl("a".repeat(64))).toBe("https://stellar.expert/explorer/testnet/tx/" + "a".repeat(64));
    expect(() => txUrl("javascript:alert(1)")).toThrow();
  });
});

test("checkChoices offers three different numbers, one of them the check number", () => {
  for (let i = 0; i < 200; i++) {
    const id = new Uint8Array(32).map((_, j) => (i * 31 + j * 17 + (i >> 2)) & 0xff);
    const choices = checkChoices(id);
    expect(choices).toHaveLength(3);
    expect(new Set(choices).size).toBe(3);
    expect(choices).toContain(matchMark(id).number);
    expect(checkChoices(id)).toEqual(choices);
  }
});
