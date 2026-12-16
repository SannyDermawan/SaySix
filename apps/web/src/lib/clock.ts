import { useEffect, useState } from "react";

/**
 * Seconds left until `deadline` (ledger time), corrected by the offset between
 * the ledger clock and this device's clock at the last read.
 */
export function useSecondsLeft(deadline: number | null, ledgerNow: number | null): number | null {
  const [, tick] = useState(0);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (ledgerNow !== null) setOffset(ledgerNow - Date.now() / 1000);
  }, [ledgerNow]);
  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [deadline]);
  if (deadline === null) return null;
  return Math.max(0, Math.ceil(deadline - (Date.now() / 1000 + offset)));
}

export function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
