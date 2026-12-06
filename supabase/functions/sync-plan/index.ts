// sync-plan: asks RevenueCat which plan the signed-in user has paid for and
// stores it on their profile (plan + plan_expires_at). The app calls it after a
// purchase or restore, and when the phone's store info and the profile disagree.
// No webhook needed (RevenueCat webhooks require a paid RevenueCat plan), and no
// cron: the database treats a plan past plan_expires_at as free.
// A plan given in the admin panel (plan_source = 'admin') is never lowered here.
//
// Secrets: REVENUECAT_SECRET_KEY (RevenueCat > API keys > secret key).
// Deploy:  supabase functions deploy sync-plan
// Entitlement ids in RevenueCat must be "pro" and "gold".

import { createClient } from "npm:@supabase/supabase-js@2";

const RANK: Record<string, number> = { free: 0, pro: 1, gold: 2 };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (!user) return json({ error: "not_authenticated" }, 401);

  const secret = Deno.env.get("REVENUECAT_SECRET_KEY");
  if (!secret) return json({ error: "not_configured" }, 503);

  // The app logs in to RevenueCat with the Supabase user id, so that is the app user id.
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!res.ok) return json({ error: "revenuecat_unreachable" }, 502);
  const body = await res.json();
  const entitlements: Record<string, { expires_date?: string | null }> = body?.subscriber?.entitlements ?? {};

  // The highest entitlement that is still active (null expiry = never expires).
  const now = Date.now();
  let plan = "free";
  let expires: string | null = null;
  for (const [id, e] of Object.entries(entitlements)) {
    if (!(id in RANK)) continue;
    const active = !e.expires_date || Date.parse(e.expires_date) > now;
    if (active && RANK[id] > RANK[plan]) {
      plan = id;
      expires = e.expires_date ?? null;
    }
  }

  // A plan the admin gave stays while it is in force, unless the store has a higher one.
  const { data: current } = await admin
    .from("profiles")
    .select("plan, plan_expires_at, plan_source")
    .eq("id", user.id)
    .maybeSingle();
  const granted =
    current?.plan_source === "admin" &&
    (!current.plan_expires_at || Date.parse(current.plan_expires_at) > now) &&
    (RANK[current.plan] ?? 0) >= RANK[plan];
  if (granted) return json({ plan: current.plan, plan_expires_at: current.plan_expires_at, source: "admin" });

  const { error } = await admin
    .from("profiles")
    .update({ plan, plan_expires_at: plan === "free" ? null : expires, plan_source: "store" })
    .eq("id", user.id);
  if (error) return json({ error: "save_failed" }, 500);

  return json({ plan, plan_expires_at: expires });
});
