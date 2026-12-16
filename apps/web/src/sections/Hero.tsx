import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toSaySixError, type SaySixError } from "@saysix/client";
import { PayScreen } from "../components/PayScreen.tsx";
import { TillScreen } from "../components/TillScreen.tsx";
import { PhoneFrame, Tilt, TillFrame } from "../components/Devices.tsx";
import { Button } from "../components/Button.tsx";
import { usePayFlow } from "../flows/usePayFlow.ts";
import { useTillFlow } from "../flows/useTillFlow.ts";
import { isDeployed } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { browserWallet, type Wallet } from "../lib/wallets.ts";
import { PREVIEW_LENGTH, previewFrame } from "./previewScript.ts";

type Mode = "preview" | "starting" | "live";

export function Hero() {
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

  return (
    <section className="relative mx-auto grid max-w-content items-center gap-12 px-5 pb-24 pt-16 sm:px-8 lg:min-h-[calc(100dvh-64px)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-8 lg:pb-16 lg:pt-6">
      <div className="max-w-[540px]">
        <h1 className="text-h1-sm text-balance sm:text-h1">Pay with six digits.</h1>
        <p className="mt-5 text-[18px] leading-7 text-muted text-pretty">
          No QR. No address. Nothing moves until you say yes.
        </p>
        <p className="mt-5 max-w-[460px] text-body text-muted text-pretty">
          Your phone shows a code. You read it out. The till charges it, and your phone asks you to approve.
          The money moves on Stellar only when you tap yes.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {mode === "live" ? (
            <span className="text-small text-muted">
              Try it: show a code on the phone, type it on the till.
            </span>
          ) : (
            <Button size="lg" onClick={goLive} disabled={mode === "starting" || !isDeployed}>
              {mode === "starting" ? "Making 2 testnet wallets…" : "Try it live"}
            </Button>
          )}
          <Link
            to="/till"
            className="inline-flex h-12 items-center rounded-button px-4 text-body text-muted transition-colors duration-[150ms] hover:bg-white/[0.06] hover:text-text"
          >
            Open the till on another device
          </Link>
        </div>
        {startError && (
          <p role="alert" className="mt-4 text-small text-error">
            {startError.message} The preview keeps playing.
          </p>
        )}
        {!isDeployed && (
          <p className="mt-4 text-small text-faint">Live mode turns on once the contract is deployed.</p>
        )}
      </div>

      {mode === "live" && wallets.current ? (
        <LiveDevices wallets={wallets.current} />
      ) : (
        <PreviewDevices onTouch={goLive} starting={mode === "starting"} />
      )}
    </section>
  );
}

function ModeBadge({ live }: { live: boolean }) {
  return (
    <div className="flex items-center gap-2 text-micro" aria-live="polite">
      <span className={`size-1.5 rounded-full ${live ? "bg-paid" : "bg-muted"}`} aria-hidden="true" />
      <span className={live ? "text-text" : "text-muted"}>{live ? "Live on testnet" : "Preview"}</span>
      {!live && <span className="text-faint">· made-up data, nothing is sent</span>}
      {live && <span className="text-faint">· two test wallets made in this browser</span>}
    </div>
  );
}

function DeviceStage({
  phone,
  till,
  badge,
}: {
  phone: React.ReactNode;
  till: React.ReactNode;
  badge: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Phone first on small screens, the till stacks under it; side by side from sm up. */}
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-end sm:justify-center sm:gap-6">
        <Tilt className="order-2 w-full max-w-[420px] shrink-0 sm:order-none sm:w-auto sm:max-w-none">
          <TillFrame className="w-full sm:w-[min(52vw,400px)]">
            <div className="h-[330px]">{till}</div>
          </TillFrame>
        </Tilt>
        <Tilt className="relative z-10 order-1 shrink-0 sm:order-none">
          <PhoneFrame className="h-[560px] w-[min(82vw,264px)]">{phone}</PhoneFrame>
        </Tilt>
      </div>
      <div className="flex justify-center">{badge}</div>
    </div>
  );
}

function PreviewDevices({ onTouch, starting }: { onTouch: () => void; starting: boolean }) {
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
      className={`relative ${starting ? "opacity-60" : "cursor-pointer"}`}
      aria-label="Preview of a payment. Press Try it live to use it for real."
    >
      <div inert>
        <DeviceStage
          phone={<PayScreen view={f.pay} lit={f.payLit} preview previewSeconds={f.seconds} />}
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
            />
          }
          badge={<span />}
        />
      </div>
      <div className="mt-6 flex justify-center">
        <ModeBadge live={false} />
      </div>
    </div>
  );
}

function LiveDevices({ wallets }: { wallets: Promise<[Wallet, Wallet]> }) {
  const getPay = useCallback(() => wallets.then((w) => w[0]), [wallets]);
  const getTill = useCallback(() => wallets.then((w) => w[1]), [wallets]);
  const pay = usePayFlow("hero-pay", getPay);
  const till = useTillFlow("hero-till", {}, getTill);
  return (
    <DeviceStage
      phone={
        <PayScreen
          view={pay.view}
          error={pay.error}
          onStart={pay.start}
          onApprove={pay.approve}
          onReject={pay.reject}
          onCancel={pay.cancel}
          onReset={pay.reset}
        />
      }
      till={
        <div data-no-tilt className="h-full">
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
          />
        </div>
      }
      badge={<ModeBadge live />}
    />
  );
}
