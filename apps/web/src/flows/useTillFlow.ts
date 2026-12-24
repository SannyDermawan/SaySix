import { useCallback, useEffect, useRef, useState } from "react";
import {
  SaySixError,
  cleanLabel,
  hasTestnetUsdcTrustline,
  matchMark,
  parseAmount,
  toSaySixError,
  type MatchMark,
  type TxStatus,
} from "@saysix/client";
import { getClient, otherCurrency, type Currency } from "../lib/client.ts";
import { browserWallet, type Wallet, type WalletSlot } from "../lib/wallets.ts";

export interface TillCharge {
  code: number;
  id: string;
  mark: MatchMark;
  amount: bigint;
  label: string;
  approveBy: number;
  startLedger: number;
  currency: Currency;
}

export type TillView =
  | { step: "form" }
  | { step: "wallet" }
  | { step: "charging"; tx: TxStatus }
  | { step: "waiting"; charge: TillCharge; now: number }
  | { step: "paid"; charge: TillCharge; hash: string | null }
  | { step: "declined"; charge: TillCharge; reason: "rejected" | "timeout" | "cancelled" };

export interface TillFlow {
  view: TillView;
  error: SaySixError | null;
  wallet: Wallet | null;
  code: string;
  setCode: (c: string) => void;
  amount: string;
  setAmount: (a: string) => void;
  label: string;
  setLabel: (l: string) => void;
  reference: bigint;
  canCharge: boolean;
  charge: () => void;
  newSale: () => void;
}

/**
 * The till's side: type the code and amount, charge, then wait for the phone.
 * Shows "Paid" only when the contract says the session is Paid with our charge.
 */
export function useTillFlow(
  slot: WalletSlot,
  initial: { amount?: string; label?: string; reference?: bigint } = {},
  getWallet?: () => Promise<Wallet>,
  currency: Currency = "XLM",
): TillFlow {
  const [view, setView] = useState<TillView>({ step: "form" });
  const [error, setError] = useState<SaySixError | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  // A new currency needs its own wallet setup (a USDC trustline), so fetch it again.
  useEffect(() => setWallet(null), [currency, getWallet]);
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState(initial.amount ?? "5");
  const [label, setLabel] = useState(initial.label ?? "SaySix Coffee");
  const [reference, setReference] = useState(initial.reference ?? 1n);
  const stopWatch = useRef<(() => void) | null>(null);
  const stop = () => {
    stopWatch.current?.();
    stopWatch.current = null;
  };
  useEffect(() => stop, []);

  const stroops = parseAmount(amount);
  const cleaned = cleanLabel(label);
  const canCharge = code.length === 6 && stroops !== null && cleaned !== null;

  const charge = useCallback(() => {
    if (code.length !== 6 || stroops === null || cleaned === null) return;
    setError(null);
    void (async () => {
      try {
        let w = wallet;
        if (!w) {
          setView({ step: "wallet" });
          w = await (getWallet ? getWallet() : browserWallet(slot, currency));
          setWallet(w);
        }
        setView({ step: "charging", tx: "preparing" });
        // A wallet app without a USDC trustline could be charged but never paid.
        if (currency === "USDC" && w.address.startsWith("G") && !(await hasTestnetUsdcTrustline(w.address))) {
          throw new SaySixError("NoTrustline");
        }
        const client = getClient(currency);
        // A code opened for the other currency lives in the other contract.
        if (!(await client.readSession(Number(code)))) {
          const other = await getClient(otherCurrency(currency))
            .readSession(Number(code))
            .catch(() => null);
          if (other && other.state === "Open") throw new SaySixError("WrongCurrency");
        }
        const startLedger = await client.latestLedger();
        const res = await client.charge(
          w.signer,
          { code: Number(code), amount: stroops, label: cleaned, reference },
          { onStatus: (tx) => setView({ step: "charging", tx }) },
        );
        const session = await client.readSession(Number(code));
        const charge: TillCharge = {
          code: Number(code),
          id: res.value,
          mark: matchMark(res.value),
          amount: stroops,
          label: cleaned,
          approveBy: session?.charge?.approveBy ?? Math.floor(Date.now() / 1000) + 60,
          startLedger,
          currency,
        };
        setView({ step: "waiting", charge, now: session?.now ?? Date.now() / 1000 });
        stop();
        stopWatch.current = client.watchSession(charge.code, (s) => {
          if (s?.state === "Charged" && s.charge?.id === charge.id) return;
          if (s?.state === "Paid" && s.charge?.id === charge.id) {
            stop();
            setView({ step: "paid", charge, hash: null });
            void findPaidTx(charge).then((hash) => setView({ step: "paid", charge, hash }));
            return;
          }
          stop();
          // The payer turning the charge down (reject, or cancel while charged) closes
          // the code: a code takes one charge only.
          const reason =
            s?.state === "Cancelled"
              ? "rejected"
              : s && s.now >= charge.approveBy
                ? "timeout"
                : !s || s.state === "Expired"
                  ? "timeout"
                  : "rejected";
          setView({ step: "declined", charge, reason });
        });
      } catch (e) {
        setError(toSaySixError(e));
        setView({ step: "form" });
      }
    })();
  }, [code, stroops, cleaned, reference, wallet, slot, getWallet, currency]);

  const newSale = useCallback(() => {
    stop();
    setError(null);
    setCode("");
    setReference((r) => r + 1n);
    setView({ step: "form" });
  }, []);

  return {
    view,
    error,
    wallet,
    code,
    setCode,
    amount,
    setAmount,
    label,
    setLabel,
    reference,
    canCharge,
    charge,
    newSale,
  };
}

async function findPaidTx(charge: TillCharge): Promise<string | null> {
  for (let i = 0; i < 5; i++) {
    const hash = await getClient(charge.currency)
      .findPaidTx(charge.code, charge.id, charge.startLedger)
      .catch(() => null);
    if (hash) return hash;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}
