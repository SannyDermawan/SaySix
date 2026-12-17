import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { isDeployed } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { GO_LIVE_EVENT } from "./LiveDemo.tsx";

const EASE = [0.25, 0.46, 0.45, 0.94] as const;
const CODE = "428913";

/**
 * The scene the hero plays: the phone shows the code, the till types it in one
 * digit at a time, the phone says yes, both show paid. Times in ms.
 */
const LOOP = 11_000;
type Scene = { typed: number; phase: "code" | "typing" | "approve" | "paid" };
function sceneAt(t: number): Scene {
  if (t < 1200) return { typed: 0, phase: "code" };
  if (t < 4200) return { typed: Math.min(6, Math.floor((t - 1200) / 450) + 1), phase: "typing" };
  if (t < 6800) return { typed: 6, phase: "approve" };
  return { typed: 6, phase: "paid" };
}

function useScene(): Scene {
  const reduced = useReducedMotion();
  const [t, setT] = useState(reduced ? 5000 : 0);
  useEffect(() => {
    if (reduced) {
      setT(5000);
      return;
    }
    const start = performance.now();
    const id = window.setInterval(() => setT((performance.now() - start) % LOOP), 100);
    return () => window.clearInterval(id);
  }, [reduced]);
  return sceneAt(t);
}

export function Hero() {
  const reduced = useReducedMotion();
  const scene = useScene();
  const enter = (delay: number, y = 12) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        };

  const tryLive = () => {
    document.getElementById("try")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (isDeployed) window.dispatchEvent(new Event(GO_LIVE_EVENT));
  };

  const status =
    scene.phase === "code"
      ? "The phone opens a code on the contract"
      : scene.phase === "typing"
        ? "The till types the code and 5 XLM"
        : scene.phase === "approve"
          ? "Waiting for a yes on the phone"
          : "Paid on Stellar";

  return (
    <section className="relative isolate overflow-hidden">
      <DigitField />
      <div className="page relative pb-12 pt-32 lg:pt-[136px]">
        <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
          <motion.h1
            {...enter(0)}
            className="text-[46px] font-semibold leading-[1] tracking-[-0.045em] text-balance sm:text-[72px] lg:text-[84px]"
          >
            Pay with <span className="text-accent">six digits.</span>
          </motion.h1>
          <motion.div {...enter(0.08)} className="flex flex-col items-center">
            <p className="mt-6 max-w-[560px] text-[17px] leading-7 text-muted text-balance sm:text-[19px] sm:leading-[30px]">
              Your phone shows a code. You say it at the till. Nothing moves on Stellar until you tap yes.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={tryLive}
                className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-[15px] font-medium text-on-accent transition-[filter] duration-[160ms] ease-link hover:brightness-105"
              >
                Try it live
              </button>
              <a
                href="#how"
                className="inline-flex h-11 items-center rounded-full border border-line bg-white/[0.04] px-6 text-[15px] font-medium text-text backdrop-blur transition-colors duration-[160ms] ease-link hover:bg-white/[0.08]"
              >
                How it works
              </a>
            </div>
          </motion.div>
        </div>

        {/* The story, left to right: the phone, the six digits, the till. */}
        <motion.div
          {...enter(0.18, 24)}
          className="relative mx-auto mt-12 max-w-[1240px] lg:mt-10 lg:grid lg:grid-cols-[230px_minmax(0,1fr)_230px] lg:items-start lg:gap-6"
        >
          <div aria-hidden="true" className="hidden lg:block">
            <Actor
              bubble={scene.phase === "typing" ? "“Four two eight, nine one three.”" : null}
              caption="Customer"
              below={<Balance paid={scene.phase === "paid"} sign="-" />}
            >
              <div className="h-[389px] w-[190px]">
                <div className="origin-top-left scale-[0.72]">
                  <Phone scene={scene} />
                </div>
              </div>
            </Actor>
          </div>

          <div className="relative flex flex-col items-center lg:pt-[92px]">
            <div className="relative">
              <Connector className="-left-6 hidden lg:block" active={scene.phase !== "code"} />
              <Connector className="-right-6 hidden lg:block" active={scene.typed === 6} />
              <CodeTiles typed={scene.typed} paid={scene.phase === "paid"} />
            </div>
            <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-line bg-surface-1/80 px-3.5 py-1.5 text-[13px] backdrop-blur">
              <span
                className={`size-2 rounded-full ${scene.phase === "paid" ? "bg-paid" : "animate-pulse bg-accent"}`}
                aria-hidden="true"
              />
              <span className="text-text" aria-live="polite">
                {status}
              </span>
              <span className="hidden font-mono text-micro text-faint sm:inline">Soroban contract</span>
            </div>
          </div>

          <div aria-hidden="true" className="hidden lg:block">
            <Actor caption="Till at the counter" below={<Balance paid={scene.phase === "paid"} sign="+" />}>
              <div className="h-[317px] w-[199px]">
                <div className="origin-top-left scale-[0.72]">
                  <Terminal scene={scene} />
                </div>
              </div>
            </Actor>
          </div>

          {/* Phones and tablets: the two devices side by side under the code. */}
          <div
            aria-hidden="true"
            className="mx-auto mt-10 flex h-[300px] justify-center sm:h-[420px] lg:hidden"
          >
            <div className="origin-top scale-[0.58] sm:scale-[0.8]">
              <div className="flex w-[560px] justify-center">
                <div className="-rotate-[5deg]">
                  <Phone scene={scene} />
                </div>
                <div className="-ml-12 mt-24 rotate-[5deg]">
                  <Terminal scene={scene} />
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <p className="relative mt-6 text-center text-micro text-faint lg:mt-2">
          Example payment with made-up data.{" "}
          <button
            type="button"
            onClick={tryLive}
            className="text-muted underline decoration-white/20 underline-offset-4 hover:text-text"
          >
            Run a real one on testnet
          </button>
        </p>
      </div>
    </section>
  );
}

