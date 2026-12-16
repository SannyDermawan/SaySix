import type { TxStatus } from "@saysix/client";

const STEPS: { id: TxStatus; label: string }[] = [
  { id: "preparing", label: "Preparing" },
  { id: "waiting-signature", label: "Signing" },
  { id: "sent", label: "Sent" },
  { id: "confirmed", label: "Confirmed" },
];

/** Shows where a transaction is. Only "Confirmed" means it happened. */
export function TxSteps({ status }: { status: TxStatus }) {
  const at = STEPS.findIndex((s) => s.id === status);
  return (
    <ol className="flex items-center gap-1.5 text-micro text-faint" aria-label="Transaction progress">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-1.5" aria-current={i === at ? "step" : undefined}>
          <span
            className={`size-1.5 rounded-full ${i < at ? "bg-muted" : i === at ? "bg-accent animate-pulse" : "bg-line-strong"}`}
            aria-hidden="true"
          />
          <span className={i === at ? "text-text" : i < at ? "text-muted" : ""}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
