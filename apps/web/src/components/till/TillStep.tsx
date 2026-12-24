import { motion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { tillStepVariants } from "./motion.ts";

/**
 * One state of the till inside AnimatePresence: it enters, its children rise in
 * one after another, and it leaves before the next one comes in. `onEnter`
 * runs before the first paint, for useHeightHold.
 */
export function TillStep({
  reduced,
  onEnter,
  className,
  live = false,
  children,
}: {
  reduced: boolean;
  onEnter?: () => void;
  className: string;
  live?: boolean;
  children: ReactNode;
}) {
  // Only when this state first appears, not on every render.
  const enter = useRef(onEnter);
  useLayoutEffect(() => {
    enter.current?.();
  }, []);
  return (
    <motion.div
      className={className}
      variants={tillStepVariants(reduced)}
      initial="initial"
      animate="animate"
      exit="exit"
      aria-live={live ? "polite" : undefined}
    >
      {children}
    </motion.div>
  );
}
