import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { TESTNET, toSaySixError, type SaySixError } from "@saysix/client";
import { PayScreen } from "../components/PayScreen.tsx";
import { TillScreen } from "../components/TillScreen.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { useTillFlow } from "../flows/useTillFlow.ts";
import { isDeployed } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { browserWallet, type Wallet } from "../lib/wallets.ts";
import { PREVIEW_LENGTH, previewFrame } from "./previewScript.ts";

type Mode = "preview" | "starting" | "live";

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

export function Hero() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>("preview");
  const [startError, setStartError] = useState<SaySixError | null>(null);
  const wallets = useRef<Promise<[Wallet, Wallet]> | null>(null);

  const goLive = useCallback(() => {
    if (mode !== "preview" || !isDeployed) return;
    setMode("starting");
    setStartError(null);
    wallets.current = Promise.all([browserWallet("hero-pay"), browserWallet("hero-till")]);
    wallets.current.then(
      () => setMode("live"),
      (e: unknown) => {
        wallets.current = null;
        setStartError(toSaySixError(e));
        setMode("preview");
      },
    );
  }, [mode]);

  const enter = (delay: number, y = 12) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: EASE },
        };

  const live = mode === "live";
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px]">
        <div className="hero-grid absolute inset-0" />
        <div className="hero-backdrop absolute inset-0" />
      </div>
      <div className="page pb-20 pt-36 lg:pb-28 lg:pt-[184px]">
        <motion.div {...enter(0)} className="mx-auto flex max-w-[1040px] flex-col items-center text-center">
          <h1 className="text-[56px] font-semibold leading-[0.98] tracking-[-0.045em] text-balance sm:text-[84px] lg:text-[112px]">
            Pay with six digits.
          </h1>
          <p className="mt-7 max-w-[520px] text-[17px] leading-7 tracking-[-0.01em] text-muted text-balance sm:text-[19px] sm:leading-[30px]">
            No QR. No address. Nothing moves until you say yes.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={goLive}
              disabled={mode !== "preview" || !isDeployed}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-medium text-on-primary transition-colors duration-[160ms] ease-link hover:bg-white disabled:bg-white/[0.08] disabled:text-muted"
            >
              {live && <span className="size-1.5 rounded-full bg-paid" aria-hidden="true" />}
              {mode === "starting" ? "Making 2 test wallets…" : live ? "Live on testnet" : "Try it live"}
            </button>
            <Link
              to="/till"
              className="inline-flex h-11 items-center rounded-full border border-line bg-white/[0.04] px-6 text-[15px] font-medium text-text transition-colors duration-[160ms] ease-link hover:bg-white/[0.08]"
            >
              Use two devices
            </Link>
          </div>
          {startError && (
            <p role="alert" className="mt-5 text-small text-error">
              {startError.message} The preview keeps playing.
            </p>
          )}
        </motion.div>

        <motion.div {...enter(0.15, 24)} className="mx-auto mt-20 max-w-[920px] lg:mt-24">
          <div className="relative overflow-hidden rounded-[16px] border border-white/[0.09] bg-surface-1 before:pointer-events-none before:absolute before:inset-x-12 before:top-0 before:z-10 before:h-px before:bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.22),transparent)] shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_32px_64px_-32px_rgb(0_0_0/0.9)]">
            {live && wallets.current ? (
              <LivePanes wallets={wallets.current} />
            ) : (
              <PreviewPanes onTouch={goLive} starting={mode === "starting"} />
            )}
          </div>
          <p className="mt-4 text-center text-micro text-faint" aria-live="polite">
            {mode === "starting" ? (
              "Making two test wallets with Friendbot…"
            ) : live ? (
              <>
                Real testnet transactions from two test wallets made in this browser.{" "}
                <a
                  href={`https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted underline decoration-white/20 underline-offset-4 hover:text-text"
                >
                  View the contract
                </a>
                {" · "}
                <button
                  type="button"
                  onClick={() => setMode("preview")}
                  className="text-muted underline decoration-white/20 underline-offset-4 hover:text-text"
                >
                  Back to preview
                </button>
              </>
            ) : (
              "Preview with made-up data. Press Try it live for real testnet transactions."
            )}
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/** Two panes: the customer's phone and the till at the counter. */
function Panes({ phone, till }: { phone: React.ReactNode; till: React.ReactNode }) {
  return (
    <div className="grid divide-y divide-line md:h-[420px] md:grid-cols-[320px_minmax(0,1fr)] md:divide-x md:divide-y-0">
      <Pane label="Phone" className="min-h-[400px] md:min-h-0">
        {phone}
      </Pane>
      <Pane label="Till" className="min-h-[360px] md:min-h-0">
        {till}
      </Pane>
    </div>
  );
}

function Pane({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <p className="px-5 pt-4 text-micro font-medium text-faint">{label}</p>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

function PreviewPanes({ onTouch, starting }: { onTouch: () => void; starting: boolean }) {
  const reduced = useReducedMotion();
  const [t, setT] = useState(reduced ? 8000 : 0);
  useEffect(() => {
    if (reduced) {
      setT(8000);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const loop = () => {
      setT((performance.now() - start) % PREVIEW_LENGTH);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);
  const f = previewFrame(t);
  return (
    <div
      onPointerDown={starting ? undefined : onTouch}
      className={`relative transition-opacity ${starting ? "opacity-50" : "cursor-pointer"}`}
      aria-label="Preview of a payment. Press Try it live to use it for real."
    >
      <div inert>
        <Panes
          phone={<PayScreen view={f.pay} lit={f.payLit} preview previewSeconds={f.seconds} header={false} />}
          till={
            <TillScreen
              view={f.till}
              code={f.tillCode}
              amount="5"
              label="SaySix Coffee"
              canCharge={f.tillCode.length === 6}
              compact
              preview
              previewSeconds={f.seconds}
              header={false}
            />
          }
        />
      </div>
    </div>
  );
}

function LivePanes({ wallets }: { wallets: Promise<[Wallet, Wallet]> }) {
  const getPay = useCallback(() => wallets.then((w) => w[0]), [wallets]);
  const getTill = useCallback(() => wallets.then((w) => w[1]), [wallets]);
  const pay = usePayFlow("hero-pay", getPay);
  const till = useTillFlow("hero-till", {}, getTill);
  return (
    <Panes
      phone={
        <PayScreen
          view={pay.view}
          error={pay.error}
          onStart={pay.start}
          onApprove={pay.approve}
          onReject={pay.reject}
          onCancel={pay.cancel}
          onReset={pay.reset}
          header={false}
        />
      }
      till={
        <TillScreen
          view={till.view}
          error={till.error}
          code={till.code}
          onCode={till.setCode}
          amount={till.amount}
          onAmount={till.setAmount}
          label={till.label}
          onLabel={till.setLabel}
          canCharge={till.canCharge}
          onCharge={till.charge}
          onNewSale={till.newSale}
          listen
          compact
          header={false}
        />
      }
    />
  );
}
