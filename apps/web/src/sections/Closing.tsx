import { Link } from "react-router-dom";

export function Closing() {
  return (
    <section className="page pb-24 pt-4 lg:pb-32 lg:pt-8">
      <div className="flex flex-col gap-10 border-t border-line pt-16 lg:flex-row lg:items-end lg:justify-between lg:pt-24">
        <h2 className="text-[44px] font-semibold leading-[1.04] tracking-[-0.04em] sm:text-display">
          Six digits.
          <br />
          <span className="text-muted">Your yes.</span>
        </h2>
        <div className="max-w-[380px]">
          <p className="text-[15px] leading-6 text-muted">
            Open the till on a laptop and the phone page on your phone. They only talk through the contract.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/till"
              className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-medium text-on-primary transition-colors duration-[160ms] ease-link hover:bg-white"
            >
              Open the till
            </Link>
            <Link
              to="/pay"
              className="inline-flex h-10 items-center rounded-full border border-line bg-white/[0.04] px-5 text-[14px] font-medium transition-colors duration-[160ms] ease-link hover:bg-white/[0.08]"
            >
              Open the phone page
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
