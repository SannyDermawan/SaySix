import { useState } from "react";
import { TESTNET, txUrl } from "@saysix/client";
import deployment from "../../../../deployments/testnet.json" with { type: "json" };
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";

const GITHUB = "https://github.com/SannyDermawan/SaySix";
const COMMAND = "npm install && npm run demo";

const NOT = [
  "Testnet only, with test XLM that has no value.",
  "Not audited.",
  "The shop name is whatever the till typed. It is not verified.",
  "Anyone can send a charge to an open code. Money only moves if the phone approves that exact charge.",
  "Both sides pay small network fees.",
];

export function Proof() {
  const rows: { call: string; what: string; hash: string }[] = [
    { call: "upload", what: "Contract code uploaded", hash: deployment.uploadTx },
    { call: "deploy", what: "Contract created", hash: deployment.deployTx },
    { call: "extend_ttl", what: "Storage kept alive for about 180 days", hash: deployment.extendTx },
    ...(deployment.demoTxs as { label: string; hash: string }[]).map((t, i) => ({
      call: ["open_code", "charge", "approve"][i] ?? "call",
      what: t.label,
      hash: t.hash,
    })),
  ];
  return (
    <section id="proof" className="page scroll-mt-6 py-16 lg:scroll-mt-0 lg:py-24">
      <SectionHead
        label="proof / public ledger"
        title="Don't take our word."
        accent="Check it."
        lead="Every call below happened on Stellar testnet and anyone can open it. The contract's code is in the repo, next to the tests."
      />

      <Reveal
        delay={0.05}
        className="mt-12 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-stretch"
      >
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-3.5">
            <p className="micro-label">transactions</p>
            <a
              href={`https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 truncate font-mono text-micro text-muted hover:text-text"
            >
              {TESTNET.contractId} ↗
            </a>
          </div>
          <table className="w-full text-left text-small">
            <thead>
              <tr className="font-mono text-[11px] text-faint">
                <th className="px-5 py-2.5 font-normal">Call</th>
                <th className="hidden px-5 py-2.5 font-normal sm:table-cell">What happened</th>
                <th className="px-5 py-2.5 text-right font-normal">Transaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] border-t border-white/[0.05]">
              {rows.map((r) => (
                <tr key={r.hash} className="transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-mono text-[12px] text-white">{r.call}</td>
                  <td className="hidden px-5 py-3.5 text-white/50 sm:table-cell">{r.what}</td>
                  <td className="px-5 py-3.5 text-right">
                    <a
                      href={txUrl(r.hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[12px] text-accent-solid/80 hover:text-accent-solid"
                    >
                      {r.hash.slice(0, 8)}…{r.hash.slice(-6)} ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4">
          <div className="card p-6">
            <p className="micro-label">run it yourself</p>
            <p className="mt-4 text-[16px] font-medium tracking-[-0.01em]">The whole flow, from a terminal</p>
            <p className="mt-1.5 text-[14.5px] leading-[23px] text-white/50">
              No .env, no Rust and no wallet. It makes two Friendbot accounts and pays on testnet.
            </p>
            <CopyLine text={COMMAND} />
          </div>
          <div className="card flex-1 p-6">
            <p className="micro-label">what it is not</p>
            <ul className="mt-4 space-y-2.5 text-[14px] leading-[22px] text-white/50">
              {NOT.map((n) => (
                <li key={n} className="flex gap-3">
                  <span className="mt-[10px] h-px w-2.5 shrink-0 bg-white/25" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex font-mono text-[12px] text-white/70 hover:text-white"
            >
              Source on GitHub ↗
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-white/[0.07] bg-black/40 py-1.5 pl-3.5 pr-1.5">
      <code className="min-w-0 truncate font-mono text-[13px] text-text">
        <span className="select-none text-faint">$ </span>
        {text}
      </code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          });
        }}
        className="h-7 shrink-0 rounded-[6px] px-2.5 text-micro text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
