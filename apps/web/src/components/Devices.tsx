import { useRef } from "react";
import { useReducedMotion } from "../lib/clock.ts";

/** A phone drawn in CSS: a slim dark bezel and a soft top light. Children fill the screen. */
export function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[42px] border border-white/[0.1] bg-[#0c0c0d] p-[7px] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)] ${className}`}
    >
      <div className="relative h-full overflow-hidden rounded-[35px] border border-white/[0.04] bg-surface-1">
        <div
          className="pointer-events-none absolute left-1/2 top-2.5 z-10 h-[20px] w-[78px] -translate-x-1/2 rounded-full bg-black"
          aria-hidden="true"
        />
        <div className="h-full pt-7">{children}</div>
      </div>
    </div>
  );
}

/** A counter tablet drawn in CSS, same materials as the phone. */
export function TillFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[22px] border border-white/[0.1] bg-[#0c0c0d] p-[7px] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)] ${className}`}
    >
      <div className="h-full overflow-hidden rounded-[15px] border border-white/[0.04] bg-surface-1">
        {children}
      </div>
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
