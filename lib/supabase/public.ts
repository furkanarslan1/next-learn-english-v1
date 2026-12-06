import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { fetchWithTimeout } from "./fetch";

/**
 * A client with no user session, for shared content only (words, decks, grammar).
 * It reads no cookies, so it can run inside `use cache` (see lib/content.ts).
 * Never use it for per-user data: it queries as the anon role.
 */
export function createPublicClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: fetchWithTimeout },
    },
  );
}
