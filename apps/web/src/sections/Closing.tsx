import { Link } from "react-router-dom";

export function Closing() {
  return (
    <section className="mx-auto max-w-content px-5 pb-24 pt-8 sm:px-8 lg:pb-40">
      <div className="rounded-panel border border-line bg-surface-1 px-6 py-16 text-center sm:px-12">
        <h2 className="text-h1-sm sm:text-h1">Six digits. Your yes.</h2>
        <p className="mx-auto mt-4 max-w-[440px] text-muted">
          Open the till on a laptop and the phone page on your phone. They only talk through the contract.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/till"
            className="inline-flex h-12 items-center rounded-button bg-accent px-5 font-medium text-on-accent hover:bg-[#ffdb4d]"
          >
            Open the till
          </Link>
          <Link
            to="/pay"
            className="inline-flex h-12 items-center rounded-button border border-line-strong bg-surface-3 px-5 font-medium hover:bg-[#202124]"
          >
            Open the phone page
          </Link>
        </div>
      </div>
      <footer className="mt-16 flex flex-wrap justify-between gap-4 text-micro text-faint">
        <span>SaySix · built for Stellar Hacks: Full Orbit · MIT license</span>
        <span>Stellar testnet only. Not audited.</span>
      </footer>
    </section>
  );
}
