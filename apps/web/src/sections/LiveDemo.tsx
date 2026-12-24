import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SectionHead } from "../components/SectionHead.tsx";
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

export const GO_LIVE_EVENT = "saysix:go-live";

export function LiveDemo() {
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

  useEffect(() => {
    window.addEventListener(GO_LIVE_EVENT, goLive);
    return () => window.removeEventListener(GO_LIVE_EVENT, goLive);
  }, [goLive]);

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
    <section id="try" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="live demo / stellar testnet"
        title="Buy a coffee,"
        accent="for real."
        lead="Two test wallets, the real contract, one payment. Touch the preview and it turns live."
      >
        <div className="mt-6 flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={goLive}
            disabled={mode !== "preview" || !isDeployed}
            className="btn-accent inline-flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-medium disabled:cursor-default"
          >
            {live && <span className="size-1.5 rounded-full bg-paid" aria-hidden="true" />}
            {mode === "starting" ? "Making 2 test wallets…" : live ? "Live on testnet" : "Start on testnet"}
          </button>
          <Link
            to="/till"
            className="btn-ghost inline-flex h-10 items-center rounded-full px-5 text-[14px] font-medium"
          >
            Use two devices
          </Link>
        </div>
      </SectionHead>
      {startError && (
        <p role="alert" className="mt-5 text-small text-error">
          {startError.message} The preview keeps playing.
        </p>
      )}
      <motion.div {...enter(0.1, 16)} className="mt-10">
        <div className="glass relative overflow-hidden rounded-[24px]">
          {live && wallets.current ? (
            <LivePanes wallets={wallets.current} />
          ) : (
            <PreviewPanes onTouch={goLive} starting={mode === "starting"} />
          )}
        </div>
        <p className="mt-4 font-mono text-[11.5px] text-faint" aria-live="polite">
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
            "Preview with made-up data. Press Start on testnet for real testnet transactions."
          )}
        </p>
      </motion.div>
    </section>
  );
}

/** The customer's phone and the till, joined only by the contract. */
function Panes({ phone, till }: { phone: React.ReactNode; till: React.ReactNode }) {
  return (
    <div className="grid gap-6 p-4 sm:p-6 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_132px_minmax(0,1fr)] lg:gap-0 lg:p-8">
      <div className="mx-auto w-full max-w-[340px] rounded-[40px] bg-[#1a1b1d] p-[9px] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9),inset_0_0_0_1.5px_#3a3b3f]">
        <div className="relative flex h-[480px] flex-col overflow-hidden rounded-[32px] bg-[#0b0b0c] pt-9">
          <span
            className="absolute left-1/2 top-2.5 h-[22px] w-[76px] -translate-x-1/2 rounded-full bg-black"
            aria-hidden="true"
          />
          <p className="sr-only">Phone</p>
          {phone}
        </div>
      </div>
      <Wire />
      <div className="flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/[0.09] bg-surface-2 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)] md:h-[498px] lg:self-center">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="flex items-center gap-2 text-micro font-medium text-muted">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            Till
          </span>
          <span className="font-mono text-micro text-faint">SaySix Coffee</span>
        </div>
        <div className="flex min-h-[360px] flex-1 flex-col">{till}</div>
      </div>
    </div>
  );
}

/** The only link between the two: the Soroban contract on testnet. */
function Wire() {
  return (
    <div className="hidden flex-col items-center justify-center gap-3 px-3 lg:flex" aria-hidden="true">
      <div className="h-px w-full bg-[repeating-linear-gradient(90deg,var(--color-accent)_0_4px,transparent_4px_9px)] opacity-60" />
      <div className="rounded-[10px] border border-accent/30 bg-accent/[0.08] px-2.5 py-2 text-center">
        <p className="text-[11px] font-medium leading-4 text-accent">Contract</p>
        <p className="text-[10px] leading-4 text-muted">on testnet</p>
      </div>
      <div className="h-px w-full bg-[repeating-linear-gradient(90deg,var(--color-accent)_0_4px,transparent_4px_9px)] opacity-60" />
      <p className="max-w-[110px] text-center text-[10px] leading-[14px] text-faint">
        No direct link between the two
      </p>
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
      aria-label="Preview of a payment. Press Start on testnet to use it for real."
    >
      <div inert>
        <Panes
          phone={
            <PayScreen
              view={f.pay}
              lit={f.payLit}
              preview
              previewSeconds={f.seconds}
              previewPick={f.payPick}
              header={false}
            />
          }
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
          onNewCode={pay.newCode}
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
