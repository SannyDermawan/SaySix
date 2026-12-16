import { useEffect, useRef, useState } from "react";
import { matchMark } from "@saysix/client";
import { Digits } from "../components/Digits.tsx";
import { MatchMarkIcon } from "../components/MatchMarkIcon.tsx";

const STEPS = [
  {
    id: "open",
    title: "Open",
    body: "Your phone picks six random digits and claims them on the contract for two minutes. Only your phone can use them.",
  },
  {
    id: "charge",
    title: "Charge",
    body: "You read the digits out. The till types them with an amount and its name. The contract ties the charge to your code.",
  },
  {
    id: "match",
    title: "Match",
    body: "Both screens show the same mark: a shape and two digits made from the charge. Different charge, different mark.",
  },
  {
    id: "approve",
    title: "Approve",
    body: "You tap Approve within 60 seconds. The contract checks it is the exact charge you saw, then moves the money straight to the till.",
  },
] as const;

const MARK = matchMark("7c3e91a40b5d2f86e1c7a93b4d0f2e6a8b1c5d7e9f203a4b6c8d0e2f4a6b8c0d");

function Visual({ step }: { step: number }) {
  return (
    <div className="grid h-full place-items-center rounded-panel border border-line bg-surface-1 p-8">
      <div className="flex w-full max-w-[360px] flex-col items-center gap-6 text-center">
        {step === 0 && (
          <>
            <Digits value="428913" lit={6} label="Code 4 2 8 9 1 3" />
            <p className="text-small text-muted">Valid for 120 seconds</p>
          </>
        )}
        {step === 1 && (
          <>
            <p className="font-mono text-[44px] font-medium tabular tracking-[-1px]">
              5 <span className="text-[22px] text-muted">XLM</span>
            </p>
            <p className="text-small text-muted">SaySix Coffee · charged to 428 913</p>
          </>
        )}
        {step === 2 && (
          <>
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center gap-2">
                <MatchMarkIcon mark={MARK} size="lg" />
                <span className="text-micro text-faint">Phone</span>
              </div>
              <span className="text-faint" aria-hidden="true">
                =
              </span>
              <div className="flex flex-col items-center gap-2">
                <MatchMarkIcon mark={MARK} size="lg" />
                <span className="text-micro text-faint">Till</span>
              </div>
            </div>
            <p className="text-small text-muted">Same mark, same charge</p>
          </>
        )}
        {step === 3 && (
          <>
            <div className="flex items-center gap-2 text-paid">
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[20px] font-medium">Paid</span>
            </div>
            <p className="text-small text-muted">
              Phone → till, in one transaction. The contract never holds it.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of refs.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="how" className="mx-auto max-w-content px-5 py-24 sm:px-8 lg:py-40">
      <h2 className="text-h2">How it works</h2>
      <p className="mt-3 max-w-[520px] text-muted">Four steps. The last one is always yours.</p>
      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="hidden lg:block">
          <div className="sticky top-28 h-[420px]" aria-hidden="true">
            <Visual step={active} />
          </div>
        </div>
        <ol className="flex flex-col lg:gap-[22vh] lg:py-[12vh]">
          {STEPS.map((s, i) => (
            <li
              key={s.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-index={i}
              className={`border-t border-line py-6 transition-opacity duration-[220ms] lg:border-0 lg:py-0 ${
                i === active ? "lg:opacity-100" : "lg:opacity-40"
              }`}
            >
              <span className="font-mono text-small text-accent">0{i + 1}</span>
              <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.3px]">{s.title}</h3>
              <p className="mt-2 max-w-[440px] text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
