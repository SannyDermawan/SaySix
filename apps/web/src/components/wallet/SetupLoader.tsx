import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatAmount } from "@saysix/client";
import type { Currency } from "../../lib/client.ts";
import { useReducedMotion } from "../../lib/clock.ts";
import { DUR, EASE_OUT, SPRING } from "../../lib/motion.ts";
import type { SetupDetail, SetupProgress, SetupReason, SetupStep, WalletKind } from "../../lib/wallets.ts";

/**
 * How long a demo wallet usually takes, from real testnet runs: 6 to 11 seconds
 * of faucet and ledger time, plus reading the balance back. Shown from the start
 * of the loader so nobody thinks it is stuck.
 */
export const EXPECTED_TEXT = "This usually takes 10 to 20 seconds on testnet.";

/**
 * After this long on one try, a step says that testnet is slow but still working.
 * Longer than any one step takes inside the expected range above.
 */
export const SLOW_MS = 15000;

const STEPS: SetupStep[] = ["make", "fund", "ready"];

/** The loader's three lines, by page and wallet. */
export function stepLabels(slot: "pay" | "till", kind: WalletKind): Record<SetupStep, string> {
  return {
    make: kind === "extension" ? "Wallet connected" : "Making the wallet",
    fund: "Adding test money",
    ready: slot === "till" ? "Ready to take payments" : "Ready to pay",
  };
}

const DETAIL: Record<SetupDetail, string> = {
  key: "A new testnet key, kept in this browser.",
  passkey: "Your device asks for your fingerprint, face or screen lock.",
  "passkey-deploy": "Putting your wallet contract on testnet.",
  "passkey-fund": "Moving test money into your passkey wallet.",
  faucet: "Getting free test XLM from the testnet faucet.",
  topup: "The balance is low. Getting more test XLM.",
  usdc: "Buying 20 test USDC with test XLM on the testnet exchange.",
  trustline: "Adding USDC to the wallet, so USDC can arrive.",
  network: "Checking the wallet on testnet.",
  balance: "Reading the balance back from the network.",
};

/** What a later try says while it runs: which service is slow, and the real attempt number. */
function retryText(p: SetupProgress): string {
  const who =
    p.detail === "faucet" || p.detail === "topup"
      ? "The testnet faucet is slow."
      : p.detail === "usdc"
        ? "The testnet exchange is slow."
        : "Testnet is slow.";
  return `${who} Trying again (${p.attempt} of ${p.tries})…`;
}

export const FAILURE: Record<SetupReason, { title: string; body: string }> = {
  faucet: {
    title: "Couldn't get test money.",
    body: "The testnet faucet didn't answer. Nothing is wrong with your wallet. Tap Try again.",
  },
  usdc: {
    title: "Couldn't buy test USDC.",
    body: "The testnet exchange didn't answer. Nothing is wrong with your wallet, and it has test XLM. Tap Try again, or pay in XLM.",
  },
  network: {
    title: "Couldn't reach Stellar testnet.",
    body: "Testnet didn't answer. Nothing is wrong with your wallet. Tap Try again.",
  },
  declined: {
    title: "No passkey was made.",
    body: "Your device didn't make a passkey. Tap Try again, or pick another wallet.",
  },
};

/** "20 test USDC": a balance read from the network, always labelled as test money. */
export function testMoney(balance: bigint, currency: Currency): string {
  return `${formatAmount((balance / 100_000n) * 100_000n)} test ${currency}`;
}

export type LoaderState =
  | { phase: "working"; progress: SetupProgress; done: SetupStep[]; since: number }
  | { phase: "failed"; step: SetupStep; done: SetupStep[] }
  | { phase: "ready"; balance: bigint | null };

/**
 * The wallet setup loader: a spinner and three steps that tick off as each really
 * finishes. A later try says so with its attempt number; a long try says testnet is
 * slow. On failure the spinner stops and the failed step is marked.
 */
