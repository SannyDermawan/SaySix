import { useCallback, useState } from "react";

import { AppNav, NavPill } from "../components/AppNav.tsx";
import { CurrencyPicker } from "../components/CurrencyPicker.tsx";
import { PayScreen } from "../components/PayScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { BarTag, Window } from "../components/Window.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { isDeployed, type Currency } from "../lib/client.ts";
import { browserWallet, extensionWallet, resetBrowserWallet, type Wallet } from "../lib/wallets.ts";

/** /pay: the customer's phone. Mobile first. */
export function PayPage() {
  const [useApp, setUseApp] = useState(false);
  const [currency, setCurrency] = useState<Currency>("USDC");
  const getWallet = useCallback(
    (): Promise<Wallet> => (useApp ? extensionWallet() : browserWallet("pay", currency)),
    [useApp, currency],
  );
  const flow = usePayFlow("pay", getWallet, currency);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
      <AppNav>
        <NavPill to="/till">Open the till</NavPill>
      </AppNav>
      <Window
        className="mt-3 min-h-[540px] flex-1"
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
      <div className="mt-3 px-2">
        <WalletBar
          wallet={flow.wallet}
          currency={currency}
          onReset={
            flow.view.step === "start" || flow.view.step === "ended"
              ? () => {
                  resetBrowserWallet("pay");
                  window.location.reload();
                }
              : undefined
          }
          onConnect={useApp ? undefined : () => setUseApp(true)}
        />
        {useApp && !flow.wallet && (
          <p className="mt-1 text-micro text-faint">
            Your wallet app will open when you press Show my code. It must be set to testnet.
          </p>
        )}
      </div>
    </main>
  );
}
