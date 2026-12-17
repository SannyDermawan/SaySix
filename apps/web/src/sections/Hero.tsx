import { useState, type PointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { isDeployed } from "../lib/client.ts";
import { useReducedMotion } from "../lib/clock.ts";
import { GO_LIVE_EVENT } from "./LiveDemo.tsx";
import { EASE, useScene } from "./heroScene.tsx";
import { HeroFlow } from "./HeroFlow.tsx";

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

type Enter = (delay: number, y?: number) => object;

/** The headline side: a mono label, the name of the thing, one sentence, two buttons. */
function HeroText({ enter, onTry }: { enter: Enter; onTry: () => void }) {
  return (
    <div className="relative z-10 flex min-w-0 flex-col items-start">
      <motion.span {...enter(0)} className="chip">
        <span className="size-1.5 rounded-full bg-accent-solid" aria-hidden="true" />
        live on stellar testnet / no sign-up
      </motion.span>
      <motion.h1
        {...enter(0.05)}
        className="mt-7 text-[46px] font-semibold leading-[1.02] tracking-[-0.045em] text-white sm:text-[64px] lg:text-[68px] xl:text-[76px]"
      >
        Pay with
        <br />
        <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.02em]">six digits.</span>
      </motion.h1>
      <motion.p
        {...enter(0.1)}
        className="mt-6 max-w-[430px] text-[16px] leading-[26px] text-white/60 sm:text-[17px] sm:leading-7"
      >
        Your phone shows a code. The till types it in. Nothing moves until you say yes.
      </motion.p>
      <motion.div {...enter(0.15)} className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onTry}
          className="btn-accent inline-flex h-10 items-center rounded-full px-5 text-[14px] font-medium"
        >
          Try it live
        </button>
        <a
          href="#how"
          className="btn-ghost inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium"
        >
          <svg viewBox="0 0 10 10" className="size-2.5 fill-current" aria-hidden="true">
            <path d="M2 1.2v7.6L8.6 5z" />
          </svg>
          See it pay, step by step
        </a>
      </motion.div>
      <motion.p {...enter(0.2)} className="mt-5 font-mono text-[11.5px] text-faint">
        testnet only / no wallet / nothing to install
      </motion.p>
    </div>
  );
}

export function Hero() {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState(false);
  const { scene, next } = useScene(hover);
  const pointer = usePointer();
  const enter = (delay: number, y = 14) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y, filter: "blur(8px)" },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
          transition: { duration: 0.9, delay, ease: EASE },
        };

  const tryLive = () => {
    document.getElementById("try")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    if (isDeployed) window.dispatchEvent(new Event(GO_LIVE_EVENT));
  };

  return (
    <section
      className="relative isolate"
      onPointerMove={reduced ? undefined : pointer.onPointerMove}
      onPointerLeave={pointer.onPointerLeave}
    >
      <div className="page relative grid items-center gap-12 pb-16 pt-32 sm:pt-36 lg:min-h-[min(100svh,900px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6 lg:pb-16 lg:pt-28">
        <HeroText enter={enter} onTry={tryLive} />
        <motion.div
          {...enter(0.25, 28)}
          className="relative min-w-0 lg:pl-8"
          onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
          onPointerLeave={() => setHover(false)}
        >
          <HeroFlow scene={scene} px={pointer.sx} py={pointer.sy} onAdvance={next} />
        </motion.div>
      </div>
    </section>
  );
}
