import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionTemplate, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "../lib/clock.ts";

const LINE = "nothing moves until you say yes";

/**
 * The closing plate: a solid block of the accent colour that opens out to the
 * full width as it scrolls in, while one line types itself inside. Scrolling
 * stays native; the plate only reads the scroll position.
 */
export function Closing() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const inset = useTransform(scrollYProgress, [0, 1], [12, 0]);
  const radius = useTransform(scrollYProgress, [0, 1], [40, 28]);
  const clipPath = useMotionTemplate`inset(0 ${inset}% round ${radius}px)`;
  const typed = useTransform(scrollYProgress, [0.35, 0.95], [0, LINE.length]);
  const text = useTransform(typed, (n) => LINE.slice(0, Math.round(n)));

  return (
    <section className="page py-20 lg:py-28">
      <motion.div
        ref={ref}
        style={reduced ? undefined : { clipPath }}
        className="relative overflow-hidden rounded-[28px] bg-accent-solid text-on-accent-solid"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_120%_at_100%_0%,rgb(255_255_255/0.35),transparent_55%),radial-gradient(60%_90%_at_0%_100%,rgb(45_212_191/0.45),transparent_60%)]"
        />
        <div className="relative flex flex-col gap-12 px-7 py-14 sm:px-12 sm:py-20 lg:flex-row lg:items-end lg:justify-between lg:px-16 lg:py-24">
          <div>
            <p className="font-mono text-[12px] text-on-accent-solid/60" aria-hidden="true">
              <span className="mr-2">$</span>
              {reduced ? LINE : <motion.span>{text}</motion.span>}
              <span className="lcd-blink ml-0.5 inline-block h-[13px] w-[7px] translate-y-[2px] bg-on-accent-solid/70" />
            </p>
            <h2 className="mt-6 text-[48px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[72px] lg:text-[88px]">
              Six digits.
              <br />
              <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.02em]">
                Your yes.
              </span>
            </h2>
          </div>
          <div className="max-w-[360px]">
            <p className="text-[16px] leading-[26px] text-on-accent-solid/75">
              Open the till on a laptop and the phone page on your phone. They only ever talk through the
              contract.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                to="/till"
                className="inline-flex h-11 items-center rounded-full bg-on-accent-solid px-5 text-[14px] font-medium text-white transition-transform duration-150 hover:bg-black active:scale-[0.98]"
              >
                Open the till
              </Link>
              <Link
                to="/pay"
                className="inline-flex h-11 items-center rounded-full bg-on-accent-solid/10 px-5 text-[14px] font-medium shadow-[inset_0_0_0_1px_rgb(3_16_22/0.2)] transition-colors duration-150 hover:bg-on-accent-solid/15"
              >
                Open the phone page
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
