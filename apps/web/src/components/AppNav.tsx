import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "../lib/clock.ts";
import { pressable } from "../lib/motion.ts";
import { Logo } from "./Logo";

const MotionLink = motion.create(Link);

/** The pill bar on /pay and /till, in the same materials as the landing nav. */
export function AppNav({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-[52px] items-center justify-between rounded-full border border-white/15 bg-white/[0.03] pl-2 pr-2 shadow-[0_12px_40px_-16px_rgba(0,0,0,.45)] backdrop-blur-xl backdrop-saturate-150">
      <Link to="/" className="flex shrink-0 items-center gap-2 pl-1">
        <Logo size={24} />
        <span className="text-[15px] font-semibold tracking-[-0.01em]">SaySix</span>
      </Link>
      <div className="flex min-w-0 items-center gap-2 text-[13px]">{children}</div>
    </header>
  );
}

/** A small light pill link, like the landing nav's call to action. Gives a little when pressed. */
export function NavPill({ to, children }: { to: string; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <MotionLink
      to={to}
      {...pressable(reduced)}
      className="inline-flex h-9 items-center rounded-full bg-text px-4 text-[13px] font-medium text-on-primary transition-colors duration-[160ms] hover:bg-white"
    >
      {children}
    </MotionLink>
  );
}
