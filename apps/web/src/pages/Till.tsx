import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { SaySixError, formatAmount, parseTillParams } from "@saysix/client";
import { AppNav, NavPill } from "../components/AppNav.tsx";
import { CurrencyPicker } from "../components/CurrencyPicker.tsx";
import { TillScreen } from "../components/TillScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { WalletStep, useReadyHold } from "../components/wallet/WalletStep.tsx";
import { useWalletSetup } from "../components/wallet/useWalletSetup.ts";
import { BarTag, Window } from "../components/Window.tsx";
import { useTillFlow } from "../flows/useTillFlow.ts";
import { isDeployed, type Currency } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { pageStagger, pageVariants, stepTransition, stepVariants } from "../lib/motion.ts";
import type { Wallet } from "../lib/wallets.ts";

/** /till: the merchant's laptop or tablet. Accepts ?amount=5&label=Kopi+SaySix&ref=42. */
export function TillPage() {
  const [params] = useSearchParams();
  const prefill = useMemo(() => parseTillParams(params), [params]);
  const [currency, setCurrency] = useState<Currency>("USDC");
  const wallets = useWalletSetup("till", currency);
  const holding = useReadyHold(wallets.setup);
  const ready = wallets.wallet !== null && !holding ? wallets.wallet : null;
  const getWallet = useCallback(
    (): Promise<Wallet> => (ready ? Promise.resolve(ready) : Promise.reject(new SaySixError("Network"))),
    [ready],
  );
  const flow = useTillFlow(
    "till",
    {
      ...(prefill.amount !== null ? { amount: formatAmount(prefill.amount) } : {}),
      ...(prefill.label !== null ? { label: prefill.label } : {}),
      ...(prefill.reference !== null ? { reference: prefill.reference } : {}),
    },
    getWallet,
    currency,
  );
  const reduced = useReducedMotion();
  const item = pageVariants(reduced);
  const stepProps = {
    variants: stepVariants(reduced),
    initial: "initial",
    animate: "animate",
    exit: "exit",
    transition: stepTransition(reduced),
  } as const;

  return (
    <motion.main
      variants={pageStagger(reduced)}
      initial="initial"
      animate="animate"
      className="mx-auto flex min-h-dvh w-full max-w-[960px] flex-col px-4 pb-8 pt-3 sm:px-8"
    >
      <motion.div variants={item}>
        <AppNav>
          <NavPill to="/pay">Open the phone</NavPill>
        </AppNav>
      </motion.div>
      <motion.div
        variants={item}
        className="mt-12 flex flex-col gap-3 sm:mt-16 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em]">Till</h1>
          <p className="mt-2 text-[15px] text-muted">
            Type the customer's six digits and the amount, then charge.
          </p>
        </div>
        <p className="text-small text-faint">
          Customer opens{" "}
          <span className="font-mono text-muted">
            {typeof window !== "undefined" ? window.location.host : ""}/pay
          </span>
        </p>
      </motion.div>
      {prefill.rejected.length > 0 && (
        <motion.p variants={item} role="status" className="mt-3 text-small text-muted">
          Ignored a link value that was not valid: {prefill.rejected.join(", ")}.
        </motion.p>
      )}
      <motion.div variants={item} className="mt-6">
        <Window
          bar={
            <>
              <span className="text-small font-medium">New sale</span>
              <BarTag>testnet</BarTag>
            </>
          }
        >
          <div className="flex min-h-[440px] flex-col">
            {isDeployed ? (
              <AnimatePresence mode="wait" initial={false}>
                {ready ? (
                  <motion.div key="sale" className="flex flex-1 flex-col" {...stepProps}>
                    <TillScreen
                      view={flow.view}
                      error={flow.error}
                      code={flow.code}
                      onCode={flow.setCode}
                      amount={flow.amount}
                      onAmount={flow.setAmount}
                      label={flow.label}
                      onLabel={flow.setLabel}
                      canCharge={flow.canCharge}
                      onCharge={flow.charge}
                      onNewSale={flow.newSale}
                      listen
                      header={false}
                      currency={currency}
                      formExtra={
                        flow.view.step === "form" ? (
                          <CurrencyPicker value={currency} onChange={setCurrency} label="Charge in" />
                        ) : undefined
                      }
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="wallet"
                    className="flex flex-1 flex-col items-center justify-center p-6"
                    {...stepProps}
                  >
                    <div className="w-full max-w-[420px]">
                      <WalletStep slot="till" api={wallets} currency={currency} holding={holding} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            ) : (
              <p className="p-6 text-muted">The contract is not deployed yet.</p>
            )}
          </div>
          <div className="border-t border-line-soft px-6 py-3">
            <WalletBar
              wallet={wallets.wallet ?? flow.wallet}
              currency={currency}
              onReset={
                wallets.setup.status !== "choose" && flow.view.step === "form"
                  ? () => {
                      flow.newSale();
                      wallets.reset();
                    }
                  : undefined
              }
            />
          </div>
        </Window>
      </motion.div>
    </motion.main>
  );
}
