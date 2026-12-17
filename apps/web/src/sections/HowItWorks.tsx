import { matchMark } from "@saysix/client";
import { Digits } from "../components/Digits.tsx";
import { MatchMarkIcon } from "../components/MatchMarkIcon.tsx";
import { SectionHead } from "../components/SectionHead.tsx";

const MARK = matchMark("7c3e91a40b5d2f86e1c7a93b4d0f2e6a8b1c5d7e9f203a4b6c8d0e2f4a6b8c0d");

const STEPS = [
  {
    title: "Open.",
    body: "Your phone picks six random digits and claims them on the contract for two minutes. Only your phone can use them.",
    visual: (
      <div className="w-[220px]">
        <p className="mb-3 text-micro text-faint">Read this out at the till</p>
        <Digits value="428913" lit={6} label="Code 4 2 8 9 1 3" />
      </div>
    ),
  },
  {
    title: "Charge.",
    body: "You read the digits out. The till types them with an amount and its name, and the contract ties the charge to your code.",
    visual: (
      <div className="w-[220px]">
        <p className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular">
          5.00<span className="ml-1.5 text-[17px] font-medium tracking-normal text-muted">XLM</span>
        </p>
        <p className="mt-2 text-small text-muted">SaySix Coffee</p>
        <div className="mt-4 flex h-9 items-center justify-center rounded-[8px] bg-primary text-[13px] font-medium text-on-primary">
          Charge 428 913
        </div>
      </div>
    ),
  },
  {
    title: "Match.",
    body: "Both screens show the same mark, a shape and two digits made from the charge. A different charge gives a different mark.",
    visual: (
      <div className="flex items-center gap-3">
        <div className="flex flex-col items-center gap-2">
          <MatchMarkIcon mark={MARK} />
          <span className="text-micro text-faint">Phone</span>
        </div>
        <span className="pb-6 text-faint" aria-hidden="true">
          =
        </span>
        <div className="flex flex-col items-center gap-2">
          <MatchMarkIcon mark={MARK} />
          <span className="text-micro text-faint">Till</span>
        </div>
      </div>
    ),
  },
  {
    title: "Approve.",
    body: "You tap Approve within 60 seconds. The contract checks it is the exact charge you saw, then moves the money to the till.",
    visual: (
      <div className="w-[220px]">
        <div className="grid grid-cols-[1fr_1.4fr] gap-2">
          <div className="flex h-9 items-center justify-center rounded-[8px] border border-line bg-white/[0.04] text-[13px]">
            Reject
          </div>
          <div className="flex h-9 items-center justify-center rounded-[8px] bg-primary text-[13px] font-medium text-on-primary">
            Approve
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-small text-paid">
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Paid, after the ledger confirms
        </p>
      </div>
    ),
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="page py-20 lg:py-28">
      <SectionHead
        title="Four steps, one contract."
        lead="The phone and the till never talk to each other."
      />
      <ol className="mt-14 grid overflow-hidden rounded-[14px] border border-line sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className={`relative flex flex-col border-line ${i > 0 ? "border-t" : ""} sm:border-t-0 ${
              i % 2 === 1 ? "sm:border-l" : ""
            } ${i > 1 ? "sm:border-t lg:border-t-0" : ""} ${i > 0 ? "lg:border-l" : ""}`}
          >
            <div className="flex h-[220px] items-center justify-center bg-black/20 px-6" aria-hidden="true">
              {s.visual}
            </div>
            <div className="flex flex-1 gap-3 border-t border-line-soft p-6">
              <span className="pt-px font-mono text-micro text-faint">0{i + 1}</span>
              <p className="text-[15px] leading-6 text-muted text-pretty">
                <span className="font-medium text-text">{s.title}</span> {s.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
