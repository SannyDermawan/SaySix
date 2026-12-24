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

/** "1 minute", "5 minutes", "90 seconds": a rule's length in words. */
export function durationText(seconds: number): string {
  if (seconds % 60 !== 0) return `${seconds} seconds`;
  const m = seconds / 60;
  return m === 1 ? "1 minute" : `${m} minutes`;
}
