import { Link } from "react-router-dom";
import { RULES } from "@saysix/client";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import { durationText } from "../lib/clock.ts";

const WORLD_BANK =
  "https://remittanceprices.worldbank.org/sites/default/files/2026-04/RPW_main_report_and_annex_Q325.pdf";

const STEPS = [
  {
    where: "Abroad",
    title: "Open a Bayarin code",
    body: "Open a Bayarin code on your phone and send the six digits by chat to your family at the shop.",
  },
  {
    where: "At the shop",
    title: "The till charges it",
    body: "Your family reads the code to the till, which charges it with the amount and the shop's name.",
  },
  {
    where: "Abroad",
    title: "Check, then approve",
    body: "Check the number with your family, approve, and the money goes from your Stellar balance straight to the shop in one transaction.",
  },
];

/** Bayarin: someone far away pays a shop with one code. */
export function Bayarin() {
  return (
    <section id="bayarin" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="bayarin"
        title="Family far away pays the shop,"
        accent="with one code."
        lead={`A code can be paid by someone who is not at the shop. It lasts ${durationText(RULES.remoteCodeSeconds)}, and only that person's approval moves money.`}
      >
        <Link
          to="/pay"
          className="btn-ghost mt-6 inline-flex h-10 items-center rounded-full px-5 text-[14px] font-medium"
        >
          Try Bayarin on testnet
        </Link>
      </SectionHead>

      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.06} className="flex">
            <li className="card flex w-full flex-col p-6">
              <div className="flex items-center justify-between">
                <span className="micro-label">step 0{i + 1}</span>
                <span className="font-mono text-[11px] text-faint">{s.where}</span>
              </div>
              <h3 className="mt-8 text-[17px] font-medium tracking-[-0.015em]">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-[23px] text-white/50 text-pretty">{s.body}</p>
            </li>
          </Reveal>
        ))}
      </ol>

      <Reveal className="mt-4">
        <div className="card grid gap-6 p-6 sm:p-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
          <p className="text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
            6.36<span className="text-white/40">%</span>
          </p>
          <p className="max-w-[560px] text-[14.5px] leading-[23px] text-white/50 text-pretty">
            Sending US$200 cost 6.36% on average worldwide in Q3 2025, and 5.13% to Indonesia (World Bank,
            Remittance Prices Worldwide, Issue 54).{" "}
            <a
              href={WORLD_BANK}
              target="_blank"
              rel="noreferrer"
              className="whitespace-nowrap font-mono text-[11px] text-faint underline decoration-white/15 underline-offset-2 hover:text-white"
            >
              source: World Bank ↗
            </a>
          </p>
        </div>
      </Reveal>
      <p className="mt-5 max-w-[760px] font-mono text-[11.5px] leading-[19px] text-faint">
        Testnet only. A real cross-border version also needs licensed ways in and out of local money, and
        local rules. SaySix never holds the money.
      </p>
    </section>
  );
}
