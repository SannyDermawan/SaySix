import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  DUR,
  EASE_IN_OUT,
  EASE_OUT,
  staggerChildren,
  stepTransition,
  stepVariants,
} from "../../lib/motion.ts";

/**
 * One state of the phone (start, code, charge, receipt...). Put it straight inside
 * AnimatePresence mode="wait", keyed by the state: the old one fades out, then the
 * new one rises in. A state on its way out can't be tapped or read by a screen reader,
 * so a stale button never fires and a test never finds the same thing twice.
 */
export function Step({
  reduced,
  stagger = 0,
  children,
}: {
  reduced: boolean;
  /** Seconds between children that use `rise`, so a screen builds up top to bottom. */
  stagger?: number;
  children: ReactNode;
}) {
  const present = useIsPresent();
  return (
    <motion.div
      className="flex flex-1 flex-col"
      variants={stepVariants(reduced)}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ ...stepTransition(reduced), ...(stagger ? staggerChildren(reduced, stagger) : {}) }}
      inert={!present}
      aria-hidden={present ? undefined : true}
    >
      {children}
    </motion.div>
  );
}

/**
 * For a piece inside a Step: rises a few pixels as it fades in, after the pieces
 * above it. With reduced motion it does nothing of its own; the Step's fade covers it.
 */
export function rise(reduced: boolean): Variants | undefined {
  return reduced
    ? undefined
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0, transition: { duration: DUR.step, ease: EASE_OUT } },
      };
}

/** A button's words changing in place ("Approve" to "Approving…"): a short cross-fade. */
export function SwapText({ text, reduced }: { text: string; reduced: boolean }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={text}
        className="inline-block"
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
        transition={{ duration: reduced ? 0.1 : 0.14, ease: EASE_OUT }}
      >
        {text}
      </motion.span>
    </AnimatePresence>
  );
}

/**
 * Something that comes and goes below other content, like an error box: it opens
 * its own height as it fades in, so what is around it slides instead of jumping.
 */
export function Collapse({
  show,
  reduced,
  children,
}: {
  show: boolean;
  reduced: boolean;
  children: ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="collapse"
          style={{ overflow: "hidden" }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={reduced ? { duration: 0.12 } : { duration: DUR.step, ease: EASE_IN_OUT }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Follows its content's height smoothly when the content swaps for something taller
 * or shorter. It holds its height while the content is briefly empty (between the old
 * piece leaving and the new one entering), so there is no dip in between.
 */
export function AutoHeight({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  // Clip only while moving, so a focus ring at the edge isn't cut off the rest of the time.
  const [moving, setMoving] = useState(false);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      if (h > 0) setHeight(h);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div
      style={{ overflow: moving ? "hidden" : "visible" }}
      initial={false}
      animate={{ height }}
      transition={reduced ? { duration: 0 } : { duration: DUR.step, ease: EASE_IN_OUT }}
      onAnimationStart={() => setMoving(true)}
      onAnimationComplete={() => setMoving(false)}
    >
      <div ref={inner} className="flow-root">
        {children}
      </div>
    </motion.div>
  );
}
