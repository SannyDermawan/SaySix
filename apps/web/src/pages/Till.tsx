import { useCallback, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { formatAmount, parseTillParams } from "@saysix/client";
import { TillScreen } from "../components/TillScreen.tsx";
import { WalletBar } from "../components/WalletBar.tsx";
import { useTillFlow } from "../flows/useTillFlow.ts";
import { isDeployed } from "../lib/client.ts";
import { browserWallet, extensionWallet, resetBrowserWallet, type Wallet } from "../lib/wallets.ts";

/** /till: the merchant's laptop or tablet. Accepts ?amount=5&label=Kopi+SaySix&ref=42. */
export function TillPage() {
  const [params] = useSearchParams();
  const prefill = useMemo(() => parseTillParams(params), [params]);
  const [useApp, setUseApp] = useState(false);
  const getWallet = useCallback(
    (): Promise<Wallet> => (useApp ? extensionWallet() : browserWallet("till")),
    [useApp],
  );
  const flow = useTillFlow(
    "till",
    {
      ...(prefill.amount !== null ? { amount: formatAmount(prefill.amount) } : {}),
      ...(prefill.label !== null ? { label: prefill.label } : {}),
      ...(prefill.reference !== null ? { reference: prefill.reference } : {}),
    },
    getWallet,
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[920px] flex-col px-4 pb-6 pt-3 sm:px-8">
      <header className="flex h-12 items-center justify-between">
        <Link to="/" className="text-small font-semibold">
          SaySix
        </Link>
        <span className="text-small text-muted">
          Customer's phone:{" "}
          <Link to="/pay" className="font-mono text-text underline decoration-line-strong underline-offset-2">
            {typeof window !== "undefined" ? window.location.host : ""}/pay
          </Link>
        </span>
      </header>
      {prefill.rejected.length > 0 && (
        <p role="status" className="mt-2 text-small text-muted">
          Ignored a link value that was not valid: {prefill.rejected.join(", ")}.
        </p>
      )}
      <div className="my-auto py-6">
        <div className="flex min-h-[420px] flex-col rounded-panel border border-line bg-surface-1">
          {isDeployed ? (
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
            />
          ) : (
            <p className="p-6 text-muted">The contract is not deployed yet.</p>
          )}
        </div>
        <div className="mt-3">
          <WalletBar
            wallet={flow.wallet}
            onReset={
              flow.view.step === "form"
                ? () => {
                    resetBrowserWallet("till");
                    window.location.reload();
                  }
                : undefined
            }
            onConnect={useApp ? undefined : () => setUseApp(true)}
          />
        </div>
      </div>
    </main>
  );
}
