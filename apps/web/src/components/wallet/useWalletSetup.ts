import { useCallback, useEffect, useRef, useState } from "react";
import { toSaySixError, type SaySixError } from "@saysix/client";
import type { Currency } from "../../lib/client.ts";
import {
  SetupError,
  extensionWallet,
  forgetDemoWallet,
  hasPasskeyWallet,
  isLow,
  passkeyWallet,
  readBalance,
  rememberChoice,
  rememberedChoice,
  rememberedDemoWallet,
  resetPasskeyWallet,
  setupDemoWallet,
  tillReady,
  topUpWallet,
  type SetupProgress,
  type SetupReason,
  type SetupStep,
  type Wallet,
  type WalletKind,
} from "../../lib/wallets.ts";

/**
 * Where a page is with its wallet:
 * - choose: no wallet yet; show the choices.
 * - checking: a remembered wallet is being read back (a quick balance check).
 * - working: the loader, at `progress`; `done` lists the steps already finished.
 * - failed: a step gave up after its tries; Try again carries on from it.
 * - ready: a wallet that can pay (or, for a till, take payments). `fresh` when it
 *   just came through the loader, so the finished list is shown for a moment.
 * - empty: a wallet app with nothing to pay with on testnet; offer a top-up.
 */
export type WalletSetup =
  | { status: "choose"; error?: SaySixError }
  | { status: "checking"; kind: WalletKind }
  | { status: "working"; kind: WalletKind; progress: SetupProgress; done: SetupStep[]; since: number }
  | { status: "failed"; kind: WalletKind; step: SetupStep; reason: SetupReason; done: SetupStep[] }
  | { status: "ready"; kind: WalletKind; wallet: Wallet; balance: bigint | null; fresh: boolean }
  | { status: "empty"; kind: WalletKind; wallet: Wallet; balance: bigint | null };

export interface WalletSetupApi {
  setup: WalletSetup;
  /** The wallet, once ready. */
  wallet: Wallet | null;
  chooseDemo: () => void;
  choosePasskey: () => void;
  connect: () => void;
  /** After a failure: carry on from the failed step with the same wallet. */
  retry: () => void;
  /** A wallet app with no test money: get it some test XLM from Friendbot. */
  topUp: () => void;
  /** Read the balance again, and top a demo or passkey wallet up by itself when it is low. */
  refresh: () => void;
  /** Forget this page's wallet and go back to the choices. */
  reset: () => void;
}

const ORDER: SetupStep[] = ["make", "fund", "ready"];
const before = (step: SetupStep) => ORDER.slice(0, ORDER.indexOf(step));

/**
 * The wallet step before paying (slot "pay") or charging (slot "till"). A demo
 * wallet is made and funded in one tap; a remembered one is checked and used.
 * Every state comes from what really happened: a step is in `done` only once it
 * has finished, and a balance is only ever one read back from the network.
 */
