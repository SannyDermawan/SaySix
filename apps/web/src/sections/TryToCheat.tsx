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
import { Button } from "../components/Button.tsx";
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
    <section id="cheat" className="mx-auto max-w-content px-5 py-24 sm:px-8 lg:py-40">
      <h2 className="text-h2">Try to cheat</h2>
      <p className="mt-3 max-w-[560px] text-muted">
        Each button sets up a real charge on testnet, then tries something it should not. The answer comes
        from the live contract. The cheat itself is checked, not submitted.
      </p>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {ATTEMPTS.map((a) => {
          const r = results[a.id];
          return (
            <li
              key={a.id}
              className="flex min-h-[300px] flex-col rounded-panel border border-line bg-surface-1 p-6"
            >
              <h3 className="text-[18px] font-semibold tracking-[-0.2px]">{a.title}</h3>
              <p className="mt-2 text-small text-muted">{a.body}</p>
              <div className="mt-5 flex-1" aria-live="polite">
                {r.line && (
                  <p className={`text-small ${r.state === "failed" ? "text-error" : "text-muted"}`}>
                    {r.line}
                    {r.countdown !== undefined && (
                      <span className="ml-1 font-mono tabular text-text">{r.countdown}s</span>
                    )}
                  </p>
                )}
                {r.outcome && (
                  <div
                    className={`rounded-[12px] border p-3 ${r.outcome.blocked ? "border-paid/25 bg-paid/[0.05]" : "border-error/30 bg-error/[0.06]"}`}
                  >
                    <p className={`text-small font-medium ${r.outcome.blocked ? "text-paid" : "text-error"}`}>
                      {r.outcome.blocked ? "Blocked by the contract" : "Not blocked"}
                    </p>
                    <p className="mt-1 font-mono text-micro text-text">{r.outcome.kind}</p>
                    <p className="mt-1 text-small text-muted">{r.outcome.message}</p>
                  </div>
                )}
                {r.setup.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-x-3 text-micro text-faint">
                    Setup:
                    {r.setup.map((s) => (
                      <a
                        key={s.hash}
                        href={txUrl(s.hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-line-strong underline-offset-2 hover:text-text"
                      >
                        {s.label} ↗
                      </a>
                    ))}
                  </p>
                )}
              </div>
              <Button
                variant="secondary"
                className="mt-5 w-full"
                disabled={!isDeployed || busy}
                onClick={() => void run(a.id)}
              >
                {r.state === "running" ? "Running…" : r.state === "idle" ? "Try it" : "Try again"}
              </Button>
              <p className="mt-2 text-center text-micro text-faint">Expected: {MESSAGES[a.expect]}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-micro text-faint">
        Uses the two test wallets made in this browser. Codes last {RULES.codeSeconds}s, charges{" "}
        {RULES.approveSeconds}s.
      </p>
    </section>
  );
}
