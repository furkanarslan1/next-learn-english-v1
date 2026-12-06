import { redirect } from "next/navigation";
import type { createClient } from "./server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * The signed-in user's id, or a redirect to /login.
 *
 * Uses getClaims() instead of getUser(): when the project signs JWTs with asymmetric
 * keys (the default for new Supabase projects) the token is verified locally against
 * a cached JWKS, so a server action no longer pays a round trip to Supabase Auth
 * before doing its real work. With legacy symmetric keys it falls back to a network
 * check, so it is never slower than before. Row Level Security still checks the same
 * token on every query.
 */
export async function requireUserId(supabase: ServerClient): Promise<string> {
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) redirect("/login");
  return id;
}