export function useWalletSetup(slot: "pay" | "till", currency: Currency): WalletSetupApi {
  const [setup, setSetup] = useState<WalletSetup>({ status: "choose" });
  const setupRef = useRef(setup);
  setupRef.current = setup;
  // Each run gets a number; anything a superseded run reports is ignored.
  const runId = useRef(0);
  const currencyRef = useRef(currency);
  currencyRef.current = currency;

  /** A reporter for one run: moves the loader on, and keeps what is done. */
  const reporter = useCallback((id: number, kind: WalletKind, startDone: SetupStep[] = []) => {
    let done = [...startDone];
    return (p: SetupProgress) => {
      if (id !== runId.current) return;
      done = Array.from(new Set([...done, ...before(p.step)]));
      setSetup((s) => {
        const same =
          s.status === "working" &&
          s.progress.step === p.step &&
          s.progress.detail === p.detail &&
          s.progress.attempt === p.attempt;
        return {
          status: "working",
          kind,
          progress: p,
          done,
          since: same && s.status === "working" ? s.since : Date.now(),
        };
      });
    };
  }, []);

  const fail = useCallback((id: number, kind: WalletKind, e: unknown) => {
    if (id !== runId.current) return;
    const s = setupRef.current;
    const at: SetupStep =
      e instanceof SetupError ? e.step : s.status === "working" ? s.progress.step : "make";
    const reason: SetupReason = e instanceof SetupError ? e.reason : "network";
    const done = s.status === "working" ? s.done.filter((d) => d !== at) : before(at);
    if (reason === "declined" && kind === "extension") {
      setSetup({ status: "choose", error: toSaySixError(e) });
      return;
    }
    setSetup({ status: "failed", kind, step: at, reason, done });
  }, []);

  const runDemo = useCallback(() => {
    const id = ++runId.current;
    const cur = currencyRef.current;
    rememberChoice(slot, "browser");
    const say = reporter(id, "browser");
    void setupDemoWallet(slot, cur, say).then(
      ({ wallet, balance }) => {
        if (id !== runId.current) return;
        setSetup({ status: "ready", kind: "browser", wallet, balance, fresh: true });
      },
      (e: unknown) => fail(id, "browser", e),
    );
  }, [slot, reporter, fail]);

  const runPasskey = useCallback(
    (fresh: boolean, silent = false) => {
      const id = ++runId.current;
      const cur = currencyRef.current;
      rememberChoice(slot, "passkey");
      const remembered = hasPasskeyWallet();
      if (remembered && !silent) setSetup({ status: "checking", kind: "passkey" });
      const say = reporter(id, "passkey", remembered ? ["make"] : []);
      // A remembered passkey wallet only shows the loader if it needs topping up.
      const quiet = (p: SetupProgress) => {
        if (remembered && (p.detail === "faucet" || p.detail === "balance") && p.attempt === 1) return;
        say(p);
      };
      void passkeyWallet(cur, quiet)
        .then(async (wallet) => {
          const balance = await readBalance(wallet.address, cur);
          if (id !== runId.current) return;
          const shown = fresh || setupRef.current.status === "working";
          setSetup({ status: "ready", kind: "passkey", wallet, balance, fresh: shown });
        })
        .catch((e: unknown) => fail(id, "passkey", e));
    },
    [slot, reporter, fail],
  );

  /** A wallet app: connect, then read what it holds. Nothing is funded without asking. */
  const settleApp = useCallback(
    async (id: number, wallet: Wallet) => {
      const cur = currencyRef.current;
      const balance = await readBalance(wallet.address, cur);
      if (id !== runId.current) return;
      // A till only receives, so an empty till wallet is fine.
      if (slot === "pay" && (balance === null || balance === 0n)) {
        lastApp.current = wallet;
        setSetup({ status: "empty", kind: "extension", wallet, balance });
      } else {
        setSetup({ status: "ready", kind: "extension", wallet, balance, fresh: true });
      }
    },
    [slot],
  );

  const connect = useCallback(() => {
    const id = ++runId.current;
    setSetup({ status: "checking", kind: "extension" });
    void extensionWallet().then(
      (wallet) => {
        if (id !== runId.current) return;
        rememberChoice(slot, "extension");
        return settleApp(id, wallet);
      },
      (e: unknown) => {
        if (id !== runId.current) return;
        setSetup({ status: "choose", error: toSaySixError(e) });
      },
    );
  }, [slot, settleApp]);

  const lastApp = useRef<Wallet | null>(null);
  const topUp = useCallback(() => {
    const s = setupRef.current;
    if (s.status !== "empty" && !(s.status === "failed" && s.kind === "extension")) return;
    const wallet = s.status === "empty" ? s.wallet : lastApp.current;
    if (!wallet) return;
    lastApp.current = wallet;
    const id = ++runId.current;
    const say = reporter(id, "extension", ["make"]);
    void topUpWallet(wallet, currencyRef.current, say).then(
      (balance) => {
        if (id !== runId.current) return;
        if (balance === 0n) setSetup({ status: "empty", kind: "extension", wallet, balance });
        else setSetup({ status: "ready", kind: "extension", wallet, balance, fresh: true });
      },
      (e: unknown) => fail(id, "extension", e),
    );
  }, [reporter, fail]);

  /** A remembered demo wallet: a quick check, and the loader only if it needs money. */
  const checkDemo = useCallback(
    (wallet: Wallet, silent = false) => {
      const id = ++runId.current;
      const cur = currencyRef.current;
      // A silent check (after a payment) keeps the buttons up unless a top-up is needed.
      if (!silent) setSetup({ status: "checking", kind: "browser" });
      const keep = (balance: bigint | null) => {
        if (id !== runId.current) return;
        setSetup((s) =>
          silent && s.status === "ready" && s.wallet.address === wallet.address
            ? { ...s, balance, fresh: false }
            : { status: "ready", kind: "browser", wallet, balance, fresh: false },
        );
      };
      void (async () => {
        if (slot === "till") {
          if (await tillReady(wallet.address)) {
            keep(await readBalance(wallet.address, cur));
            return;
          }
        } else {
          const balance = await readBalance(wallet.address, cur);
          if (balance !== null && !isLow(balance, cur)) {
            keep(balance);
            return;
          }
        }
        if (id === runId.current) runDemo();
      })();
    },
    [slot, runDemo],
  );

  const refresh = useCallback(() => {
    const s = setupRef.current;
    if (s.status !== "ready") return;
    if (s.kind === "browser") checkDemo(s.wallet, true);
    else if (s.kind === "passkey") runPasskey(false, true);
    else {
      const id = ++runId.current;
      void settleApp(id, s.wallet);
    }
  }, [checkDemo, runPasskey, settleApp]);

  // A return visit carries on with the wallet this page used last.
  useEffect(() => {
    const kind = rememberedChoice(slot);
    const demo = rememberedDemoWallet(slot);
    if (kind === "passkey" && slot === "pay" && hasPasskeyWallet()) runPasskey(false);
    else if (demo && kind !== "extension") checkDemo(demo);
    return () => {
      runId.current++;
    };
    // Only on arrival; currency changes are handled below.
  }, [slot]);

  // A phone paying in another currency needs that currency on hand (USDC: bought, with a trustline).
  const lastCurrency = useRef(currency);
  useEffect(() => {
    if (lastCurrency.current === currency) return;
    lastCurrency.current = currency;
    const s = setupRef.current;
    if (s.status === "ready" || s.status === "empty") {
      // A till wallet already takes both currencies, so the sale form stays up.
      if (s.kind === "browser") checkDemo(s.wallet, slot === "till");
      else if (s.kind === "passkey") runPasskey(false);
      else {
        const id = ++runId.current;
        void settleApp(id, s.wallet);
      }
    } else if (s.status === "failed" && s.kind === "browser") {
      runDemo();
    }
  }, [currency, slot, checkDemo, runPasskey, settleApp, runDemo]);

  const retry = useCallback(() => {
    const s = setupRef.current;
    if (s.status !== "failed") return;
    if (s.kind === "browser") runDemo();
    else if (s.kind === "passkey") runPasskey(true);
    else topUp();
  }, [runDemo, runPasskey, topUp]);

  const reset = useCallback(() => {
    runId.current++;
    const s = setupRef.current;
    const kind = s.status === "choose" ? null : s.kind;
    if (kind === "passkey") resetPasskeyWallet();
    else if (kind === "browser") forgetDemoWallet(slot);
    rememberChoice(slot, null);
    setSetup({ status: "choose" });
  }, [slot]);

  return {
    setup,
    wallet: setup.status === "ready" ? setup.wallet : null,
    chooseDemo: useCallback(() => runDemo(), [runDemo]),
    choosePasskey: useCallback(() => runPasskey(true), [runPasskey]),
    connect,
    retry,
    topUp,
    refresh,
    reset,
  };
}
