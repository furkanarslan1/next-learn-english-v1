// In-app subscriptions through RevenueCat (App Store and Google Play with one API).
// The phone only buys; the plan that unlocks features lives on the profile and is
// written by the sync-plan edge function after it asks RevenueCat itself, so a
// tampered app cannot grant itself a plan.
//
// Off (paywall shows "yakında") when: on the web, in Expo Go, or without the
// EXPO_PUBLIC_REVENUECAT_IOS_KEY / EXPO_PUBLIC_REVENUECAT_ANDROID_KEY keys.
// RevenueCat setup: entitlements "pro" and "gold"; one current offering with the
// packages pro_monthly, pro_yearly, gold_monthly, gold_yearly.

import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import Purchases, { type CustomerInfo, type PurchasesPackage } from "react-native-purchases";
import { invalidate } from "./memo";
import type { Plan } from "./shared";
import { supabase } from "./supabase";

const API_KEY =
  Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : Platform.OS === "android"
      ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
      : undefined;

export const purchasesAvailable =
  !!API_KEY && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export const PACKAGE_IDS = ["pro_monthly", "pro_yearly", "gold_monthly", "gold_yearly"] as const;
export type PackageId = (typeof PACKAGE_IDS)[number];

let configuredFor: string | null = null;

/** Ties purchases to the signed-in Supabase user (null on sign-out). */
export async function identifyPurchaser(userId: string | null) {
  if (!purchasesAvailable || !API_KEY) return;
  if (!configuredFor) {
    if (!userId) return;
    Purchases.configure({ apiKey: API_KEY, appUserID: userId });
    configuredFor = userId;
  } else if (userId && userId !== configuredFor) {
    await Purchases.logIn(userId);
    configuredFor = userId;
  } else if (!userId) {
    await Purchases.logOut().catch(() => {}); // already anonymous
    configuredFor = "anonymous";
  }
}

function storePlan(info: CustomerInfo): Plan {
  const active = info.entitlements.active;
  return active.gold ? "gold" : active.pro ? "pro" : "free";
}

/** Asks the server to read the store state and save it on the profile. */
export async function syncPlan() {
  const { error } = await supabase.functions.invoke("sync-plan", { method: "POST" });
  invalidate("user:");
  if (error) throw new Error("Üyelik bilgisi güncellenemedi. Biraz sonra tekrar dene.");
}

/**
 * Renewals, cancellations and refunds happen in the store. On start the phone's
 * store info is compared with the profile; only a mismatch costs a sync call.
 */
/** Returns true when the profile's plan was updated. */
export async function syncPlanIfChanged(profilePlan: Plan): Promise<boolean> {
  if (!purchasesAvailable || !configuredFor || configuredFor === "anonymous") return false;
  try {
    const info = await Purchases.getCustomerInfo();
    if (storePlan(info) === profilePlan) return false;
    await syncPlan();
    return true;
  } catch {
    // Offline or store unavailable: the profile's plan stays in force.
    return false;
  }
}

export async function getPackages(): Promise<Partial<Record<PackageId, PurchasesPackage>>> {
  const offerings = await Purchases.getOfferings();
  const found: Partial<Record<PackageId, PurchasesPackage>> = {};
  for (const pkg of offerings.current?.availablePackages ?? []) {
    if ((PACKAGE_IDS as readonly string[]).includes(pkg.identifier)) found[pkg.identifier as PackageId] = pkg;
  }
  return found;
}

/** Buys a package; false when the user cancelled the store sheet. */
export async function buy(pkg: PurchasesPackage): Promise<boolean> {
  try {
    // Google Play needs the current subscription to switch plans (iOS does it itself).
    // Play ids look like "subscription:baseplan"; the change needs the subscription id.
    let change = null;
    if (Platform.OS === "android") {
      const current = (await Purchases.getCustomerInfo()).activeSubscriptions[0]?.split(":")[0];
      if (current && current !== pkg.product.identifier.split(":")[0]) change = { oldProductIdentifier: current };
    }
    await Purchases.purchasePackage(pkg, null, change);
  } catch (e) {
    if ((e as { userCancelled?: boolean | null }).userCancelled) return false;
    throw new Error("Satın alma tamamlanamadı. Tekrar dene.");
  }
  // Paid: a failed sync must not look like a failed purchase. The next app
  // start syncs again (syncPlanIfChanged).
  await syncPlan().catch(() => {});
  return true;
}

export async function restore() {
  await Purchases.restorePurchases();
  await syncPlan();
}
