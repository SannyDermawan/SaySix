import { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Currency } from "../../lib/client.ts";
import { useReducedMotion } from "../../lib/clock.ts";
import { DUR, EASE_OUT, pressable } from "../../lib/motion.ts";
import { Button } from "../Button.tsx";
import { AutoHeight } from "../pay/motionBits.tsx";
import { FAILURE, SetupLoader, stepLabels, type LoaderState } from "./SetupLoader.tsx";
import type { WalletSetup, WalletSetupApi } from "./useWalletSetup.ts";

/** How long a just-readied wallet keeps its ticked list and balance on screen before paying opens. */
const READY_HOLD_MS = 1400;

/**
 * True while a wallet that was just made shows its finished loader, so the real
 * balance is seen before the buttons replace it. A remembered wallet skips it.
 */
export function useReadyHold(setup: WalletSetup): boolean {
  const fresh = setup.status === "ready" && setup.fresh;
  const [holding, setHolding] = useState(false);
  useEffect(() => {
    if (!fresh) {
      setHolding(false);
      return;
    }
    setHolding(true);
    const id = setTimeout(() => setHolding(false), READY_HOLD_MS);
    return () => clearTimeout(id);
  }, [fresh, setup]);
  return holding;
}

function loaderTitle(slot: "pay" | "till", setup: WalletSetup): string {
  if (setup.status === "failed") return FAILURE[setup.reason].title;
  if (setup.status === "ready") return slot === "till" ? "Your till wallet is ready" : "Your wallet is ready";
  const kind = setup.status === "working" ? setup.kind : "browser";
  if (kind === "passkey") return "Setting up your passkey wallet";
  if (kind === "extension") return "Adding test XLM to your wallet";
  return slot === "till" ? "Getting your till wallet ready" : "Getting your demo wallet ready";
}

/**
 * The wallet step on /pay and /till: the choices, then the loader, a failure with
 * Try again, or a wallet app's top-up offer. Each state swaps in place, and the box
 * follows the new height smoothly.
 */
export function WalletStep({
  slot,
  api,
  currency,
  onCurrency,
  holding,
  tab,
}: {
  slot: "pay" | "till";
  api: WalletSetupApi;
  currency: Currency;
  /** Switch the page's currency, offered when test USDC can't be had. */
  onCurrency?: (c: Currency) => void;
  /** Keep showing the finished loader (see useReadyHold). */
  holding: boolean;
  tab?: number;
}) {
  const reduced = useReducedMotion();
  const { setup } = api;
  const labels = stepLabels(slot, setup.status === "choose" ? "browser" : setup.kind);

  let key: string;
  let body: ReactNode;
  if (setup.status === "choose") {
    key = "choose";
    body = <WalletChoice slot={slot} api={api} tab={tab} />;
  } else if (setup.status === "checking") {
    key = "checking";
    body = (
      <p role="status" className="flex items-center gap-2 py-3 text-small text-muted">
        <Dots reduced={reduced} />
        {setup.kind === "extension" ? "Waiting for your wallet app…" : "Checking your wallet on testnet…"}
      </p>
    );
  } else if (setup.status === "empty") {
    key = "empty";
    body = <EmptyWallet api={api} currency={currency} onCurrency={onCurrency} tab={tab} />;
  } else if (setup.status === "ready" && !holding) {
    key = "none";
    body = null;
  } else {
    key = "loader";
    const state: LoaderState =
      setup.status === "working"
        ? { phase: "working", progress: setup.progress, done: setup.done, since: setup.since }
        : setup.status === "failed"
          ? { phase: "failed", step: setup.step, done: setup.done }
          : { phase: "ready", balance: setup.status === "ready" ? setup.balance : null };
    body = (
      <>
        <SetupLoader state={state} labels={labels} title={loaderTitle(slot, setup)} currency={currency} />
        <AnimatePresence initial={false}>
          {setup.status === "failed" && (
            <motion.div
              key="failed"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0.12 : DUR.quick, ease: EASE_OUT }}
            >
              <p role="alert" className="mt-3 text-small text-muted">
                {FAILURE[setup.reason].body}
              </p>
              <Button size="lg" className="mt-3 w-full" onClick={api.retry} tabIndex={tab}>
                Try again
              </Button>
              {setup.reason === "usdc" && currency === "USDC" && onCurrency && (
                <Button
                  variant="secondary"
                  size="lg"
                  className="mt-2 w-full"
                  onClick={() => onCurrency("XLM")}
                  tabIndex={tab}
                >
                  Pay in XLM instead
                </Button>
              )}
              <TextButton onClick={api.reset} tab={tab}>
                Pick another wallet
              </TextButton>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <AutoHeight reduced={reduced}>
      <AnimatePresence mode="wait" initial={false}>
        {body && (
          <motion.div
            key={key}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: reduced ? 0.12 : DUR.quick, ease: EASE_OUT }}
          >
            {body}
          </motion.div>
        )}
      </AnimatePresence>
    </AutoHeight>
  );
}

