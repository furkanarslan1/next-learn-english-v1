// Membership plans. The database enforces the same limits (migration 1600);
// keep the two in step.

export type Plan = "free" | "pro" | "gold";

export const PLAN_ORDER: Plan[] = ["free", "pro", "gold"];

export const PLAN_NAME: Record<Plan, string> = { free: "Ücretsiz", pro: "Pro", gold: "Gold" };

/** Active decks at the same time; null = unlimited. */
export const DECK_LIMIT: Record<Plan, number | null> = { free: 1, pro: 5, gold: null };

/** Practice games per day on the free plan (counted on the phone; practice saves nothing). */
export const FREE_PRACTICE_PER_DAY = 3;

/** Open friend duels the free plan may have at once (random duels are free). */
export const FREE_OPEN_DUELS = 1;

/** Grammar levels the free plan can study. */
export const FREE_GRAMMAR_LEVELS = ["A1", "A2"];

/** Shown prices; the store's own price (in the user's currency) wins when available. */
export const PLAN_PRICE: Record<Exclude<Plan, "free">, { monthly: string; yearly: string }> = {
  pro: { monthly: "₺49", yearly: "₺299" },
  gold: { monthly: "₺89", yearly: "₺549" },
};

export const PLAN_FEATURES: Record<Plan, string[]> = {
  free: ["Aynı anda 1 deste", `Günde ${FREE_PRACTICE_PER_DAY} pratik oyunu`, "A1–A2 gramer konuları", "1 açık arkadaş düellosu", "Rastgele rakiple düello"],
  pro: ["Aynı anda 5 deste", "Sınırsız pratik oyunu", "Tüm gramer konuları", "Zorlandıklarım", "Sınırsız arkadaş düellosu"],
  gold: ["Sınırsız deste", "Pro'daki her şey", "Gelecek yeni özellikler önce Gold'a"],
};

/** The plan in force: a paid plan whose time ran out counts as free. */
export function effectivePlan(
  profile: { plan?: string | null; plan_expires_at?: string | null } | null | undefined,
  now = Date.now(),
): Plan {
  const plan = profile?.plan;
  if (plan !== "pro" && plan !== "gold") return "free";
  if (profile?.plan_expires_at && Date.parse(profile.plan_expires_at) <= now) return "free";
  return plan;
}

export function isPaid(plan: Plan) {
  return plan !== "free";
}

export function canStartDeck(plan: Plan, activeDecks: number) {
  const limit = DECK_LIMIT[plan];
  return limit === null || activeDecks < limit;
}

export function canStudyGrammarLevel(plan: Plan, level: string) {
  return isPaid(plan) || FREE_GRAMMAR_LEVELS.includes(level);
}

/** The plan to suggest when `plan` hits a limit. */
export function nextPlan(plan: Plan): Plan | null {
  return plan === "free" ? "pro" : plan === "pro" ? "gold" : null;
}

/** Day key (local date) for the free practice counter. */
export function dayKey(now = new Date()) {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}