function Actor({
  bubble,
  caption,
  below,
  children,
}: {
  bubble?: string | null;
  caption: string;
  below: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center">
      <div
        className={`absolute -top-3 left-1/2 z-10 w-max -translate-x-1/2 -translate-y-full rounded-[16px] rounded-bl-[4px] bg-white px-4 py-2.5 text-[14px] font-medium text-black shadow-[0_16px_32px_-12px_rgb(0_0_0/0.6)] transition-opacity duration-300 ${
          bubble ? "opacity-100" : "opacity-0"
        }`}
      >
        {bubble ?? "“Four two eight, nine one three.”"}
      </div>
      {children}
      <div className="mt-3 text-center">
        <p className="text-micro text-faint">{caption}</p>
        <div className="mt-1">{below}</div>
      </div>
    </div>
  );
}

function Balance({ paid, sign }: { paid: boolean; sign: "+" | "-" }) {
  const before = sign === "-" ? "100.00" : "20.00";
  const after = sign === "-" ? "95.00" : "25.00";
  return (
    <p className="flex items-baseline justify-center gap-2 font-mono text-[15px]">
      <span className={paid ? "text-faint line-through" : "text-text"}>{before}</span>
      {paid && <span className="text-text">{after}</span>}
      <span className={`text-micro ${paid ? (sign === "-" ? "text-accent" : "text-paid") : "text-faint"}`}>
        {paid ? `${sign}5 XLM` : "XLM"}
      </span>
    </p>
  );
}

