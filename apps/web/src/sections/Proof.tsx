import { useState } from "react";
import { TESTNET, txUrl } from "@saysix/client";
import deployment from "../../../../deployments/testnet.json" with { type: "json" };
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
    <section id="proof" className="page py-20 lg:py-28">
      <SectionHead title="Check it yourself." lead="Every transaction is public on testnet." />

      <div className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
        <div className="overflow-hidden rounded-[14px] border border-line bg-surface-1">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
            <p className="text-small font-medium">Transactions</p>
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
              <tr className="text-micro text-faint">
                <th className="px-5 py-2.5 font-normal">Call</th>
                <th className="hidden px-5 py-2.5 font-normal sm:table-cell">What happened</th>
                <th className="px-5 py-2.5 text-right font-normal">Transaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft border-t border-line-soft">
              {rows.map((r) => (
                <tr key={r.hash} className="transition-colors hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-mono text-micro text-text">{r.call}</td>
                  <td className="hidden px-5 py-3 text-muted sm:table-cell">{r.what}</td>
                  <td className="px-5 py-3 text-right">
                    <a
                      href={txUrl(r.hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-micro text-muted underline decoration-line-strong underline-offset-2 hover:text-text"
                    >
                      {r.hash.slice(0, 8)}…{r.hash.slice(-6)} ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-[14px] border border-line bg-surface-1 p-5">
            <p className="text-small font-medium">Run the whole flow from a terminal</p>
            <p className="mt-1 text-small text-muted">
              No .env, no Rust and no wallet. It makes two Friendbot accounts and pays on testnet.
            </p>
            <CopyLine text={COMMAND} />
          </div>
          <div className="px-1">
            <p className="text-small font-medium">What it is not</p>
            <ul className="mt-3 space-y-2 text-small text-muted">
              {NOT.map((n) => (
                <li key={n} className="flex gap-3">
                  <span className="mt-[9px] h-px w-2.5 shrink-0 bg-faint" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex text-small text-text underline decoration-line-strong underline-offset-2"
            >
              Source on GitHub ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function CopyLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 flex items-center justify-between gap-3 rounded-[9px] border border-line bg-black/40 py-1.5 pl-3.5 pr-1.5">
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
