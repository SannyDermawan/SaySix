import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../lib/clock.ts";

/* The example payment the hero plays, shared by the 3D scene and the flat
   fallback. Everything here is made-up data and says so on the page. */

export const EASE = [0.25, 0.46, 0.45, 0.94] as const;
export const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;
export const CODE = "428913";

/**
 * The scene the hero plays, one step at a time: the phone shows the code, the
 * till types it digit by digit, the phone says yes, both show paid. Each step
 * holds for `ms`; hovering the scene pauses it and clicking moves it on.
 */
export type Scene = { typed: number; phase: "code" | "typing" | "approve" | "paid" };
export const STEPS: (Scene & { ms: number })[] = [
  { typed: 0, phase: "code", ms: 1600 },
  ...[1, 2, 3, 4, 5, 6].map((typed) => ({ typed, phase: "typing" as const, ms: typed === 6 ? 900 : 430 })),
  { typed: 6, phase: "approve", ms: 2600 },
  { typed: 6, phase: "paid", ms: 3600 },
];
/** The four stages shown under the digits, with the step each one starts at. */
export const STAGES = [
  { label: "Code", step: 0 },
  { label: "Type", step: 1 },
  { label: "Approve", step: 7 },
  { label: "Paid", step: 8 },
] as const;
export const stageOf = (step: number) => (step >= 8 ? 3 : step >= 7 ? 2 : step >= 1 ? 1 : 0);

export function useScene(paused: boolean) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(reduced ? 7 : 0);
  useEffect(() => {
    if (reduced) setStep(7);
  }, [reduced]);
  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setTimeout(() => setStep((i) => (i + 1) % STEPS.length), STEPS[step]!.ms);
    return () => window.clearTimeout(id);
  }, [step, paused, reduced]);
  return { scene: STEPS[step]!, step, setStep, next: () => setStep((i) => (i + 1) % STEPS.length) };
}

