import { useEffect, useState } from "react";
import { formatAmount } from "@saysix/client";
import { getClient, shortAddress, type Currency } from "../lib/client.ts";
import type { Wallet } from "../lib/wallets.ts";

const WALLET_LABEL: Record<Wallet["kind"], string> = {
  browser: "Testnet wallet, made in this browser",
  extension: "Wallet app",
  passkey: "Passkey wallet",
};

/** Which wallet this screen signs with, and its testnet balance. */
export function WalletBar({
  wallet,
  currency = "XLM",
  onReset,
  onConnect,
  onPasskey,
}: {
  wallet: Wallet | null;
  currency?: Currency;
  onReset?: () => void;
  onConnect?: () => void;
  onPasskey?: () => void;
}) {
  const [balance, setBalance] = useState<bigint | null>(null);
  useEffect(() => {
    setBalance(null);
    if (!wallet) return;
    let alive = true;
    const read = () =>
      getClient(currency)
        .balance(wallet.address)
        .then((b) => alive && setBalance(b))
        .catch(() => undefined);
    void read();
    const id = setInterval(read, 10_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [wallet, currency]);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-faint">
      {wallet ? (
        <>
          <span>
            {WALLET_LABEL[wallet.kind]} · <span className="font-mono">{shortAddress(wallet.address)}</span>
            {balance !== null && (
              <>
                {" "}
                · {formatAmount((balance / 100_000n) * 100_000n)} {currency}
              </>
            )}
          </span>
          {wallet.kind !== "extension" && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="underline decoration-line-strong underline-offset-2 hover:text-text"
            >
              Reset
            </button>
          )}
        </>
      ) : (
        <span>A free testnet wallet is made in this browser when you start.</span>
      )}
      {onPasskey && !wallet && (
        <button
          type="button"
          onClick={onPasskey}
          className="underline decoration-line-strong underline-offset-2 hover:text-text"
        >
          Pay with a passkey
        </button>
      )}
      {onConnect && !wallet && (
        <button
          type="button"
          onClick={onConnect}
          className="underline decoration-line-strong underline-offset-2 hover:text-text"
        >
          Use a wallet app instead
        </button>
      )}
    </div>
  );
}
