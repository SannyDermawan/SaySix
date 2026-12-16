import { TESTNET, txUrl } from "@saysix/client";
import deployment from "../../../../deployments/testnet.json" with { type: "json" };

const GITHUB = "https://github.com/SannyDermawan/SaySix";

export function Proof() {
  const demoTxs = deployment.demoTxs as { label: string; hash: string }[];
  return (
    <section id="proof" className="mx-auto max-w-content px-5 py-24 sm:px-8 lg:py-40">
      <h2 className="text-h2">Check it yourself</h2>
      <p className="mt-3 max-w-[560px] text-muted">
        Everything here can be checked on the public testnet explorer.
      </p>
      <dl className="mt-12 grid gap-px overflow-hidden rounded-panel border border-line bg-line md:grid-cols-2">
        <div className="bg-surface-1 p-6">
          <dt className="text-small text-muted">Contract on testnet</dt>
          <dd className="mt-2 break-all font-mono text-small">
            {TESTNET.contractId ? (
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${TESTNET.contractId}`}
                target="_blank"
                rel="noreferrer"
                className="underline decoration-line-strong underline-offset-2 hover:text-accent"
              >
                {TESTNET.contractId}
              </a>
            ) : (
              "Not deployed yet"
            )}
          </dd>
        </div>
        <div className="bg-surface-1 p-6">
          <dt className="text-small text-muted">Run the whole flow from a terminal</dt>
          <dd className="mt-2 font-mono text-small">npm install && npm run demo</dd>
        </div>
        {demoTxs.length > 0 && (
          <div className="bg-surface-1 p-6 md:col-span-2">
            <dt className="text-small text-muted">A real payment from the demo script</dt>
            <dd className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-small">
              {demoTxs.map((t) => (
                <a
                  key={t.hash}
                  href={txUrl(t.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line-strong underline-offset-2 hover:text-accent"
                >
                  {t.label} ↗
                </a>
              ))}
            </dd>
          </div>
        )}
        <div className="bg-surface-1 p-6 md:col-span-2">
          <dt className="text-small text-muted">What it is not</dt>
          <dd className="mt-2 text-small text-muted">
            Testnet only, with test XLM that has no value. Not audited. The shop name is whatever the till
            typed, not verified. Anyone can send a charge to an open code; it only moves money if the phone
            approves it. Both sides pay small network fees. Source on{" "}
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="text-text underline decoration-line-strong underline-offset-2"
            >
              GitHub
            </a>
            .
          </dd>
        </div>
      </dl>
    </section>
  );
}
