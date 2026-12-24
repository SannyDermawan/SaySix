import { toSaySixError, type SaySixError } from "../errors.ts";
import type { Session } from "./types.ts";

export interface WatchOptions {
  intervalMs?: number;
  signal?: AbortSignal;
  onError?: (e: SaySixError) => void;
}

/**
 * Calls `read` every `intervalMs` until stopped or the signal aborts, and
 * `onChange` whenever the session changes. Pauses while the page is hidden.
 * Returns the function that stops it.
 */
export function pollSession(
  read: () => Promise<Session | null>,
  onChange: (session: Session | null) => void,
  options: WatchOptions = {},
): () => void {
  const interval = options.intervalMs ?? 1000;
  let stopped = false;
  let last = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
  options.signal?.addEventListener("abort", stop);
  const tick = async () => {
    if (stopped) return;
    const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
    if (!hidden) {
      try {
        const session = await read();
        const key = JSON.stringify(session, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v));
        if (!stopped && key !== last) {
          last = key;
          onChange(session);
        }
      } catch (e) {
        options.onError?.(toSaySixError(e));
      }
    }
    if (!stopped) timer = setTimeout(tick, interval);
  };
  void tick();
  return stop;
}
