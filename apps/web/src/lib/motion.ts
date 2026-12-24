import type { Transition, Variants } from "motion/react";

/**
 * One set of timings and easings for every state change on /pay and /till,
 * so the two pages move the same way. Short and calm: transform and opacity
 * only, so nothing shifts the layout. Components pass `reduced` from
 * useReducedMotion(); with it, things only fade, quickly.
 */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const DUR = {
  /** Button presses and small highlights. */
  tap: 0.12,
  /** A value or small piece changing in place. */
  quick: 0.2,
  /** One screen or step replacing another. */
  step: 0.32,
  /** The page itself arriving. */
  page: 0.45,
} as const;

/** Spring for things that settle, like a selected number or a sliding pill. */
export const SPRING = { type: "spring", stiffness: 520, damping: 38, mass: 0.7 } as const;

export function stepTransition(reduced: boolean): Transition {
  return reduced ? { duration: 0.12 } : { duration: DUR.step, ease: EASE_OUT };
}

/** A step (screen state) entering and leaving inside AnimatePresence mode="wait". */
export function stepVariants(reduced: boolean): Variants {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 10, scale: 0.985 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -6, scale: 0.99, transition: { duration: DUR.quick, ease: EASE_IN_OUT } },
      };
}

/** The page arriving after navigation. */
export function pageVariants(reduced: boolean): Variants {
  return reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.15 } } }
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0, transition: { duration: DUR.page, ease: EASE_OUT } },
      };
}

/** Children appearing one after another, e.g. the six digits. */
export function staggerChildren(reduced: boolean, gap = 0.045): Transition {
  return reduced ? {} : { staggerChildren: gap };
}

/** Props for a button that gives a little under the finger. Never delays the click. */
export function pressable(reduced: boolean) {
  return reduced ? {} : { whileTap: { scale: 0.97 }, transition: { duration: DUR.tap } };
}

/**
 * The page container: its children (each with pageVariants) arrive one after
 * another, header first. With reduced motion they all fade together.
 */
export function pageStagger(reduced: boolean): Variants {
  return {
    initial: {},
    animate: { transition: reduced ? {} : { staggerChildren: 0.07, delayChildren: 0.02 } },
  };
}

/**
 * A short line of text that appears or goes away below something else: it opens
 * its own height while fading, so the text around it never jumps. With reduced
 * motion it only fades.
 */
export function collapseVariants(reduced: boolean): Variants {
  return reduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.12 } },
        exit: { opacity: 0, transition: { duration: 0.08 } },
      }
    : {
        initial: { opacity: 0, height: 0 },
        animate: {
          opacity: 1,
          height: "auto",
          transition: {
            height: { duration: DUR.quick, ease: EASE_OUT },
            opacity: { duration: DUR.quick, delay: 0.05 },
          },
        },
        exit: {
          opacity: 0,
          height: 0,
          transition: { height: { duration: DUR.quick, ease: EASE_IN_OUT }, opacity: { duration: DUR.tap } },
        },
      };
}

/** A small piece swapping in place (a label, a button): a quick fade. */
export function fadeVariants(reduced: boolean): Variants {
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: reduced ? 0.12 : DUR.quick, ease: EASE_OUT } },
    exit: { opacity: 0, transition: { duration: reduced ? 0.08 : DUR.tap } },
  };
}
