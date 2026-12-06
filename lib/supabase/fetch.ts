/** A Supabase request gives up after this long instead of hanging the page. */
export const SUPABASE_TIMEOUT_MS = 8000;

/** `fetch` with a time limit, passed to every Supabase client. */
export const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(SUPABASE_TIMEOUT_MS);
  return fetch(input, {
    ...init,
    signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
};

/**
 * True when Supabase could not be reached at all (no network, wrong project URL,
 * timeout). That is not an answer about the user's password, so it must not be
 * shown as "wrong password".
 */
export function isUnreachable(
  error: { status?: number; name?: string } | null | undefined,
): boolean {
  return !!error && (error.status === 0 || error.name === "AuthRetryableFetchError");
}

export const UNREACHABLE_MESSAGE =
  "Sunucuya şu an ulaşılamıyor. İnternet bağlantını kontrol edip tekrar dene.";
