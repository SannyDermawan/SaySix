import { lazy, Suspense, useEffect, useState, type PointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { TESTNET } from "@saysix/client";
import { isDeployed } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { GO_LIVE_EVENT } from "./LiveDemo.tsx";
import { EASE, Phone, STAGES, Stepper, Terminal, stageOf, useScene, type Scene } from "./heroScene.tsx";

const DeviceScene = lazy(() => import("./DeviceScene.tsx"));

/** Pointer position over the hero, from -0.5 to 0.5 on each axis, smoothed. */
function usePointer() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 120, damping: 20, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 120, damping: 20, mass: 0.6 });
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onPointerLeave = () => {
    x.set(0);
    y.set(0);
  };
  return { sx, sy, onPointerMove, onPointerLeave };
}

/** The 3D devices need WebGL, room and motion; everyone else gets the flat drawing. */
function useThreeD(reduced: boolean) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (reduced) return setOk(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const gl = (() => {
      try {
        return !!document.createElement("canvas").getContext("webgl2");
      } catch {
        return false;
      }
    })();
    const on = () => setOk(mq.matches && gl);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [reduced]);
  return ok;
}

export function Hero() {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState(false);
  const { scene, step, setStep, next } = useScene(hover);
  const pointer = usePointer();
  const threeD = useThreeD(reduced);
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

  return (
    <section
      className="relative isolate overflow-hidden"
      onPointerMove={reduced ? undefined : pointer.onPointerMove}
      onPointerLeave={pointer.onPointerLeave}
    >
      <Backdrop />
      <div className="page relative grid items-center gap-6 pb-14 pt-28 sm:pt-32 lg:min-h-[min(100svh,920px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-4 lg:pb-10 lg:pt-24">
        <div className="relative z-10 flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.a
            {...enter(0)}
            href={`https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1 text-[13px] text-muted transition-colors hover:text-text"
          >
            <span className="size-1.5 rounded-full bg-paid" aria-hidden="true" />
            Live on Stellar testnet
          </motion.a>
          <motion.h1
            {...enter(0.04)}
            className="mt-6 text-[52px] font-semibold leading-[0.98] tracking-[-0.05em] sm:text-[76px] lg:text-[88px] xl:text-[96px]"
          >
            Pay with
            <br />
            <span className="text-brand-gradient">six digits.</span>
          </motion.h1>
          <motion.div {...enter(0.1)} className="flex flex-col items-center lg:items-start">
            <p className="mt-6 max-w-[460px] text-[17px] leading-7 text-muted text-balance sm:text-[19px] sm:leading-[30px]">
              Your phone shows a code. You say it at the till. Nothing moves on Stellar until you tap yes.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={tryLive}
                className="inline-flex h-12 items-center rounded-full bg-brand-gradient px-7 text-[15px] font-medium text-on-accent shadow-[0_12px_32px_-12px_rgb(56_189_248/0.6)] transition-[filter,transform] duration-[160ms] ease-link hover:brightness-110 active:scale-[0.98]"
              >
                Try it live
              </button>
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-full border border-line bg-white/[0.04] px-7 text-[15px] font-medium text-text backdrop-blur transition-colors duration-[160ms] ease-link hover:bg-white/[0.08]"
              >
                How it works
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div
          {...enter(0.16, 24)}
          className="relative flex flex-col items-center"
          onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
          onPointerLeave={() => setHover(false)}
        >
          <div aria-hidden="true" className="relative h-[400px] w-full sm:h-[520px] lg:h-[600px]">
            {threeD ? (
              <Suspense fallback={<FlatDevices scene={scene} onClick={next} />}>
                <div className="absolute inset-0">
                  <DeviceScene scene={scene} px={pointer.sx} py={pointer.sy} onAdvance={next} />
                </div>
              </Suspense>
            ) : (
              <FlatDevices scene={scene} onClick={next} />
            )}
          </div>
          <Stepper
            stage={stageOf(step)}
            step={step}
            paused={hover || reduced}
            onPick={(i) => setStep(STAGES[i]!.step)}
          />
          <p className="mt-3 text-center text-micro text-faint">
            Example payment with made-up data.{" "}
            <button
              type="button"
              onClick={tryLive}
              className="text-muted underline decoration-white/20 underline-offset-4 hover:text-text"
            >
              Run a real one on testnet
            </button>
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/** The phone in front of the card terminal, drawn flat (phones and reduced motion). */
function FlatDevices({ scene, onClick }: { scene: Scene; onClick: () => void }) {
  return (
    <div className="absolute inset-0 flex cursor-pointer items-start justify-center" onClick={onClick}>
      <div className="relative mt-2 h-[560px] w-[520px] origin-top scale-[0.7] sm:scale-[0.9] lg:scale-100">
        <div className="absolute right-0 top-0 rotate-[5deg]">
          <Terminal scene={scene} />
        </div>
        <div className="absolute left-2 top-14 -rotate-[4deg]">
          <Phone scene={scene} />
        </div>
      </div>
    </div>
  );
}

/**
 * The hero backdrop: a teal-to-blue aurora that sweeps from behind the devices
 * up into the top of the page, a line grid that fades towards the edges, and a
 * soft glow on the floor under the devices. The headline side stays darker.
 */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="hero-grid absolute inset-0" />
      <div className="hero-aurora absolute -inset-[10%]" />
      <div className="hero-floor absolute inset-x-0 bottom-0 h-[55%]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-bg" />
    </div>
  );
}
