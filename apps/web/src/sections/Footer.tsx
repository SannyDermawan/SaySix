import { Link } from "react-router-dom";
import { TESTNET } from "@saysix/client";

const GITHUB = "https://github.com/SannyDermawan/SaySix";
const CONTRACT = `https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`;

type Item = { label: string; href: string; kind: "anchor" | "route" | "external" };

const COLUMNS: { title: string; items: Item[] }[] = [
  {
    title: "Product",
    items: [
      { label: "How it works", href: "#how", kind: "anchor" },
      { label: "Try to cheat", href: "#cheat", kind: "anchor" },
      { label: "Where it fits", href: "#fits", kind: "anchor" },
      { label: "Proof", href: "#proof", kind: "anchor" },
    ],
  },
  {
    title: "Use it",
    items: [
      { label: "Till", href: "/till", kind: "route" },
      { label: "Phone page", href: "/pay", kind: "route" },
    ],
  },
  {
    title: "Developers",
    items: [
      { label: "Source code", href: GITHUB, kind: "external" },
      { label: "For judges", href: `${GITHUB}#for-judges`, kind: "external" },
      { label: "AGENTS.md", href: `${GITHUB}/blob/main/AGENTS.md`, kind: "external" },
      { label: "Contract", href: CONTRACT, kind: "external" },
    ],
  },
];

const LINK = "text-[14px] text-muted transition-colors duration-[160ms] ease-link hover:text-text";

function FooterLink({ item }: { item: Item }) {
  if (item.kind === "route")
    return (
      <Link to={item.href} className={LINK}>
        {item.label}
      </Link>
    );
  if (item.kind === "anchor")
    return (
      <a href={item.href} className={LINK}>
        {item.label}
      </a>
    );
  return (
    <a href={item.href} target="_blank" rel="noreferrer" className={`${LINK} inline-flex items-center gap-1`}>
      {item.label}
      <span aria-hidden="true" className="text-faint">
        ↗
      </span>
    </a>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line-soft">
      <div className="page pb-10 pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-20">
          <div className="max-w-[320px]">
            <Link to="/" className="inline-flex items-center gap-2.5" aria-label="SaySix home">
              <span className="grid size-6 place-items-center rounded-[6px] bg-brand-gradient text-[13px] font-semibold text-on-accent">
                6
              </span>
              <span className="text-[16px] font-semibold tracking-[-0.02em]">SaySix</span>
            </Link>
            <p className="mt-4 text-[14px] leading-6 text-muted">
              Pay with six digits. A payment code for Stellar, settled by a Soroban contract.
            </p>
            <a
              href={CONTRACT}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-micro text-muted transition-colors hover:text-text"
            >
              <span className="size-1.5 rounded-full bg-paid" aria-hidden="true" />
              Live on Stellar testnet
            </a>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3 sm:gap-x-16">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-[13px] font-medium text-text">{col.title}</p>
                <ul className="mt-4 space-y-3">
                  {col.items.map((item) => (
                    <li key={item.label}>
                      <FooterLink item={item} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-line-soft pt-6 text-micro text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SaySix. MIT license.</p>
          <p>Built for Stellar Hacks: Full Orbit. Testnet only, not audited.</p>
        </div>
      </div>
    </footer>
  );
}