/** A dashed line from a device to the code, lit once the step has happened. */
function Connector({ className, active }: { className: string; active: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute top-[75px] w-6 border-t border-dashed transition-colors duration-300 ${
        active ? "border-accent/70" : "border-white/20"
      } ${className}`}
    />
  );
}

/** Six large tiles, the hero's main visual. The till's typing lights them up. */
function CodeTiles({ typed, paid }: { typed: number; paid: boolean }) {
  return (
    <div role="img" aria-label="An example code: 4 2 8 9 1 3" className="flex flex-col items-center">
      <div className="flex justify-center gap-3 sm:gap-8">
        {[0, 3].map((start) => (
          <div key={start} className="flex gap-1.5 sm:gap-3">
            {CODE.slice(start, start + 3)
              .split("")
              .map((d, i) => {
                const idx = start + i;
                const on = idx < typed;
                const next = idx === typed && !paid;
                return (
                  <div
                    key={idx}
                    className={`relative grid h-[68px] w-[48px] place-items-center rounded-[12px] border font-mono text-[40px] font-medium tracking-[-0.04em] text-text transition-colors duration-300 sm:h-[150px] sm:w-[104px] sm:rounded-[22px] sm:text-[92px] ${
                      next
                        ? "border-accent bg-[#141518] shadow-[0_0_0_4px_rgb(255_210_31/0.14)]"
                        : "border-white/[0.09] bg-[linear-gradient(#151619,#0e0f11)] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]"
                    }`}
                  >
                    {d}
                    <span
                      className={`absolute inset-x-3 bottom-2 h-[3px] rounded-full transition-colors duration-300 sm:inset-x-6 sm:bottom-4 ${
                        paid ? "bg-paid" : on ? "bg-accent" : "bg-transparent"
                      }`}
                    />
                  </div>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A phone in the customer's hand, showing the SaySix screen. */
function Phone({ scene }: { scene: Scene }) {
  return (
    <div className="h-[540px] w-[264px] rounded-[48px] bg-[#1a1b1d] p-[11px] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8),inset_0_0_0_1.5px_#3a3b3f]">
      <div className="relative flex h-full flex-col rounded-[38px] bg-[#0b0b0c] px-5 pb-6 pt-[60px] text-left">
        <div className="absolute left-1/2 top-3 h-[26px] w-[88px] -translate-x-1/2 rounded-full bg-black" />
        {scene.phase === "paid" ? (
          <div className="flex flex-1 flex-col">
            <p className="text-[14px] font-medium text-paid">✓ Paid</p>
            <p className="mt-3 text-[44px] font-semibold tracking-[-0.03em]">
              5 <span className="text-[18px] font-normal text-muted">XLM</span>
            </p>
            <p className="text-[14px] text-muted">SaySix Coffee</p>
            <div className="mt-auto grid h-11 place-items-center rounded-[14px] border border-white/10 text-[13px] text-muted">
              View transaction ↗
            </div>
          </div>
        ) : scene.phase === "approve" ? (
          <div className="flex flex-1 flex-col">
            <p className="text-[13px] text-muted">Charge on 428 913</p>
            <p className="mt-3 text-[44px] font-semibold tracking-[-0.03em]">
              5 <span className="text-[18px] font-normal text-muted">XLM</span>
            </p>
            <p className="text-[14px]">SaySix Coffee</p>
            <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-[13px] text-accent">
              <span className="size-2 rounded-full bg-accent" /> 07 · same mark on the till
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2">
              <div className="grid h-11 place-items-center rounded-[14px] bg-white/[0.06] text-[14px] text-muted">
                Reject
              </div>
              <div className="grid h-11 place-items-center rounded-[14px] bg-white text-[14px] font-medium text-black">
                Approve
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            <p className="text-[13px] text-muted">Read this out at the till</p>
            <p className="mt-3 font-mono text-[46px] font-medium tracking-[-0.04em]">428 913</p>
            <div className="mt-4 h-1 rounded-full bg-white/10">
              <div className="h-full w-[74%] rounded-full bg-accent" />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-faint">
              <span>Code expires in</span>
              <span className="tabular">1:52</span>
            </div>
            <p className="mt-7 flex items-center gap-2 text-[13px] text-muted">
              <span className="size-[7px] rounded-full bg-accent" /> Waiting for the till
            </p>
            <div className="mt-auto grid h-11 place-items-center rounded-[14px] bg-white/[0.06] text-[14px] text-muted">
              Cancel code
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** A countertop card terminal at the till, with a screen and a real keypad. */
function Terminal({ scene }: { scene: Scene }) {
  const shown = useMemo(() => {
    const s = CODE.slice(0, scene.typed).padEnd(6, "_");
    return `${s.slice(0, 3)} ${s.slice(3)}`;
  }, [scene.typed]);
  const pressed = scene.phase === "typing" ? CODE[scene.typed - 1] : null;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "x", "0", "ok"];
  return (
    <div className="w-[276px] rounded-[30px] bg-[linear-gradient(#2c2d31,#1b1c1f)] p-[16px] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.12)]">
      <div className="h-[146px] rounded-[14px] bg-[#e7eadb] p-4 font-mono text-[#111] shadow-[inset_0_2px_6px_rgb(0_0_0/0.25)]">
        <p className="text-[11px] tracking-[0.06em] text-[#5b5e55]">SAYSIX COFFEE</p>
        <p className="mt-1 text-[24px] font-medium">5.00 XLM</p>
        {scene.phase === "paid" ? (
          <p className="mt-4 text-[17px] font-medium text-[#1f7a4d]">PAID ✓</p>
        ) : scene.phase === "approve" ? (
          <p className="mt-4 text-[13px] text-[#5b5e55]">
            WAITING FOR <span className="text-[#111]">YES</span>
          </p>
        ) : (
          <p className="mt-4 text-[12px] text-[#5b5e55]">
            CODE <span className="ml-1 text-[19px] font-medium tracking-[0.1em] text-[#111]">{shown}</span>
          </p>
        )}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {keys.map((k) => (
          <div
            key={k}
            className={`grid h-[44px] place-items-center rounded-[11px] text-[17px] shadow-[inset_0_-2px_0_rgb(0_0_0/0.35)] transition-colors duration-150 ${
              k === "x"
                ? "bg-[#8a2c2c] text-white/90"
                : k === "ok"
                  ? "bg-[#1f7a4d] text-white/90"
                  : k === pressed
                    ? "bg-accent text-on-accent"
                    : "bg-[#3a3b40] text-[#e5e5e7]"
            }`}
          >
            {k === "x" ? "✕" : k === "ok" ? "✓" : k}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The backdrop: rows of digits that fade out towards the middle. */
function DigitField() {
  const rows = useMemo(() => {
    let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647);
    return Array.from({ length: 18 }, () =>
      Array.from({ length: 44 }, () => {
        const n = rnd() % 10;
        return { n, hot: rnd() % 29 === 0 };
      }),
    );
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="digit-field absolute -inset-x-4 top-0 h-[1000px] overflow-hidden font-mono text-[40px] leading-[56px] tracking-[0.42em] whitespace-nowrap text-white/[0.055]">
        {rows.map((row, y) => (
          <div key={y}>
            {row.map((c, x) => (
              <span key={x} className={c.hot ? "text-accent/30" : undefined}>
                {c.n}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_35%_at_50%_38%,rgb(255_210_31/0.07),transparent_70%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
    </div>
  );
}
