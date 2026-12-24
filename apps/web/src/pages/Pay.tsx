import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { AppNav, NavPill } from "../components/AppNav.tsx";
import { CurrencyPicker } from "../components/CurrencyPicker.tsx";
import { PayScreen } from "../components/PayScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { BarTag, Window } from "../components/Window.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { isDeployed, type Currency } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { collapseVariants, pageStagger, pageVariants } from "../lib/motion.ts";
import {
  browserWallet,
  extensionWallet,
  passkeyWallet,
  resetBrowserWallet,
  resetPasskeyWallet,
  type Wallet,
} from "../lib/wallets.ts";

type WalletChoice = "browser" | "app" | "passkey";

/** /pay: the customer's phone. Mobile first. */
export function PayPage() {
  const [choice, setChoice] = useState<WalletChoice>("browser");
  const [currency, setCurrency] = useState<Currency>("USDC");
  const getWallet = useCallback(
    (): Promise<Wallet> =>
      choice === "app"
        ? extensionWallet()
        : choice === "passkey"
          ? passkeyWallet(currency)
          : browserWallet("pay", currency),
    [choice, currency],
  );
  const flow = usePayFlow("pay", getWallet, currency);
  const reduced = useReducedMotion();
  const item = pageVariants(reduced);
  // What the next press of Show my code will ask for, while no wallet is in use yet.
  const hint = flow.wallet ? null : choice === "app" ? "app" : choice === "passkey" ? "passkey" : null;

  return (
    <motion.main
      variants={pageStagger(reduced)}
      initial="initial"
      animate="animate"
      className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"
    >
      <motion.div variants={item}>
        <AppNav>
          <NavPill to="/till">Open the till</NavPill>
        </AppNav>
      </motion.div>
      <motion.div variants={item} className="mt-3 flex min-h-[540px] flex-1 flex-col">
        <Window
          className="min-h-[540px] flex-1"
          bar={
            <>
              <span className="text-small font-medium">Pay</span>
              <BarTag>testnet</BarTag>
            </>
          }
        >
          {isDeployed ? (
            <PayScreen
              view={flow.view}
              error={flow.error}
              onStart={flow.start}
              onStartRemote={flow.startRemote}
              onNewCode={flow.newCode}
              onApprove={flow.approve}
              onReject={flow.reject}
              onCancel={flow.cancel}
              onReset={flow.reset}
              header={false}
              currency={currency}
              startExtra={
                <CurrencyPicker
                  value={currency}
                  onChange={setCurrency}
                  label="Pay in"
                  disabled={flow.view.step !== "start"}
                />
              }
            />
          ) : (
            <p className="p-6 text-muted">The contract is not deployed yet.</p>
          )}
        </Window>
      </motion.div>
      <motion.div variants={item} className="mt-3 px-2">
        <WalletBar
          wallet={flow.wallet}
          currency={currency}
          onReset={
            flow.view.step === "start" || flow.view.step === "ended"
              ? () => {
                  if (flow.wallet?.kind === "passkey") resetPasskeyWallet();
                  else resetBrowserWallet("pay");
                  window.location.reload();
                }
              : undefined
          }
          onConnect={choice === "app" ? undefined : () => setChoice("app")}
          onPasskey={choice === "passkey" ? undefined : () => setChoice("passkey")}
        />
        <AnimatePresence initial={false} mode="wait">
          {hint && (
            <motion.div
              key={hint}
              variants={collapseVariants(reduced)}
              initial="initial"
              animate="animate"
              exit="exit"
              className="overflow-hidden"
            >
              {hint === "app" ? (
                <p className="mt-1 text-micro text-faint">
                  Your wallet app will open when you press Show my code. It must be set to testnet.
                </p>
              ) : (
                <p className="mt-1 text-micro text-faint">
                  Your device will ask for your fingerprint, face or screen lock when you press Show my code.
                  The first time, it makes a passkey and a wallet contract on testnet.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.main>
  );
}
