import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { TESTNET, toSaySixError, type SaySixError } from "@saysix/client";
import { PayScreen } from "../components/PayScreen.tsx";
import { TillScreen } from "../components/TillScreen.tsx";
import { ContractPane } from "../components/ContractPane.tsx";
import { Window } from "../components/Window.tsx";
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

  return (
    <section className="relative">
      <div className="page pb-20 pt-32 lg:pb-28 lg:pt-[136px]">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:gap-12">
          <motion.div {...enter(0)}>
            <h1 className="text-[44px] font-semibold leading-[1.04] tracking-[-0.04em] text-balance sm:text-display">
              Pay with six digits.
            </h1>
            <p className="mt-4 max-w-[520px] text-[19px] leading-7 tracking-[-0.01em] text-muted text-pretty sm:text-[21px] sm:leading-[30px]">
              No QR. No address. Nothing moves until you say yes.
            </p>
          </motion.div>
          <motion.div {...enter(0.08)} className="lg:pb-1.5">
            <p className="text-[15px] leading-6 text-muted text-pretty">
              Your phone shows a code. The till types it in with the amount. The money moves on Stellar only
              when you tap yes on your phone.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={goLive}
                disabled={mode !== "preview" || !isDeployed}
                className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-medium text-on-primary transition-colors duration-[160ms] ease-link hover:bg-white disabled:bg-white/[0.08] disabled:text-faint"
              >
                {mode === "starting"
                  ? "Making 2 test wallets…"
                  : mode === "live"
                    ? "Live below"
                    : "Try it live"}
              </button>
              <Link
                to="/till"
                className="inline-flex h-10 items-center rounded-full border border-line bg-white/[0.04] px-5 text-[14px] font-medium text-text transition-colors duration-[160ms] ease-link hover:bg-white/[0.08]"
              >
                Use two devices
              </Link>
            </div>
          </motion.div>
        </div>

        {startError && (
          <p role="alert" className="mt-6 text-small text-error">
            {startError.message} The preview keeps playing.
          </p>
        )}

        <motion.div {...enter(0.18, 24)} className="mt-12 lg:mt-14">
          <ProductWindow mode={mode} onLive={goLive} onPreview={() => setMode("preview")}>
            {mode === "live" && wallets.current ? (
              <LivePanes wallets={wallets.current} />
            ) : (
              <PreviewPanes onTouch={goLive} starting={mode === "starting"} />
            )}
          </ProductWindow>
        </motion.div>
      </div>
    </section>
  );
}

function ProductWindow({
  mode,
  onLive,
  onPreview,
  children,
}: {
  mode: Mode;
  onLive: () => void;
  onPreview: () => void;
  children: React.ReactNode;
}) {
  const live = mode === "live";
  return (
    <Window
      bar={
        <>
          <div
            className="flex shrink-0 items-center rounded-[9px] border border-line bg-black/30 p-[3px]"
            role="group"
            aria-label="Mode"
          >
            <SegButton active={!live} onClick={onPreview} disabled={mode === "starting"}>
              Preview
            </SegButton>
            <SegButton active={live} onClick={onLive} disabled={!isDeployed || mode === "starting"}>
              <span className={`size-1.5 rounded-full ${live ? "bg-paid" : "bg-faint"}`} aria-hidden="true" />
              Live on testnet
            </SegButton>
          </div>
          <p className="hidden min-w-0 truncate text-micro text-faint md:block" aria-live="polite">
            {mode === "starting"
              ? "Making two test wallets with Friendbot…"
              : live
                ? "Two test wallets made in this browser. Real testnet transactions."
                : "Made-up data. Nothing is sent. Click inside to go live."}
          </p>
          <a
            href={`https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`}
            target="_blank"
            rel="noreferrer"
            className="hidden shrink-0 items-center gap-1.5 rounded-[7px] px-2 py-1 font-mono text-micro text-muted transition-colors hover:bg-white/[0.05] hover:text-text sm:inline-flex"
          >
            {TESTNET.contractId.slice(0, 4)}…{TESTNET.contractId.slice(-4)}
            <span aria-hidden="true">↗</span>
          </a>
        </>
      }
    >
      {children}
    </Window>
  );
}

function SegButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || active}
      aria-pressed={active}
      className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] transition-colors duration-[160ms] ease-link disabled:cursor-default ${
        active
          ? "bg-white/[0.09] text-text shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]"
          : "text-muted hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

/** Three panes: the phone, the contract between them, and the till. */
function Panes({
  phone,
  contract,
  till,
}: {
  phone: React.ReactNode;
  contract: React.ReactNode;
  till: React.ReactNode;
}) {
  return (
    <div className="grid divide-y divide-line lg:h-[440px] lg:grid-cols-[300px_minmax(0,1fr)_420px] lg:divide-x lg:divide-y-0">
      <Pane label="Customer's phone" className="min-h-[400px] lg:min-h-0">
        {phone}
      </Pane>
      <Pane label="Soroban contract" className="bg-black/20">
        {contract}
      </Pane>
      <Pane label="Till at the counter" className="min-h-[360px] lg:min-h-0">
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
      aria-label="Preview of a payment. Choose Live on testnet to use it for real."
    >
      <div inert>
        <Panes
          phone={<PayScreen view={f.pay} lit={f.payLit} preview previewSeconds={f.seconds} header={false} />}
          contract={<ContractPane pay={f.pay} till={f.till} tillCode={f.tillCode} live={false} />}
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
      contract={<ContractPane pay={pay.view} till={till.view} tillCode={till.code} live />}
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
