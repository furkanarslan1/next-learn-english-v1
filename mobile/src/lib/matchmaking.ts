// "Rastgele rakip": asks the server every few seconds for someone else who is
// searching right now (no live connection). After SEARCH_MS without a match the
// player gets a real player's recorded game instead.

import { cancelRandomDuel, findRandomDuel, replayDuel } from "./api";
import { invalidate } from "./memo";

export const SEARCH_MS = 15_000;
const POLL_MS = 3_000;

export type Search = {
  /** Resolves with the duel to open, or null when cancelled. */
  result: Promise<string | null>;
  cancel: () => void;
};

export function searchOpponent(): Search {
  let cancelled = false;
  let wake: (() => void) | null = null;
  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const t = setTimeout(resolve, ms);
      wake = () => {
        clearTimeout(t);
        resolve();
      };
    });

  const run = async (): Promise<string | null> => {
    const end = Date.now() + SEARCH_MS;
    while (!cancelled && Date.now() < end) {
      const r = await findRandomDuel();
      if (r.status === "matched" && r.duel_id) {
        invalidate("user:");
        return r.duel_id;
      }
      await sleep(POLL_MS);
    }
    if (cancelled) {
      // Someone may have matched us just before we left.
      const late = await cancelRandomDuel().catch(() => null);
      if (late) invalidate("user:");
      return late;
    }
    return replayDuel();
  };

  return {
    result: run(),
    cancel: () => {
      cancelled = true;
      wake?.();
    },
  };
}
