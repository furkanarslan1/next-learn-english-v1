// A tiny in-memory cache for per-user data (progress, duels), in the spirit of
// react-query: requests for the same key share one promise, results stay fresh
// for a while (switching tabs costs nothing), and every save invalidates them.

type Entry = { at: number; promise: Promise<unknown> };
const store = new Map<string, Entry>();

export function memo<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.promise as Promise<T>;
  const promise = load();
  store.set(key, { at: Date.now(), promise });
  // A failed request is not cached: the next call tries again.
  promise.catch(() => {
    if (store.get(key)?.promise === promise) store.delete(key);
  });
  return promise;
}

/** Forgets cached entries whose key starts with `prefix` (all of them by default). */
export function invalidate(prefix = "") {
  for (const key of [...store.keys()]) if (key.startsWith(prefix)) store.delete(key);
}
