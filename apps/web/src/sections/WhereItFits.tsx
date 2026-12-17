const PLACES = [
  {
    title: "Checkout on a laptop",
    body: "The shop page shows a box for six digits. Your phone stays in your hand. No wallet pop-up on a shared screen.",
  },
  {
    title: "Ordering by phone",
    body: "Read the code to the person taking the order. They charge it, you approve it, without sharing an address out loud.",
  },
  {
    title: "A counter without a scanner",
    body: "Any tablet with a browser can be the till. Nothing to print, nothing to point a camera at.",
  },
];

export function WhereItFits() {
  return (
    <section id="fits" className="mx-auto max-w-content px-5 py-24 sm:px-8 lg:py-40">
      <h2 className="text-h2">Where it fits</h2>
      <p className="mt-3 max-w-[560px] text-muted">
        Places where a QR code is awkward and an address is too long to say. Ideas, not customers.
      </p>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {PLACES.map((p) => (
          <li key={p.title} className="rounded-panel border border-line bg-surface-1 p-6">
            <h3 className="text-[18px] font-semibold tracking-[-0.2px]">{p.title}</h3>
            <p className="mt-2 text-small text-muted">{p.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-[640px] text-micro text-faint">
        Paying with a six-digit code is already a habit elsewhere: Poland's BLIK reports{" "}
        <span className="text-muted">2.9 billion transactions in 2025</span> (
        <a
          href="https://www.blik.com/en/nearly-3-bn-blik-transactions-in-2025-and-over-2-m-new-users"
          target="_blank"
          rel="noreferrer"
          className="underline decoration-line-strong underline-offset-2 hover:text-text"
        >
          BLIK press release, 17 Feb 2026
        </a>
        ). That is BLIK's number, not ours. SaySix is not affiliated with BLIK.
      </p>
    </section>
  );
}
