import { useState } from "react";
import { nativeToScVal } from "@stellar/stellar-sdk";
import {
  MESSAGES,
  RULES,
  addr,
  bytes32,
  randomCode,
  toSaySixError,
  txUrl,
  u32,
  type ErrorKind,
} from "@saysix/client";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import { getClient, isDeployed } from "../lib/client.ts";
import { browserWallet } from "../lib/wallets.ts";

type Attempt = "swap" | "twice" | "late" | "again";

interface Result {
  state: "idle" | "running" | "done" | "failed";
  line?: string;
  setup: { label: string; hash: string }[];
  outcome?: { blocked: boolean; kind: ErrorKind | "Accepted"; message: string };
  countdown?: number;
}

const ATTEMPTS: { id: Attempt; title: string; body: string; expect: ErrorKind }[] = [
  {
    id: "swap",
    title: "Swap the charge",
    body: "The till charges your code, then you approve a charge with a different ID, as if someone swapped it after you looked.",
    expect: "ChargeMismatch",
  },
  {
    id: "twice",
    title: "Pay twice",
    body: "Pay a small charge for real, then try to approve the same charge again.",
    expect: "AlreadyPaid",
  },
  {
    id: "late",
    title: "Approve too late",
    body: "Let a charge sit for 60 seconds, then try to approve it.",
    expect: "ApprovalExpired",
  },
  {
    id: "again",
    title: "Charge the same code again",
    body: "The till charges your code, you reject it, then the till charges the same code again for ten times as much.",
    expect: "CodeUsed",
  },
];

const SMALL = 1_000_000n; // 0.1 test XLM

