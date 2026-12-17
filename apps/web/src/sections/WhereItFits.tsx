import { SectionHead } from "../components/SectionHead.tsx";

const PLACES = [
  {
    title: "Checkout on a laptop",
    body: "The shop page shows a box for six digits. Your phone stays in your hand, with no wallet pop-up on a shared screen.",
  },
  {
    title: "Ordering by phone",
    body: "Read the code to the person taking the order. They charge it and you approve it, without spelling out an address.",
  },
  {
    title: "A counter without a scanner",
    body: "Any tablet with a browser can be the till. There is nothing to print and nothing to point a camera at.",
  },
];

export function WhereItFits() {
  return (
    <section id="fits" className="page py-20 lg:py-28">
      <SectionHead title="Where it fits." lead="Where a QR is awkward and an address too long to say." />
      <ul className="mt-14 grid gap-10 sm:grid-cols-3 sm:gap-0">
        {PLACES.map((p, i) => (
          <li key={p.title} className={`sm:px-8 ${i === 0 ? "sm:pl-0" : "sm:border-l sm:border-line"}`}>
            <h3 className="text-[15px] font-medium">{p.title}</h3>
            <p className="mt-2 max-w-[340px] text-[15px] leading-6 text-muted text-pretty">{p.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-16 max-w-[720px] border-t border-line-soft pt-6 text-small text-faint">
        These are ideas, not customers. Paying with a six-digit code is already a habit elsewhere. Poland's
        BLIK reports <span className="text-muted">2.9 billion transactions in 2025</span> (
        <a
          href="https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-line-strong underline-offset-2 hover:text-text"
        >
          BLIK press release, 17 Feb 2026
        </a>
        ). That is BLIK's number, not ours, and SaySix is not affiliated with BLIK.
      </p>
    </section>
  );
}
