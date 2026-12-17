import { Reveal } from "./Reveal.tsx";

/**
 * A section heading: a small mono label with a dot, a headline with one word
 * set in the serif italic, and a short grey paragraph that sits to the right on
 * wide screens. Left-aligned, never centred.
 */
export function SectionHead({
  label,
  title,
  accent,
  after,
  lead,
  children,
}: {
  label: string;
  title: string;
  accent: string;
  after?: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:gap-16">
      <Reveal>
        <span className="chip">
          <span className="size-1.5 rounded-full bg-accent-solid" aria-hidden="true" />
          {label}
        </span>
        <h2 className="mt-6 max-w-[760px] text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-balance sm:text-[52px]">
          {title}{" "}
          <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.015em]">{accent}</span>
          {after}
        </h2>
      </Reveal>
      <Reveal delay={0.08} className="lg:pb-2">
        <p className="max-w-[420px] text-[16px] leading-[26px] text-white/55">{lead}</p>
        {children}
      </Reveal>
    </div>
  );
}
