import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { PayScreen } from "../components/PayScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { isDeployed } from "../lib/client.ts";
import { browserWallet, extensionWallet, resetBrowserWallet, type Wallet } from "../lib/wallets.ts";

/** /pay: the customer's phone. Mobile first. */
export function PayPage() {
  const [useApp, setUseApp] = useState(false);
  const getWallet = useCallback(
    (): Promise<Wallet> => (useApp ? extensionWallet() : browserWallet("pay")),
    [useApp],
  );
  const flow = usePayFlow("pay", getWallet);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
      <header className="flex h-11 items-center justify-between px-2">
        <Link to="/" className="text-small font-semibold">
          SaySix
        </Link>
        <Link to="/till" className="text-small text-muted hover:text-text">
          Till
        </Link>
      </header>
      <div className="mt-2 flex min-h-[520px] flex-1 flex-col rounded-panel border border-line bg-surface-1">
        {isDeployed ? (
          <PayScreen
            view={flow.view}
            error={flow.error}
            onStart={flow.start}
            onApprove={flow.approve}
            onReject={flow.reject}
            onCancel={flow.cancel}
            onReset={flow.reset}
          />
        ) : (
          <p className="p-6 text-muted">The contract is not deployed yet.</p>
        )}
      </div>
      <div className="mt-3 px-2">
        <WalletBar
          wallet={flow.wallet}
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