/** What the SaySix page on the customer's phone shows at each stage. */
export function PhoneScreen({ scene }: { scene: Scene }) {
  const key = scene.phase === "typing" ? "code" : scene.phase;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={key}
        className="flex flex-1 flex-col"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.26, ease: EASE }}
      >
        {key === "paid" ? (
          <>
            <p className="text-[14px] font-medium text-paid">✓ Paid</p>
            <p className="mt-3 text-[44px] font-semibold tracking-[-0.03em]">
              5 <span className="text-[18px] font-normal text-muted">XLM</span>
            </p>
            <p className="text-[14px] text-muted">SaySix Coffee</p>
            <div className="mt-auto grid h-11 place-items-center rounded-[14px] border border-white/10 text-[13px] text-muted">
              View transaction ↗
            </div>
          </>
        ) : key === "approve" ? (
          <>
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
              <div className="approve-pulse grid h-11 place-items-center rounded-[14px] bg-white text-[14px] font-medium text-black">
                Approve
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13px] text-muted">Read this out at the till</p>
            <div className="mt-4 grid grid-cols-3 gap-2" aria-label="Code 428 913">
              {CODE.split("").map((d, i) => (
                <div
                  key={i}
                  className={`relative grid h-[84px] place-items-center rounded-[14px] border font-mono text-[50px] font-medium tracking-[-0.04em] transition-colors duration-300 ${
                    i === scene.typed && scene.phase !== "code"
                      ? "border-accent/70 bg-accent/[0.07]"
                      : "border-white/[0.08] bg-white/[0.03]"
                  }`}
                >
                  {d}
                  <span
                    className={`absolute inset-x-4 bottom-2 h-[3px] origin-left rounded-full bg-brand-gradient transition-transform duration-300 ${
                      i < scene.typed ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/10">
              <div className="countdown-bar h-full w-full origin-left rounded-full bg-brand-gradient" />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-faint">
              <span>Code expires in</span>
              <span className="tabular">1:52</span>
            </div>
            <p className="mt-6 flex items-center gap-2 text-[13px] text-muted">
              <span className="size-[7px] animate-pulse rounded-full bg-accent" />
              {scene.phase === "typing" ? `The till typed ${scene.typed} of 6` : "Waiting for the till"}
            </p>
            <div className="mt-auto grid h-11 place-items-center rounded-[14px] bg-white/[0.06] text-[14px] text-muted">
              Cancel code
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/** The pale LCD on the card terminal. */
export function TerminalScreen({ scene }: { scene: Scene }) {
  const shown = CODE.slice(0, scene.typed).padEnd(6, "_");
  const key = scene.phase === "typing" ? "code" : scene.phase;
  return (
    <div className="h-[146px] rounded-[14px] bg-[#e7eadb] p-4 text-left font-mono text-[#111] shadow-[inset_0_2px_6px_rgb(0_0_0/0.25)]">
      <p className="text-[11px] tracking-[0.06em] text-[#5b5e55]">SAYSIX COFFEE</p>
      <p className="mt-1 text-[24px] font-medium">5.00 XLM</p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {key === "paid" ? (
            <p className="mt-4 text-[17px] font-medium text-[#1f7a4d]">PAID ✓</p>
          ) : key === "approve" ? (
            <p className="mt-4 text-[13px] text-[#5b5e55]">
              WAITING FOR <span className="text-[#111]">YES</span>
              <span className="lcd-blink ml-1">_</span>
            </p>
          ) : (
            <p className="mt-4 text-[12px] text-[#5b5e55]">
              CODE{" "}
              <span className="ml-1 text-[19px] font-medium tracking-[0.1em] text-[#111]">
                {shown.slice(0, 3)} {shown.slice(3)}
              </span>
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export const TERMINAL_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "x", "0", "ok"] as const;
export const pressedKey = (scene: Scene) => (scene.phase === "typing" ? CODE[scene.typed - 1] : null) ?? null;

/** A phone in the customer's hand, drawn in CSS (phones and reduced motion). */
export function Phone({ scene }: { scene: Scene }) {
  return (
    <div className="h-[540px] w-[264px] rounded-[48px] bg-[#1a1b1d] p-[11px] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8),inset_0_0_0_1.5px_#3a3b3f]">
      <div className="relative flex h-full flex-col rounded-[38px] bg-[#0b0b0c] px-5 pb-6 pt-[60px] text-left">
        <div className="absolute left-1/2 top-3 h-[26px] w-[88px] -translate-x-1/2 rounded-full bg-black" />
        <PhoneScreen scene={scene} />
      </div>
    </div>
  );
}

/** A countertop card terminal, drawn in CSS (phones and reduced motion). */
export function Terminal({ scene }: { scene: Scene }) {
  const pressed = pressedKey(scene);
  return (
    <div className="w-[276px] rounded-[30px] bg-[linear-gradient(#2c2d31,#1b1c1f)] p-[16px] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.12)]">
      <TerminalScreen scene={scene} />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {TERMINAL_KEYS.map((k) => (
          <div
            key={k}
            className={`grid h-[44px] place-items-center rounded-[11px] text-[17px] transition-[transform,background-color,box-shadow] duration-150 ${
              k === pressed ? "translate-y-[2px] shadow-none" : "shadow-[inset_0_-2px_0_rgb(0_0_0/0.35)]"
            } ${
              k === "x"
                ? "bg-[#8a2c2c] text-white/90"
                : k === "ok"
                  ? "bg-[#1f7a4d] text-white/90"
                  : k === pressed
                    ? "bg-brand-gradient text-on-accent"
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

/** The four stages as buttons, with a bar that fills while the stage plays. */
export function Stepper({
  stage,
  step,
  paused,
  onPick,
}: {
  stage: number;
  step: number;
  paused: boolean;
  onPick: (i: number) => void;
}) {
  const startStep = STAGES[stage]!.step;
  const endStep = stage === 3 ? STEPS.length : STAGES[stage + 1]!.step;
  const stageMs = STEPS.slice(startStep, endStep).reduce((t, x) => t + x.ms, 0);
  const doneMs = STEPS.slice(startStep, step).reduce((t, x) => t + x.ms, 0);
  return (
    <div className="mt-8 flex items-center gap-1 rounded-full border border-line bg-surface-1/80 p-1 backdrop-blur">
      {STAGES.map((s, i) => {
        const current = i === stage;
        return (
          <button
            key={s.label}
            type="button"
            onClick={() => onPick(i)}
            aria-pressed={current}
            className={`relative h-8 overflow-hidden rounded-full px-3.5 text-[13px] transition-colors duration-200 sm:px-4 ${
              current ? "text-text" : i < stage ? "text-muted hover:text-text" : "text-faint hover:text-muted"
            }`}
          >
            {current && (
              <motion.span
                layoutId="hero-stage"
                transition={SPRING}
                className="absolute inset-0 rounded-full bg-white/[0.08]"
              />
            )}
            {current && !paused && (
              <span
                key={`${step}-${stage}`}
                className="stage-fill absolute inset-x-3 bottom-1 h-px origin-left bg-brand-gradient"
                style={{
                  animationDuration: `${stageMs - doneMs}ms`,
                  ["--from" as string]: `${doneMs / stageMs}`,
                }}
              />
            )}
            <span className="relative">
              <span className="mr-1.5 font-mono text-[11px] text-faint">{i + 1}</span>
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