export function TryToCheat() {
  const [results, setResults] = useState<Record<Attempt, Result>>({
    swap: { state: "idle", setup: [] },
    twice: { state: "idle", setup: [] },
    late: { state: "idle", setup: [] },
    again: { state: "idle", setup: [] },
  });
  const busy = Object.values(results).some((r) => r.state === "running");

  const update = (id: Attempt, patch: Partial<Result>) =>
    setResults((r) => ({ ...r, [id]: { ...r[id], ...patch } }));

  async function run(id: Attempt) {
    update(id, { state: "running", setup: [], line: "Making test wallets…" });
    update(id, { outcome: undefined, countdown: undefined });
    const setup: Result["setup"] = [];
    try {
      const client = getClient();
      const [payer, till] = await Promise.all([browserWallet("hero-pay"), browserWallet("hero-till")]);
      const code = randomCode();
      update(id, { line: "Phone opens a code…" });
      const opened = await client.openCode(payer.signer, code);
      setup.push({ label: "open", hash: opened.hash });
      update(id, { setup: [...setup], line: "Till charges it…" });
      const charged = await client.charge(till.signer, {
        code,
        amount: SMALL,
        label: "Cheat test",
      });
      setup.push({ label: "charge", hash: charged.hash });
      update(id, { setup: [...setup] });
      let chargeId = charged.value;

      if (id === "swap") {
        chargeId = chargeId.slice(0, -1) + (chargeId.endsWith("0") ? "1" : "0");
      } else if (id === "twice") {
        update(id, { line: "Phone pays it for real…" });
        const paid = await client.approve(payer.signer, code, chargeId);
        setup.push({ label: "approve", hash: paid.hash });
        update(id, { setup: [...setup] });
      } else if (id === "again") {
        update(id, { line: "Phone rejects it…" });
        const rejected = await client.reject(payer.signer, code);
        setup.push({ label: "reject", hash: rejected.hash });
        update(id, { setup: [...setup] });
      } else {
        const session = await client.readSession(code);
        let left = Math.max(1, (session?.charge?.approveBy ?? 0) - (session?.now ?? 0)) + 6;
        while (left > 0) {
          update(id, { line: "Waiting for the 60 seconds to run out…", countdown: left });
          await new Promise((r) => setTimeout(r, 1000));
          left--;
        }
        update(id, { countdown: undefined });
      }

      update(id, { line: "Asking the contract…" });
      try {
        if (id === "again") {
          // The till tries a second, bigger charge on the code the payer turned down.
          await client.dryRun(till.address, "charge", [
            addr(till.address),
            u32(code),
            nativeToScVal(SMALL * 10n, { type: "i128" }),
            nativeToScVal("Cheat test", { type: "string" }),
            nativeToScVal(0n, { type: "u64" }),
          ]);
        } else {
          await client.dryRun(payer.address, "approve", [addr(payer.address), u32(code), bytes32(chargeId)]);
        }
        update(id, {
          state: "done",
          line: undefined,
          outcome: { blocked: false, kind: "Accepted", message: "The contract would have accepted this." },
        });
      } catch (e) {
        const err = toSaySixError(e);
        update(id, {
          state: "done",
          line: undefined,
          outcome: { blocked: err.code !== undefined, kind: err.kind, message: err.message },
        });
      }
    } catch (e) {
      update(id, { state: "failed", line: toSaySixError(e).message, setup });
    }
  }

  return (
    <section id="cheat" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="safety checks / live contract"
        title="Go on,"
        accent="try to cheat."
        lead="Each button sets up a real code and charge on testnet, then asks the live contract to accept a cheat. This page does not decide. The contract does."
      />
      <ul className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ATTEMPTS.map((a, i) => {
          const r = results[a.id];
          return (
            <Reveal key={a.id} delay={i * 0.06} className="flex">
              <li className="card flex w-full flex-col p-6">
                <div className="flex items-center justify-between">
                  <span className="micro-label">attempt 0{i + 1}</span>
                  <span className="font-mono text-[11px] text-faint">{a.expect}</span>
                </div>
                <h3 className="mt-5 text-[19px] font-medium tracking-[-0.02em]">{a.title}</h3>
                <p className="mt-2 text-[14.5px] leading-[23px] text-white/50 text-pretty">{a.body}</p>
                <div
                  className="mt-6 min-h-[92px] flex-1 rounded-[12px] border border-white/[0.06] bg-black/30 p-4"
                  aria-live="polite"
                >
                  {r.outcome ? (
                    <div>
                      <p
                        className={`flex items-center gap-2 text-[14px] font-medium ${r.outcome.blocked ? "text-paid" : "text-error"}`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${r.outcome.blocked ? "bg-paid" : "bg-error"}`}
                          aria-hidden="true"
                        />
                        {r.outcome.blocked ? "Refused by the contract" : "Not refused"}
                      </p>
                      <p className="mt-1.5 font-mono text-[11.5px] leading-[18px] text-white/45">
                        {r.outcome.kind}: {r.outcome.message}
                      </p>
                    </div>
                  ) : r.line ? (
                    <p
                      className={`font-mono text-[12px] leading-[19px] ${r.state === "failed" ? "text-error" : "text-white/60"}`}
                    >
                      {r.line}
                      {r.countdown !== undefined && (
                        <span className="ml-1 tabular text-white">{r.countdown}s</span>
                      )}
                    </p>
                  ) : (
                    <p className="font-mono text-[12px] leading-[19px] text-white/35">
                      expected: refused / {MESSAGES[a.expect]}
                    </p>
                  )}
                  {r.setup.length > 0 && (
                    <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-faint">
                      setup:
                      {r.setup.map((s) => (
                        <a
                          key={s.hash}
                          href={txUrl(s.hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-white/15 underline-offset-2 hover:text-white"
                        >
                          {s.label} ↗
                        </a>
                      ))}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!isDeployed || busy}
                  onClick={() => void run(a.id)}
                  className="btn-ghost mt-5 inline-flex h-9 items-center justify-center self-start rounded-full px-4 text-[13px] font-medium disabled:opacity-40"
                >
                  {r.state === "running"
                    ? "Running…"
                    : r.state === "idle"
                      ? "Run it on testnet"
                      : "Run again"}
                </button>
              </li>
            </Reveal>
          );
        })}
      </ul>
      <p className="mt-5 max-w-[760px] font-mono text-[11.5px] leading-[19px] text-faint">
        Codes last {RULES.codeSeconds} s and take one charge; charges last {RULES.approveSeconds} s. The setup
        is real; the cheat itself is simulated against the live contract and never submitted.
      </p>
    </section>
  );
}
