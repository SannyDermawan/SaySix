import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValue, useSpring } from "motion/react";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import { RULES } from "@saysix/client";
import { durationText, useReducedMotion } from "../lib/clock.ts";
import { Phone, STAGES, Terminal, stageOf, useScene, type Scene } from "./heroScene.tsx";

const DeviceScene = lazy(() => import("./DeviceScene.tsx"));

const STEPS = [
  {
    title: "Your phone opens a code",
    body: `Six random digits, claimed on the contract for ${durationText(RULES.codeSeconds)}. Only your phone can use them, and only for one charge.`,
  },
  {
    title: "The till types it in",
    body: "With an amount and its name. The contract ties that charge to your code.",
  },
  {
    title: "You check, then say yes",
    body: `You pick the number the till shows, then have ${RULES.approveSeconds} seconds to approve, or you reject.`,
  },
  {
    title: "The money moves",
    body: "The contract checks it is the exact charge you saw. Paid shows only after the ledger confirms.",
  },
];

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

export function HowItWorks() {
  const reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const near = useInView(stage, { margin: "200px 0px" });
  const [hover, setHover] = useState(false);
  const { scene, step, setStep, next } = useScene(hover || !near);
  const threeD = useThreeD(reduced);
  const current = stageOf(step);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const px = useSpring(x, { stiffness: 120, damping: 20, mass: 0.6 });
  const py = useSpring(y, { stiffness: 120, damping: 20, mass: 0.6 });

  return (
    <section id="how" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="how it works / 4 steps"
        title="Two screens, one contract,"
        accent="no link"
        after=" between them."
        lead="The phone and the till never talk to each other. Each one talks to the contract on Stellar, and the contract decides."
      />
      <Reveal delay={0.05} className="mt-12">
        <div className="card grid overflow-hidden lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div
            ref={stage}
            aria-hidden="true"
            className="relative h-[380px] overflow-hidden border-b border-white/[0.06] sm:h-[480px] lg:h-[580px] lg:border-b-0 lg:border-r"
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
            onPointerLeave={() => {
              setHover(false);
              x.set(0);
              y.set(0);
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              x.set((e.clientX - r.left) / r.width - 0.5);
              y.set((e.clientY - r.top) / r.height - 0.5);
            }}
          >
            <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_58%,rgb(95_212_244/0.10),transparent_70%)]" />
            {threeD && near ? (
              <Suspense fallback={<FlatDevices scene={scene} onClick={next} />}>
                <div className="absolute inset-0">
                  <DeviceScene scene={scene} px={px} py={py} onAdvance={next} />
                </div>
              </Suspense>
            ) : (
              <FlatDevices scene={scene} onClick={next} />
            )}
            <p className="absolute left-5 top-4 font-mono text-[11px] text-faint">
              example with made-up data / click to step
            </p>
          </div>
          <ol className="flex flex-col p-3 sm:p-4">
            {STEPS.map((s, i) => {
              const on = i === current;
              return (
                <li key={s.title} className="relative">
                  <button
                    type="button"
                    onClick={() => setStep(STAGES[i]!.step)}
                    aria-pressed={on}
                    className={`group relative flex w-full gap-4 rounded-[14px] p-4 text-left transition-colors duration-300 sm:p-5 ${
                      on ? "bg-white/[0.04]" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    {on && !reduced && (
                      <motion.span
                        layoutId="how-rail"
                        className="absolute inset-y-4 left-0 w-[2px] rounded-full bg-accent-solid"
                        transition={{ type: "spring", stiffness: 380, damping: 34 }}
                      />
                    )}
                    <span
                      className={`pt-0.5 font-mono text-[11.5px] transition-colors ${on ? "text-accent-solid" : "text-faint"}`}
                    >
                      0{i + 1}
                    </span>
                    <span>
                      <span
                        className={`block text-[16px] font-medium tracking-[-0.01em] transition-colors ${
                          on ? "text-white" : "text-white/60"
                        }`}
                      >
                        {s.title}
                      </span>
                      <span
                        className={`mt-1.5 block text-[14.5px] leading-[23px] transition-colors ${
                          on ? "text-white/60" : "text-white/35"
                        }`}
                      >
                        {s.body}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}

/** The phone in front of the card terminal, drawn flat (phones and reduced motion). */
function FlatDevices({ scene, onClick }: { scene: Scene; onClick: () => void }) {
  return (
    <div className="absolute inset-0 flex cursor-pointer items-start justify-center" onClick={onClick}>
      <div className="relative mt-10 h-[560px] w-[520px] origin-top scale-[0.58] sm:scale-[0.74] lg:mt-2 lg:scale-[0.86]">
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
