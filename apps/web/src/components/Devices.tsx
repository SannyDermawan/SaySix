import { useRef } from "react";
import { useReducedMotion } from "../lib/clock.ts";

/** A phone drawn in CSS. Children fill the screen. */
export function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[44px] border border-white/[0.09] bg-[linear-gradient(160deg,#1a1b1d,#08090a_55%)] p-[9px] shadow-[0_40px_80px_-24px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)] ${className}`}
    >
      <div className="relative h-full overflow-hidden rounded-[36px] bg-black">
        <div
          className="pointer-events-none absolute left-1/2 top-2 z-10 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-[#050505]"
          aria-hidden="true"
        />
        <div className="h-full pt-7">{children}</div>
      </div>
    </div>
  );
}

/** A counter tablet on a short stand, drawn in CSS. */
export function TillFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative rounded-[26px] border border-white/[0.09] bg-[linear-gradient(160deg,#1a1b1d,#08090a_60%)] p-[10px] shadow-[0_40px_80px_-24px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)]">
        <div className="h-full overflow-hidden rounded-[18px] bg-surface-1">{children}</div>
      </div>
      <div className="mx-auto h-5 w-24 bg-[linear-gradient(180deg,#141516,#0b0c0d)]" aria-hidden="true" />
      <div
        className="mx-auto h-2 w-44 rounded-full bg-[#111213] shadow-[0_8px_20px_rgb(0_0_0/0.8)]"
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * Tilts its child up to 4 degrees toward the pointer. Stops while the pointer
 * is over an element marked data-no-tilt (keypads) and when motion is reduced.
 */
export function Tilt({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const set = (x: number, y: number) => {
    const el = ref.current;
    if (el) el.style.transform = `rotateX(${y}deg) rotateY(${x}deg)`;
  };
  return (
    <div
      className={`[perspective:1600px] ${className}`}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        if ((e.target as HTMLElement).closest("[data-no-tilt]")) return set(0, 0);
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        set(px * 8, -py * 8);
      }}
      onPointerLeave={() => set(0, 0)}
    >
      <div ref={ref} className="transition-transform duration-[600ms] ease-out [transform-style:preserve-3d]">
        {children}
      </div>
    </div>
  );
}
