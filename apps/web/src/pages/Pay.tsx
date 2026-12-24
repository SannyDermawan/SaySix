import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { SaySixError } from "@saysix/client";

import { AppNav, NavPill } from "../components/AppNav.tsx";
import { CurrencyPicker } from "../components/CurrencyPicker.tsx";
import { PayScreen } from "../components/PayScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { WalletStep, useReadyHold } from "../components/wallet/WalletStep.tsx";
import { useWalletSetup } from "../components/wallet/useWalletSetup.ts";
import { BarTag, Window } from "../components/Window.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { isDeployed, type Currency } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { pageStagger, pageVariants } from "../lib/motion.ts";
import type { Wallet } from "../lib/wallets.ts";

/** /pay: the customer's phone. Mobile first. Pick a wallet, then pay with it. */
export function PayPage() {
  const [currency, setCurrency] = useState<Currency>("USDC");
  const wallets = useWalletSetup("pay", currency);
  const holding = useReadyHold(wallets.setup);
  const ready = wallets.wallet !== null && !holding ? wallets.wallet : null;
  const getWallet = useCallback(
    (): Promise<Wallet> => (ready ? Promise.resolve(ready) : Promise.reject(new SaySixError("Network"))),
    [ready],
  );
  const flow = usePayFlow("pay", getWallet, currency);
  const reduced = useReducedMotion();
  const item = pageVariants(reduced);
  const atStart = flow.view.step === "start";

  // Back at the start after a code (paid, closed or reset): check the balance again,
  // so a demo wallet that ran low is topped up before the next payment.
  const { refresh } = wallets;
  const wasAtStart = useRef(true);
  useEffect(() => {
    if (atStart && !wasAtStart.current) refresh();
    wasAtStart.current = atStart;
  }, [atStart, refresh]);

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
              onStart={ready ? flow.start : undefined}
              onStartRemote={ready ? flow.startRemote : undefined}
              onNewCode={flow.newCode}
              onApprove={flow.approve}
              onReject={flow.reject}
              onCancel={flow.cancel}
              onReset={flow.reset}
              header={false}
              currency={currency}
              startExtra={
                <>
                  <CurrencyPicker
                    value={currency}
                    onChange={setCurrency}
                    label="Pay in"
                    disabled={
                      !atStart || wallets.setup.status === "working" || wallets.setup.status === "checking"
                    }
                  />
                  <WalletStep
                    slot="pay"
                    api={wallets}
                    currency={currency}
                    onCurrency={setCurrency}
                    holding={holding}
                  />
                </>
              }
            />
          ) : (
            <p className="p-6 text-muted">The contract is not deployed yet.</p>
          )}
        </Window>
      </motion.div>
      <motion.div variants={item} className="mt-3 px-2">
        <WalletBar
          wallet={wallets.wallet ?? flow.wallet}
          currency={currency}
          onReset={
            wallets.setup.status !== "choose" && (atStart || flow.view.step === "ended")
              ? () => {
                  flow.reset();
                  wallets.reset();
                }
              : undefined
          }
        />
      </motion.div>
    </motion.main>
  );
}
