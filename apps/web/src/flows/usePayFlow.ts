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
  | { step: "opening"; code: number; tx: TxStatus }
  | { step: "open"; code: number; expiresAt: number; now: number; notice?: string }
  | { step: "charged"; code: number; charge: Charge; now: number }
  | { step: "approving"; code: number; charge: Charge; tx: TxStatus; hash?: string }
  | { step: "rejecting"; code: number; charge: Charge }
  | { step: "paid"; code: number; charge: Charge; hash: string }
  | { step: "ended"; reason: "expired" | "cancelled" };

export interface PayFlow {
  view: PayView;
  error: SaySixError | null;
  wallet: Wallet | null;
  start: () => void;
  approve: () => void;
  reject: () => void;
  cancel: () => void;
  reset: () => void;
}

/**
 * The phone's side: open a code, wait for a charge, approve or reject it.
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
            setView({ step: "ended", reason: "expired" });
            return;
          }
          if (session.state === "Cancelled") {
            stop();
            setView({ step: "ended", reason: "cancelled" });
            return;
          }
          if (session.state === "Charged" && session.charge) {
            setView({ step: "charged", code, charge: session.charge, now: session.now });
            return;
          }
          if (session.state === "Open") {
            const timedOut = current.step === "charged";
            setView({
              step: "open",
              code,
              expiresAt,
              now: session.now,
              ...(timedOut ? { notice: "The charge waited 60 seconds and was voided." } : {}),
            });
          }
        },
        { intervalMs: 1000, onError: () => undefined },
      );
    },
    [currency],
  );

  const start = useCallback(() => {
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
          setView({ step: "opening", code, tx: "preparing" });
          try {
            const res = await getClient(currency).openCode(w.signer, code, {
              onStatus: (tx) => setView({ step: "opening", code, tx }),
            });
            setView({ step: "open", code, expiresAt: res.value, now: Date.now() / 1000 });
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
  }, [wallet, slot, getWallet, watch, currency]);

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
          const session = await getClient(currency)
            .readSession(code)
            .catch(() => null);
          setView(
            session?.state === "Open"
              ? { step: "open", code, expiresAt: session.expiresAt, now: session.now }
              : { step: "ended", reason: "expired" },
          );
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
        const session = await getClient(currency).readSession(code);
        if (session?.state === "Open") {
          setView({ step: "open", code, expiresAt: session.expiresAt, now: session.now });
        } else {
          setView({ step: "ended", reason: "expired" });
        }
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

  return { view, error, wallet, start, approve, reject, cancel, reset };
}
