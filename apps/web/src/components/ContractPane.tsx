import { formatAmount, formatCode, matchMark, txUrl, type MatchMark } from "@saysix/client";
import type { PayView } from "../flows/usePayFlow.ts";
import type { TillView } from "../flows/useTillFlow.ts";
import { MatchMarkIcon } from "./MatchMarkIcon.tsx";

type RowState = "idle" | "pending" | "done" | "stopped";

interface Row {
  call: string;
  detail: string;
  state: RowState;
  mark?: MatchMark;
  hash?: string;
}

type SessionState = "None" | "Opening" | "Open" | "Charged" | "Paid" | "Expired" | "Cancelled" | "Rejected";

/**
 * What the contract holds for this code, as the two screens read it. Both
 * screens' states come from the contract, so this is the same session seen
 * from the middle.
 */
export function describeSession(pay: PayView, till: TillView, tillCode: string) {
  const code =
    "code" in pay && typeof pay.code === "number"
      ? formatCode(pay.code)
      : tillCode.length === 6
        ? tillCode
        : null;
  const charge =
    "charge" in pay
      ? { id: pay.charge.id, amount: pay.charge.amount, label: pay.charge.label }
      : "charge" in till
        ? { id: till.charge.id, amount: till.charge.amount, label: till.charge.label }
        : null;
  const paidHash =
    pay.step === "paid" ? pay.hash : till.step === "paid" ? (till.hash ?? undefined) : undefined;
  const rejected = till.step === "declined" && till.reason === "rejected";
  const paid = pay.step === "paid" || till.step === "paid";

  const openState: RowState =
    pay.step === "start" || pay.step === "wallet" ? "idle" : pay.step === "opening" ? "pending" : "done";
  const chargeState: RowState = charge ? "done" : till.step === "charging" ? "pending" : "idle";
  const approveState: RowState = paid
    ? "done"
    : rejected || pay.step === "ended"
      ? "stopped"
      : pay.step === "approving" || pay.step === "rejecting"
        ? "pending"
        : "idle";

  const rows: Row[] = [
    {
      call: "open_code",
      detail:
        code && openState !== "idle" ? `code ${code.slice(0, 3)} ${code.slice(3)}` : "phone shows a code",
      state: openState,
    },
    {
      call: "charge",
      detail: charge ? `${formatAmount(charge.amount)} XLM · ${charge.label}` : "till types code and amount",
      state: chargeState,
      mark: charge ? matchMark(charge.id) : undefined,
    },
    {
      call: pay.step === "rejecting" || rejected ? "reject" : "approve",
      detail: paid
        ? `${charge ? formatAmount(charge.amount) : ""} XLM moved to the till`
        : rejected
          ? "phone said no, nothing moved"
          : pay.step === "ended"
            ? `code ${pay.reason}, nothing moved`
            : pay.step === "approving"
              ? "phone signs the yes"
              : "only the phone can say yes",
      state: approveState,
      hash: paidHash,
    },
  ];

  const state: SessionState = paid
    ? "Paid"
    : rejected
      ? "Rejected"
      : pay.step === "ended"
        ? pay.reason === "expired"
          ? "Expired"
          : "Cancelled"
        : charge
          ? "Charged"
          : openState === "done"
            ? "Open"
            : openState === "pending"
              ? "Opening"
              : "None";
  return { code, rows, state };
}

export function ContractPane({
  pay,
  till,
  tillCode,
  live,
}: {
  pay: PayView;
  till: TillView;
  tillCode: string;
  live: boolean;
}) {
  const { code, rows, state } = describeSession(pay, till, tillCode);
  return (
    <div className="flex h-full flex-col p-5" aria-live="polite">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-micro text-faint">Session</p>
          <p className="mt-1 text-[22px] font-medium leading-7 tracking-[-0.03em] tabular">
            {code ? (
              <span className="flex gap-2">
                <span>{code.slice(0, 3)}</span>
                <span>{code.slice(3)}</span>
              </span>
            ) : (
              <span className="text-faint">— — —</span>
            )}
          </p>
        </div>
        <StatePill state={state} />
      </div>

      <ol className="relative mt-6 flex flex-col gap-5">
        <span className="absolute bottom-3 left-[5px] top-3 w-px bg-line" aria-hidden="true" />
        {rows.map((r) => (
          <li key={r.call} className="relative grid grid-cols-[11px_1fr] gap-3.5">
            <Dot state={r.state} />
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3">
                <span className={`font-mono text-[13px] ${r.state === "idle" ? "text-faint" : "text-text"}`}>
                  {r.call}()
                </span>
                {r.mark && <MatchMarkIcon mark={r.mark} size="sm" />}
                {r.hash &&
                  (live ? (
                    <a
                      href={txUrl(r.hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-micro text-muted underline decoration-line-strong underline-offset-2 hover:text-text"
                    >
                      {r.hash.slice(0, 6)}…{r.hash.slice(-4)} ↗
                    </a>
                  ) : (
                    <span className="text-micro text-faint">tx link when live</span>
                  ))}
              </div>
              <p className={`mt-0.5 truncate text-small ${r.state === "idle" ? "text-faint" : "text-muted"}`}>
                {r.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-auto border-t border-line-soft pt-4 text-micro leading-5 text-faint">
        The phone and the till never talk to each other. Each one only reads and writes this contract.
      </p>
    </div>
  );
}

function Dot({ state }: { state: RowState }) {
  const cls =
    state === "done"
      ? "border-text bg-text"
      : state === "pending"
        ? "border-accent bg-accent animate-pulse"
        : state === "stopped"
          ? "border-error bg-bg"
          : "border-line-strong bg-surface-1";
  return <span className={`relative mt-[5px] size-[11px] rounded-full border ${cls}`} aria-hidden="true" />;
}

function StatePill({ state }: { state: SessionState }) {
  const tone =
    state === "Paid"
      ? "text-paid border-paid/25 bg-paid/[0.06]"
      : state === "Charged"
        ? "text-accent border-accent/25 bg-accent/[0.06]"
        : state === "Open" || state === "Opening"
          ? "text-text border-line-strong bg-white/[0.04]"
          : state === "None"
            ? "text-faint border-line"
            : "text-error border-error/25 bg-error/[0.05]";
  return (
    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-micro ${tone}`}>
      {state === "None" ? "no session" : state.toLowerCase()}
    </span>
  );
}
