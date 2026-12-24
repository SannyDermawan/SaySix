import type { Transition, Variants } from "motion/react";
import { DUR, EASE_IN_OUT, EASE_OUT, SPRING, stepTransition } from "../../lib/motion.ts";

/**
 * Motion for the till's states, built on the shared settings in lib/motion.ts.
 * A state enters as a whole, then its pieces rise in one after another, quickly
 * enough that the countdown is on screen within a quarter of a second.
 */
export function tillStepVariants(reduced: boolean): Variants {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: stepTransition(true) },
      exit: { opacity: 0, transition: { duration: 0.1 } },
    };
  }
  return {
    initial: { opacity: 0, y: 10, scale: 0.985 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { ...stepTransition(false), staggerChildren: 0.045, delayChildren: 0.03 },
    },
    exit: { opacity: 0, y: -6, scale: 0.99, transition: { duration: DUR.quick, ease: EASE_IN_OUT } },
  };
}

/** One piece of a state, rising in after the one before. */
export function riseVariants(reduced: boolean): Variants {
  return reduced
    ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0, transition: { duration: DUR.step, ease: EASE_OUT } },
      };
}

/** A piece that settles into place, like the match mark. */
export function popVariants(reduced: boolean): Variants {
  return reduced
    ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
    : { initial: { opacity: 0, scale: 0.86 }, animate: { opacity: 1, scale: 1, transition: SPRING } };
}

/** Something that opens and closes in the flow, so what is below slides instead of jumping. */
export function revealProps(reduced: boolean) {
  const transition: Transition = reduced ? { duration: 0.12 } : { duration: DUR.quick, ease: EASE_OUT };
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition }
    : {
        initial: { height: 0, opacity: 0, overflow: "hidden" as const },
        animate: { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" as const } },
        exit: { height: 0, opacity: 0, overflow: "hidden" as const },
        transition,
      };
}

/** A small swap in place, such as one line of text replacing another. */
export function swapProps(reduced: boolean) {
  return {
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 4 },
    animate: { opacity: 1, y: 0 },
    exit: reduced ? { opacity: 0 } : { opacity: 0, y: -4 },
    transition: { duration: reduced ? 0.1 : DUR.quick, ease: EASE_OUT },
  };
}
