/**
 * A section heading in two tones: the claim in white, the reason in grey, at
 * the same size. Left-aligned, never centred.
 */
export function SectionHead({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <h2 className="max-w-[900px] text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-balance sm:text-h2">
        {title} <span className="text-muted sm:block">{lead}</span>
      </h2>
      {children}
    </div>
  );
}
