import { useEffect, useState, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { formatAmount } from "@saysix/client";
import { getClient, shortAddress, type Currency } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { DUR, SPRING, fadeVariants, pressable } from "../lib/motion.ts";
import type { Wallet } from "../lib/wallets.ts";

const WALLET_LABEL: Record<Wallet["kind"], string> = {
  browser: "Testnet wallet, made in this browser",
  extension: "Wallet app",
  passkey: "Passkey wallet",
};

/** Which wallet this screen signs with, and its testnet balance. Pieces fade in and out as they change. */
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
  const reduced = useReducedMotion();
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

  const fade = fadeVariants(reduced);
  // Pieces that stay slide to their new place when a neighbour comes or goes.
  const layout = reduced ? { duration: 0 } : SPRING;
  const piece = {
    variants: fade,
    initial: "initial",
    animate: "animate",
    exit: "exit",
    layout: "position",
  } as const;

  return (
    <div className="relative flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-faint">
      <AnimatePresence initial={false} mode="popLayout">
        {wallet ? (
          <motion.span key={`wallet-${wallet.kind}-${wallet.address}`} {...piece} transition={{ layout }}>
            {WALLET_LABEL[wallet.kind]} · <span className="font-mono">{shortAddress(wallet.address)}</span>
            {balance !== null && (
              <>
                {" "}
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reduced ? 0.12 : DUR.quick }}
                >
                  · {formatAmount((balance / 100_000n) * 100_000n)} {currency}
                </motion.span>
              </>
            )}
          </motion.span>
        ) : (
          <motion.span key="no-wallet" {...piece} transition={{ layout }}>
            A free testnet wallet is made in this browser when you start.
          </motion.span>
        )}
        {wallet && wallet.kind !== "extension" && onReset && (
          <BarButton key="reset" onClick={onReset} reduced={reduced}>
            Reset
          </BarButton>
        )}
        {onPasskey && !wallet && (
          <BarButton key="passkey" onClick={onPasskey} reduced={reduced}>
            Pay with a passkey
          </BarButton>
        )}
        {onConnect && !wallet && (
          <BarButton key="connect" onClick={onConnect} reduced={reduced}>
            Use a wallet app instead
          </BarButton>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * An underlined text button in the bar. While it fades out it no longer takes
 * presses, so a late tap can't run an action that has just gone away.
 */
function BarButton({
  onClick,
  reduced,
  children,
  ref,
}: {
  onClick: () => void;
  reduced: boolean;
  children: React.ReactNode;
  ref?: Ref<HTMLButtonElement>;
}) {
  const present = useIsPresent();
  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={present ? onClick : undefined}
      variants={fadeVariants(reduced)}
      initial="initial"
      animate="animate"
      exit="exit"
      layout="position"
      {...pressable(reduced)}
      transition={{ duration: DUR.tap, layout: reduced ? { duration: 0 } : SPRING }}
      style={present ? undefined : { pointerEvents: "none" }}
      className="underline decoration-line-strong underline-offset-2 hover:text-text"
    >
      {children}
    </motion.button>
  );
}
