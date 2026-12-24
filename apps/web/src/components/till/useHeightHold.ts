import { animate, type AnimationPlaybackControls } from "motion/react";
import { useCallback, useEffect, useRef } from "react";
import { DUR, EASE_OUT } from "../../lib/motion.ts";

/**
 * Keeps the till from jumping in height when one state replaces another (on a
 * narrow screen the form, with its keypad below, is much taller than the
 * result states). Put `ref` on the box and call `settle()` from the entering
 * state's layout effect: before the browser paints, the box is held at its old
 * height and then eased to its new one. Without motion it does nothing.
 */
export function useHeightHold(reduced: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const running = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    last.current = el.offsetHeight;
    const ro = new ResizeObserver(() => {
      last.current = el.offsetHeight;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      running.current?.stop();
    };
  }, []);

  const settle = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const held = running.current ? el.offsetHeight : last.current;
    running.current?.stop();
    running.current = null;
    release(el);
    const to = el.offsetHeight;
    if (reduced || !held || Math.abs(to - held) < 2) return;
    hold(el, held);
    running.current = animate(held, to, {
      duration: DUR.step,
      ease: EASE_OUT,
      onUpdate: (h) => hold(el, h),
      onComplete: () => {
        running.current = null;
        release(el);
      },
    });
  }, [reduced]);

  return { ref, settle };
}

function hold(el: HTMLElement, h: number) {
  el.style.minHeight = `${h}px`;
  el.style.maxHeight = `${h}px`;
  el.style.overflow = "hidden";
}

function release(el: HTMLElement) {
  el.style.minHeight = "";
  el.style.maxHeight = "";
  el.style.overflow = "";
}