/** The ways to get a wallet. Never "create wallet": SaySix pays with the wallet you have. */
function WalletChoice({ slot, api, tab }: { slot: "pay" | "till"; api: WalletSetupApi; tab?: number }) {
  const error = api.setup.status === "choose" ? api.setup.error : undefined;
  return (
    <div>
      {slot === "till" ? (
        <>
          <p className="text-small font-medium">Where the money arrives</p>
          <p className="mt-1 text-small text-muted">
            This is where the money arrives, and it signs each charge.
          </p>
        </>
      ) : (
        <p className="text-small text-muted">Choose a wallet to pay with.</p>
      )}
      <div className="mt-3 flex flex-col gap-2">
        <ChoiceRow
          title="Connect wallet"
          note="A Stellar wallet app you already have, set to testnet."
          onClick={api.connect}
          tab={tab}
        />
        <ChoiceRow
          title="Use a demo wallet"
          chip="testnet only"
          note={
            slot === "till"
              ? "Made in this browser in one tap. Nothing to install."
              : "Made in this browser with free test money, in one tap."
          }
          onClick={api.chooseDemo}
          primary
          tab={tab}
        />
        {slot === "pay" && (
          <ChoiceRow
            title="Pay with a passkey"
            note="Your fingerprint, face or screen lock approves each payment."
            onClick={api.choosePasskey}
            tab={tab}
          />
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-micro text-error">
          {error.message}
        </p>
      )}
    </div>
  );
}

function ChoiceRow({
  title,
  note,
  chip,
  primary = false,
  onClick,
  tab,
}: {
  title: string;
  note: string;
  chip?: string;
  primary?: boolean;
  onClick: () => void;
  tab?: number;
}) {
  const reduced = useReducedMotion();
  const id = useId();
  const chipId = `${id}-chip`;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      tabIndex={tab}
      aria-label={title}
      aria-describedby={chip ? `${chipId} ${id}` : id}
      {...pressable(reduced)}
      className={`flex w-full flex-col items-start rounded-[10px] border px-3.5 py-2.5 text-left transition-colors duration-200 ${
        primary
          ? "border-accent-solid/40 bg-accent-solid/[0.07] hover:bg-accent-solid/[0.11]"
          : "border-line bg-white/[0.03] hover:bg-white/[0.06]"
      }`}
    >
      <span className="flex items-center gap-2">
        <span className="text-[15px] font-medium text-text">{title}</span>
        {chip && (
          <span
            id={chipId}
            className="rounded-[6px] border border-line px-1.5 py-px font-mono text-[11px] leading-4 text-muted"
          >
            {chip}
          </span>
        )}
      </span>
      <span id={id} className="mt-0.5 text-micro text-faint">
        {note}
      </span>
    </motion.button>
  );
}

/** A wallet app with nothing to pay with on testnet: offer free test XLM, or XLM instead of USDC. */
function EmptyWallet({
  api,
  currency,
  onCurrency,
  tab,
}: {
  api: WalletSetupApi;
  currency: Currency;
  onCurrency?: (c: Currency) => void;
  tab?: number;
}) {
  return (
    <div className="rounded-[12px] border border-line bg-white/[0.02] p-4">
      <p className="text-small font-medium">Your wallet has no test {currency} yet.</p>
      <p className="mt-1 text-small text-muted">
        {currency === "USDC"
          ? "Add test USDC in your wallet app, or pay in XLM. Free test XLM comes from the testnet faucet."
          : "Get free test XLM from the testnet faucet. It has no value and works on testnet only."}
      </p>
      <Button size="lg" className="mt-3 w-full" onClick={api.topUp} tabIndex={tab}>
        Add test XLM (testnet)
      </Button>
      {currency === "USDC" && onCurrency && (
        <Button
          variant="secondary"
          size="lg"
          className="mt-2 w-full"
          onClick={() => onCurrency("XLM")}
          tabIndex={tab}
        >
          Pay in XLM instead
        </Button>
      )}
      <TextButton onClick={api.reset} tab={tab}>
        Pick another wallet
      </TextButton>
    </div>
  );
}

function TextButton({ onClick, tab, children }: { onClick: () => void; tab?: number; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={tab}
      className="mx-auto mt-2 block text-micro text-faint underline decoration-line-strong underline-offset-2 hover:text-text"
    >
      {children}
    </button>
  );
}

/** Three dots that breathe while a quick check runs. Still with reduced motion. */
function Dots({ reduced }: { reduced: boolean }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1 rounded-full bg-muted"
          animate={reduced ? undefined : { opacity: [0.3, 1, 0.3] }}
          transition={reduced ? undefined : { repeat: Infinity, duration: 1.1, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}