export function SetupLoader({
  state,
  labels,
  title,
  currency,
}: {
  state: LoaderState;
  labels: Record<SetupStep, string>;
  title: string;
  currency: Currency;
}) {
  const reduced = useReducedMotion();
  const slow = useSlow(state.phase === "working" ? state.since : null);
  const [startedAt] = useState(() => Date.now());
  const elapsed = useElapsed(state.phase === "working" ? startedAt : null);

  const stateOf = (s: SetupStep): "done" | "active" | "failed" | "pending" => {
    if (state.phase === "ready") return "done";
    if (state.done.includes(s)) return "done";
    if (state.phase === "failed") return state.step === s ? "failed" : "pending";
    return state.progress.step === s ? "active" : "pending";
  };

  let note: string | null = null;
  if (state.phase === "working") {
    const p = state.progress;
    note =
      p.attempt > 1 ? retryText(p) : slow ? "Testnet is slow right now. Still working…" : DETAIL[p.detail];
  }

  return (
    <div
      data-testid="wallet-setup"
      data-phase={state.phase}
      className="rounded-[12px] border border-line bg-white/[0.02] p-4"
    >
      <div className="flex items-center gap-2.5">
        <Spinner spinning={state.phase === "working"} failed={state.phase === "failed"} reduced={reduced} />
        <p className="text-small font-medium">{title}</p>
      </div>
      {state.phase === "working" && (
        <p data-testid="wallet-setup-expected" className="mt-1.5 text-micro text-faint">
          {EXPECTED_TEXT}
          <span className="font-mono tabular"> {elapsed} s</span>
        </p>
      )}
      <ol aria-label="Wallet setup" className="mt-3 space-y-2.5">
        {STEPS.map((s) => {
          const at = stateOf(s);
          return (
            <li
              key={s}
              data-state={at}
              aria-current={at === "active" ? "step" : undefined}
              className="flex gap-2.5"
            >
              <StepIcon state={at} reduced={reduced} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className={`text-small transition-colors duration-300 ${
                      at === "done"
                        ? "text-text"
                        : at === "active"
                          ? "text-text"
                          : at === "failed"
                            ? "text-error"
                            : "text-faint"
                    }`}
                  >
                    {labels[s]}
                  </span>
                  {s === "ready" && state.phase === "ready" && state.balance !== null && (
                    <motion.span
                      initial={reduced ? false : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DUR.quick, ease: EASE_OUT }}
                      className="shrink-0 font-mono text-micro text-paid tabular"
                    >
                      {testMoney(state.balance, currency)}
                    </motion.span>
                  )}
                </div>
                {/* The active step's line, swapping in place as the work moves on. */}
                <AnimatePresence initial={false} mode="wait">
                  {at === "active" && note && (
                    <motion.p
                      key={note}
                      role="status"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -3 }}
                      transition={{ duration: reduced ? 0.1 : DUR.quick, ease: EASE_OUT }}
                      className="mt-0.5 text-micro text-faint"
                    >
                      {note}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Whole seconds since `start`, ticking while it is set. */
function useElapsed(start: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);
  return start === null ? 0 : Math.max(0, Math.floor((now - start) / 1000));
}

/** True once `since` is more than SLOW_MS ago. */
function useSlow(since: number | null): boolean {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [since]);
  return since !== null && now - since > SLOW_MS;
}

/** A ring that turns while work runs. Still with reduced motion; a stop sign on failure. */
function Spinner({ spinning, failed, reduced }: { spinning: boolean; failed: boolean; reduced: boolean }) {
  if (failed) {
    return (
      <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-error" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path d="M10 5.5v5.5M10 13.6v.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }
  if (!spinning) {
    return (
      <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-paid" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="m6.5 10.2 2.4 2.4 4.6-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <motion.svg
      viewBox="0 0 20 20"
      className="size-4 shrink-0 text-accent"
      aria-hidden="true"
      data-testid="wallet-spinner"
      animate={reduced ? undefined : { rotate: 360 }}
      transition={reduced ? undefined : { repeat: Infinity, duration: 0.9, ease: "linear" }}
    >
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <path d="M10 2a8 8 0 0 1 8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </motion.svg>
  );
}

/** A step's mark: a tick that pops in when done, a small turning ring while active. */
function StepIcon({ state, reduced }: { state: "done" | "active" | "failed" | "pending"; reduced: boolean }) {
  return (
    <span className="relative mt-[2px] grid size-4 shrink-0 place-items-center" aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        {state === "done" ? (
          <motion.svg
            key="done"
            viewBox="0 0 14 14"
            className="size-3.5 text-paid"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0.1 } : SPRING}
          >
            <circle cx="7" cy="7" r="7" fill="currentColor" fillOpacity="0.16" />
            <path
              d="m4.2 7.2 1.9 1.9 3.7-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        ) : state === "active" ? (
          <motion.svg
            key="active"
            viewBox="0 0 14 14"
            className="size-3.5 text-accent"
            initial={{ opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, rotate: 360 }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? { duration: 0.1 }
                : {
                    opacity: { duration: DUR.quick },
                    rotate: { repeat: Infinity, duration: 1.1, ease: "linear" },
                  }
            }
          >
            <circle
              cx="7"
              cy="7"
              r="5.5"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeWidth="1.5"
            />
            <path
              d="M7 1.5A5.5 5.5 0 0 1 12.5 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </motion.svg>
        ) : state === "failed" ? (
          <motion.span
            key="failed"
            className="size-2 rounded-full bg-error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        ) : (
          <motion.span
            key="pending"
            className="size-1.5 rounded-full bg-line-strong"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
    </span>
  );
}
