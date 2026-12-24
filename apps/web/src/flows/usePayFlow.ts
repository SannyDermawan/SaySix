import { useCallback, useEffect, useRef, useState } from "react";
import {
  SaySixError,
  randomCode,
  toSaySixError,
  type Charge,
  type Session,
  type TxStatus,
} from "@saysix/client";
import { getClient, type Currency } from "../lib/client.ts";
import { browserWallet, type Wallet, type WalletSlot } from "../lib/wallets.ts";

export type PayView =
  | { step: "start" }
  | { step: "wallet" }
  | { step: "opening"; code: number; tx: TxStatus; remote?: boolean }
  | { step: "open"; code: number; expiresAt: number; now: number; notice?: string; remote?: boolean }
  | { step: "charged"; code: number; charge: Charge; now: number }
  | { step: "approving"; code: number; charge: Charge; tx: TxStatus; hash?: string }
  | { step: "rejecting"; code: number; charge: Charge }
  | { step: "paid"; code: number; charge: Charge; hash: string }
  | { step: "ended"; reason: EndReason };

/**
 * Why a code closed. A code takes one charge only: after a reject or a voided
 * charge it is closed for good, and the phone offers a new code.
 */
export type EndReason = "expired" | "cancelled" | "rejected" | "voided";

export interface PayFlow {
  view: PayView;
  error: SaySixError | null;
  wallet: Wallet | null;
  /** Open a normal code, for paying at the till yourself. */
  start: () => void;
  /** Open a Bayarin code: five minutes, for someone else at a shop to read to the till. */
  startRemote: () => void;
  /** Open another code of the same kind as the last one. */
  newCode: () => void;
  approve: () => void;
  reject: () => void;
  cancel: () => void;
  reset: () => void;
}

/**
 * The phone's side: open a code, wait for a charge, approve or reject it.
 * A Bayarin code (`startRemote`) is the same flow with a five-minute code, for
 * someone far away who approves from their own phone.
 * Every state comes from the contract; "paid" only after the approve
 * transaction is confirmed.
 */
export function usePayFlow(
  slot: WalletSlot,
  getWallet?: () => Promise<Wallet>,
  currency: Currency = "XLM",
): PayFlow {
  const [view, setView] = useState<PayView>({ step: "start" });
  const [error, setError] = useState<SaySixError | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  // A new currency needs its own wallet setup (a USDC trustline), so fetch it again.
  useEffect(() => setWallet(null), [currency, getWallet]);
  const stopWatch = useRef<(() => void) | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const lastRemote = useRef(false);

  const stop = () => {
    stopWatch.current?.();
    stopWatch.current = null;
  };
  useEffect(() => stop, []);

  const watch = useCallback(
    (code: number, expiresAt: number) => {
      stop();
      stopWatch.current = getClient(currency).watchSession(
        code,
        (session: Session | null) => {
          const current = viewRef.current;
          // While a transaction of ours is in flight, its result decides.
          if (current.step === "approving" || current.step === "rejecting") return;
          if (!session || session.state === "Expired") {
            stop();
            // A charge that waited past its 60 seconds is voided, and closes the code.
            setView({ step: "ended", reason: current.step === "charged" ? "voided" : "expired" });
            return;
          }
          if (session.state === "Cancelled") {
            stop();
            setView({ step: "ended", reason: current.step === "charged" ? "rejected" : "cancelled" });
            return;
          }
          if (session.state === "Charged" && session.charge) {
            setView({ step: "charged", code, charge: session.charge, now: session.now });
            return;
          }
          if (session.state === "Open") {
            setView({ step: "open", code, expiresAt, now: session.now, remote: lastRemote.current });
          }
        },
        { intervalMs: 1000, onError: () => undefined },
      );
    },
    [currency],
  );

  const open = useCallback(
    (remote: boolean) => {
      lastRemote.current = remote;
      setError(null);
      void (async () => {
        try {
          let w = wallet;
          if (!w) {
            setView({ step: "wallet" });
            w = await (getWallet ? getWallet() : browserWallet(slot, currency));
            setWallet(w);
          }
          for (let attempt = 0; ; attempt++) {
            const code = randomCode();
            setView({ step: "opening", code, tx: "preparing", remote });
            try {
              const res = await getClient(currency).openCode(w.signer, code, {
                remote,
                onStatus: (tx) => setView({ step: "opening", code, tx, remote }),
              });
              setView({ step: "open", code, expiresAt: res.value, now: Date.now() / 1000, remote });
              watch(code, res.value);
              return;
            } catch (e) {
              const err = toSaySixError(e);
              // Someone else holds this code right now: pick another.
              if (err.kind === "CodeInUse" && attempt < 3) continue;
              throw err;
            }
          }
        } catch (e) {
          setError(toSaySixError(e));
          setView({ step: "start" });
        }
      })();
    },
    [wallet, slot, getWallet, watch, currency],
  );
  const start = useCallback(() => open(false), [open]);
  const startRemote = useCallback(() => open(true), [open]);
  const newCode = useCallback(() => open(lastRemote.current), [open]);

  const approve = useCallback(() => {
    const v = viewRef.current;
    if (v.step !== "charged" || !wallet) return;
    setError(null);
    const { code, charge } = v;
    setView({ step: "approving", code, charge, tx: "preparing" });
    void (async () => {
      try {
        const res = await getClient(currency).approve(wallet.signer, code, charge.id, {
          onStatus: (tx, hash) => setView({ step: "approving", code, charge, tx, ...(hash ? { hash } : {}) }),
        });
        stop();
        setView({ step: "paid", code, charge, hash: res.hash });
      } catch (e) {
        const err = toSaySixError(e);
        setError(err);
        if (err.kind === "ApprovalExpired") {
          // The charge was voided, and a voided charge closes the code.
          stop();
          setView({ step: "ended", reason: "voided" });
        } else {
          setView({ step: "charged", code, charge, now: Date.now() / 1000 });
        }
      }
    })();
  }, [wallet, currency]);

  const reject = useCallback(() => {
    const v = viewRef.current;
    if (v.step !== "charged" || !wallet) return;
    setError(null);
    const { code, charge } = v;
    setView({ step: "rejecting", code, charge });
    void (async () => {
      try {
        await getClient(currency).reject(wallet.signer, code);
        // A code takes one charge only, so a rejected charge closes it for good.
        stop();
        setView({ step: "ended", reason: "rejected" });
      } catch (e) {
        setError(toSaySixError(e));
        setView({ step: "charged", code, charge, now: Date.now() / 1000 });
      }
    })();
  }, [wallet, currency]);

  const cancel = useCallback(() => {
    const v = viewRef.current;
    if ((v.step !== "open" && v.step !== "charged") || !wallet) return;
    setError(null);
    stop();
    const { code } = v;
    void (async () => {
      try {
        await getClient(currency).cancel(wallet.signer, code);
        setView({ step: "ended", reason: "cancelled" });
      } catch (e) {
        const err = toSaySixError(e);
        setError(err);
        if (err.kind === "CodeExpired") setView({ step: "ended", reason: "expired" });
        else if (v.step === "open") watch(code, v.expiresAt);
      }
    })();
  }, [wallet, watch, currency]);

  const reset = useCallback(() => {
    stop();
    setError(null);
    setView({ step: "start" });
  }, []);

  return { view, error, wallet, start, startRemote, newCode, approve, reject, cancel, reset };
}
