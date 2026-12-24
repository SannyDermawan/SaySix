import { describe, expect, it } from "vitest";
import { RULES, matchMark } from "@saysix/client";
import { PREVIEW_LENGTH, previewFrame } from "./previewScript.ts";

describe("hero preview loop", () => {
  const frames = Array.from({ length: PREVIEW_LENGTH / 100 }, (_, i) => previewFrame(i * 100));

  it("starts at the beginning and plays the whole flow", () => {
    expect(frames[0]!.pay.step).toBe("start");
    const steps = new Set(frames.map((f) => f.pay.step));
    for (const step of ["opening", "open", "charged", "approving", "paid"]) expect(steps).toContain(step);
  });

  it("lights the six digits one at a time and never goes past six", () => {
    const lit = frames.map((f) => f.payLit);
    expect(Math.max(...lit)).toBe(6);
    for (let i = 1; i < lit.length; i++) {
      if (lit[i]! > lit[i - 1]!) expect(lit[i]! - lit[i - 1]!).toBeLessThanOrEqual(1);
    }
  });

  it("never shows Paid on the phone before the till has charged", () => {
    const firstPaid = frames.findIndex((f) => f.pay.step === "paid");
    const firstCharged = frames.findIndex((f) => f.pay.step === "charged");
    expect(firstCharged).toBeGreaterThan(-1);
    expect(firstPaid).toBeGreaterThan(firstCharged);
  });

  it("picks the till's check number before it approves", () => {
    const approving = frames.filter((f) => f.pay.step === "approving");
    expect(approving.length).toBeGreaterThan(0);
    for (const f of approving) {
      if (f.pay.step === "approving") expect(f.payPick).toBe(matchMark(f.pay.charge.id).number);
    }
    const firstCharged = frames.find((f) => f.pay.step === "charged");
    expect(firstCharged?.payPick).toBeUndefined();
  });

  it("counts the code down from the contract's rule", () => {
    const open = frames.find((f) => f.pay.step === "open");
    expect(open?.seconds).toBeLessThanOrEqual(RULES.codeSeconds);
    if (open?.pay.step === "open") expect(open.pay.expiresAt - open.pay.now).toBe(RULES.codeSeconds);
  });

  it("shows the same match mark on both devices", () => {
    const f = frames.find((x) => x.pay.step === "charged" && x.till.step === "waiting");
    expect(f).toBeDefined();
    if (f?.pay.step === "charged" && f.till.step === "waiting") {
      expect(matchMark(f.pay.charge.id)).toEqual(f.till.charge.mark);
    }
  });
});
