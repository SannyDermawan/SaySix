import { useState } from "react";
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
import { SectionHead } from "../components/SectionHead.tsx";
import { getClient, isDeployed } from "../lib/client.ts";
import { browserWallet } from "../lib/wallets.ts";

type Attempt = "swap" | "twice" | "late";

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
];

const SMALL = 1_000_000n; // 0.1 test XLM

export function TryToCheat() {
  const [results, setResults] = useState<Record<Attempt, Result>>({
    swap: { state: "idle", setup: [] },
    twice: { state: "idle", setup: [] },
    late: { state: "idle", setup: [] },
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
        await client.dryRun(payer.address, "approve", [addr(payer.address), u32(code), bytes32(chargeId)]);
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
    <section id="cheat" className="page py-20 lg:py-28">
      <SectionHead title="Try to cheat." lead="The live contract answers, not this page." />
      <ul className="mt-14 divide-y divide-line overflow-hidden rounded-[14px] border border-line">
        {ATTEMPTS.map((a, i) => {
          const r = results[a.id];
          return (
            <li
              key={a.id}
              className="grid gap-5 p-6 lg:grid-cols-[40px_minmax(0,1.1fr)_minmax(0,1fr)_132px] lg:gap-8"
            >
              <span className="font-mono text-micro text-faint lg:pt-1">0{i + 1}</span>
              <div>
                <h3 className="text-[17px] font-medium tracking-[-0.02em]">{a.title}</h3>
                <p className="mt-1.5 text-[15px] leading-6 text-muted text-pretty">{a.body}</p>
              </div>
              <div className="min-w-0" aria-live="polite">
                {r.outcome ? (
                  <div>
                    <p
                      className={`flex items-center gap-2 text-[15px] font-medium ${r.outcome.blocked ? "text-paid" : "text-error"}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${r.outcome.blocked ? "bg-paid" : "bg-error"}`}
                        aria-hidden="true"
                      />
                      {r.outcome.blocked ? "Refused by the contract" : "Not refused"}
                      <span className="font-mono text-micro font-normal text-muted">{r.outcome.kind}</span>
                    </p>
                    <p className="mt-1 text-small text-muted">{r.outcome.message}</p>
                  </div>
                ) : r.line ? (
                  <p className={`text-small ${r.state === "failed" ? "text-error" : "text-muted"}`}>
                    {r.line}
                    {r.countdown !== undefined && (
                      <span className="ml-1 font-mono tabular text-text">{r.countdown}s</span>
                    )}
                  </p>
                ) : (
                  <p className="text-small text-faint">
                    Should be refused with <span className="font-mono text-micro text-muted">{a.expect}</span>
                    . {MESSAGES[a.expect]}
                  </p>
                )}
                {r.setup.length > 0 && (
                  <p className="mt-2 flex flex-wrap gap-x-3 text-micro text-faint">
                    Setup on testnet:
                    {r.setup.map((s) => (
                      <a
                        key={s.hash}
                        href={txUrl(s.hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono underline decoration-line-strong underline-offset-2 hover:text-text"
                      >
                        {s.label} ↗
                      </a>
                    ))}
                  </p>
                )}
              </div>
              <div className="lg:text-right">
                <button
                  type="button"
                  disabled={!isDeployed || busy}
                  onClick={() => void run(a.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-4 text-[13px] font-medium transition-colors duration-[160ms] ease-link hover:bg-white/[0.08] disabled:text-faint disabled:hover:bg-white/[0.04]"
                >
                  {r.state === "running" ? "Running…" : r.state === "idle" ? "Run it" : "Run again"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-micro text-faint">
        Each run sets up a real code and charge on testnet with the two test wallets made in this browser.
        Codes last {RULES.codeSeconds} seconds, charges {RULES.approveSeconds}. The cheat itself is simulated
        against the live contract, never submitted.
      </p>
    </section>
  );
}
