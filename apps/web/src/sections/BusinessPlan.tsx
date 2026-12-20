import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";

const NERDWALLET = "https://www.nerdwallet.com/article/small-business/credit-card-processing-fees";
const MONEYGRAM =
  "https://stellar.org/press/moneygram-and-stellar-extend-partnership-to-scale-real-world-stablecoin-utility-globally";

const PRICES = [
  {
    who: "Buyer",
    price: "Free",
    unit: "",
    body: "Pays the exact price. A fee relayer covers the network fee, so a buyer needs no XLM, also with a passkey.",
  },
  {
    who: "Shop",
    price: "0.25%",
    unit: "per payment",
    body: "At most US$0.50 a payment, network fees included. 0.15% above US$20,000 a month. Cards take 1.5% to 3.5%.",
    source: true,
  },
  {
    who: "Shop, optional",
    price: "US$9",
    unit: "a month",
    body: "SaySix Pro: a verified shop name on the phone, tills for several staff, sales export and refunds on record.",
  },
];

const PHASES = [
  {
    when: "Dec 2026",
    title: "Built on testnet",
    body: "Contract, till, phone page, USDC and passkey payments. Open source, with tests and a demo.",
    done: true,
  },
  {
    when: "Jan to Mar 2027",
    title: "Ready for mainnet",
    body: "Independent audit, fee relayer, verified shop names and passkey recovery. Apply to the Stellar Community Fund.",
  },
  {
    when: "Apr to Jun 2027",
    title: "Pilot",
    body: "One wallet partner and 20 shops in one city in Colombia or El Salvador, couriers and phone orders included.",
  },
  {
    when: "Jul to Dec 2027",
    title: "Grow",
    body: "Open Pro, add a second wallet and a second country.",
  },
];

export function BusinessPlan() {
  return (
    <section id="plan" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="business model"
        title="Free for buyers. A small fee for shops,"
        accent="shown before you pay."
        lead="This is the plan, not a running business. No shop uses SaySix yet, and the testnet contract takes no fee today."
      />

      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {PRICES.map((p, i) => (
          <Reveal key={p.who} delay={i * 0.06} className="flex">
            <li className="card flex w-full flex-col p-6">
              <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-faint">{p.who}</span>
              <p className="mt-6 text-[40px] font-semibold leading-none tracking-[-0.04em]">
                {p.price}
                {p.unit && (
                  <span className="ml-2 text-[15px] font-normal tracking-normal text-white/40">{p.unit}</span>
                )}
              </p>
              <p className="mt-4 text-[14.5px] leading-[23px] text-white/50 text-pretty">
                {p.body}
                {p.source && (
                  <>
                    {" "}
                    <a
                      href={NERDWALLET}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[11px] text-faint underline decoration-white/15 underline-offset-2 hover:text-white"
                    >
                      source: NerdWallet ↗
                    </a>
                  </>
                )}
              </p>
            </li>
          </Reveal>
        ))}
      </ul>

      <p className="mt-5 max-w-[760px] font-mono text-[11.5px] leading-[19px] text-faint">
        On mainnet the contract would split each payment when the buyer approves: 99.75% to the shop and 0.25%
        to SaySix, in the same transaction. The rate is fixed when the contract is deployed, no admin can
        raise it, and the phone shows it before the buyer says yes.
      </p>

      <div className="mt-16 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:gap-16">
        <Reveal>
          <h3 className="max-w-[640px] text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-balance sm:text-[32px]">
            Go to market: start where people already hold dollars on Stellar.
          </h3>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="max-w-[420px] text-[15px] leading-[24px] text-white/55">
            MoneyGram's app keeps a USDC balance on Stellar in Colombia and El Salvador, with cash-out at
            MoneyGram locations.{" "}
            <a
              href={MONEYGRAM}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11px] text-faint underline decoration-white/15 underline-offset-2 hover:text-white"
            >
              source: Stellar ↗
            </a>{" "}
            SaySix would let that balance be spent at a shop. Wallets first, because they bring the buyers,
            then the shops near their users.
          </p>
        </Reveal>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PHASES.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.06} className="flex">
            <li className="card flex w-full flex-col p-6">
              <span className="flex items-center gap-2 font-mono text-[12px] text-faint">
                <span
                  className={`size-1.5 rounded-full ${p.done ? "bg-accent-solid" : "bg-white/25"}`}
                  aria-hidden="true"
                />
                {p.when}
                {p.done && <span className="text-accent-solid">· done</span>}
              </span>
              <h4 className="mt-6 text-[17px] font-medium tracking-[-0.015em]">{p.title}</h4>
              <p className="mt-2 text-[14px] leading-[22px] text-white/50 text-pretty">{p.body}</p>
            </li>
          </Reveal>
        ))}
      </ol>
      <p className="mt-5 max-w-[760px] font-mono text-[11.5px] leading-[19px] text-faint">
        What we will measure in the pilot: time from code to paid, payments per shop each week, and how many
        shops still use it after 30 days. The figures above are targets, not results.
      </p>
    </section>
  );
}
