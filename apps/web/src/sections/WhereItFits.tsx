import { RULES } from "@saysix/client";
import { CountUp } from "../components/CountUp.tsx";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";

const BLIK = "https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users";

const icon =
  "size-[18px] fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.5]";

const PLACES = [
  {
    title: "Checkout on a laptop",
    body: "The shop page shows a box for six digits. Your phone stays in your hand, with no wallet pop-up on a shared screen.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} aria-hidden="true">
        <rect x="4" y="5" width="16" height="11" rx="1.5" />
        <path d="M2.5 19h19" />
      </svg>
    ),
  },
  {
    title: "Ordering by phone",
    body: "Read the code to the person taking the order. They charge it and you approve it, without spelling out an address.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} aria-hidden="true">
        <path d="M5 4.5h3.2l1.6 4-2 1.3a10 10 0 0 0 6.4 6.4l1.3-2 4 1.6V19a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5Z" />
      </svg>
    ),
  },
  {
    title: "A counter without a scanner",
    body: "Any tablet with a browser can be the till. There is nothing to print and nothing to point a camera at.",
    icon: (
      <svg viewBox="0 0 24 24" className={icon} aria-hidden="true">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M10.5 18h3" />
      </svg>
    ),
  },
];

const NUMBERS = [
  {
    value: 1_000_000,
    decimals: 0,
    suffix: "",
    label: "possible codes, each one claimed by one phone at a time",
  },
  {
    value: RULES.codeSeconds,
    decimals: 0,
    suffix: " s",
    label: "a code stays open, for one charge only",
  },
  {
    value: RULES.approveSeconds,
    decimals: 0,
    suffix: " s",
    label: "to look at the charge and say yes, or nothing moves",
  },
  {
    value: 2.9,
    decimals: 1,
    suffix: " bn",
    label: "BLIK six-digit payments in Poland in 2025",
    source: true,
  },
];

export function WhereItFits() {
  return (
    <section id="fits" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="where it fits"
        title="For when a QR is awkward and an address is"
        accent="too long to say."
        lead="These are ideas, not customers. Six spoken digits work anywhere a person can hear or type them."
      />
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {PLACES.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.06} className="flex">
            <li className="card flex w-full flex-col p-6">
              <span className="flex size-10 items-center justify-center rounded-[11px] bg-white/[0.04] text-accent-solid shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
                {p.icon}
              </span>
              <h3 className="mt-10 text-[17px] font-medium tracking-[-0.015em]">{p.title}</h3>
              <p className="mt-2 text-[14.5px] leading-[23px] text-white/50 text-pretty">{p.body}</p>
            </li>
          </Reveal>
        ))}
      </ul>

      <Reveal className="mt-4">
        <dl className="card grid divide-y divide-white/[0.06] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {NUMBERS.map((n, i) => (
            <div
              key={n.label}
              className={`p-6 sm:p-7 ${i > 1 ? "sm:border-t sm:border-white/[0.06] lg:border-t-0" : ""} ${
                i % 2 === 1 ? "sm:border-l sm:border-white/[0.06]" : ""
              }`}
            >
              <dt className="sr-only">{n.label}</dt>
              <dd>
                <p className="text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
                  <CountUp to={n.value} decimals={n.decimals} />
                  <span className="text-white/40">{n.suffix}</span>
                </p>
                <p className="mt-4 max-w-[240px] text-[14px] leading-[22px] text-white/50">
                  {n.label}
                  {n.source && (
                    <>
                      {" "}
                      <a
                        href={BLIK}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[11px] text-faint underline decoration-white/15 underline-offset-2 hover:text-white"
                      >
                        source: BLIK, 17 Feb 2026 ↗
                      </a>
                    </>
                  )}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
      <p className="mt-5 max-w-[760px] font-mono text-[11.5px] leading-[19px] text-faint">
        The first three numbers come from the contract's rules. The last is BLIK's, not ours; SaySix is not
        affiliated with BLIK.
      </p>
    </section>
  );
}
