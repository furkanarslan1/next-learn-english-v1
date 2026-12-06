// The signed-in user's plan and the free plan's daily practice counter.

import "expo-sqlite/localStorage/install";
import { router } from "expo-router";
import { Alert } from "react-native";
import { ApiError, getProfile } from "./api";
import { dayKey, effectivePlan, FREE_PRACTICE_PER_DAY, type Plan } from "./shared";

export async function getPlan(): Promise<Plan> {
  return effectivePlan(await getProfile());
}

// Practice saves nothing on the server, so its daily count lives on the phone.
// (Not a "content:" key: the content cache clears those.)
const PRACTICE_KEY = "meta:practice";

function todayCount() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRACTICE_KEY) ?? "null") as { day: string; count: number } | null;
    return saved?.day === dayKey() ? saved.count : 0;
  } catch {
    return 0;
  }
}

export function practiceLeft(plan: Plan) {
  return plan === "free" ? Math.max(0, FREE_PRACTICE_PER_DAY - todayCount()) : Infinity;
}

export function countPractice() {
  localStorage.setItem(PRACTICE_KEY, JSON.stringify({ day: dayKey(), count: todayCount() + 1 }));
}

const PLAN_CODES = new Set(["max_active_decks", "plan_required", "plan_required_duel"]);

/**
 * Opens the plans screen with the reason on top. Straight navigation, not a
 * button inside an Alert: navigating from an Alert callback can be lost on Android.
 */
export function showPlans(reason?: string) {
  router.push(reason ? { pathname: "/plans", params: { reason } } : "/plans");
}

/** Shows an error; a plan limit opens the plans screen instead. */
export function alertError(title: string, e: unknown) {
  const message = e instanceof Error ? e.message : "";
  if (e instanceof ApiError && PLAN_CODES.has(e.code)) showPlans(message);
  else Alert.alert(title, message);
}

/** For a locked feature: opens the plans screen with the reason. */
export function askUpgrade(message: string) {
  showPlans(message);
}
