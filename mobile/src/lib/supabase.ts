import "expo-sqlite/localStorage/install";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import type { Database } from "./shared";

// Same project as the web app. Both values are public (the publishable key only
// allows what Row Level Security allows). Set them in mobile/.env.local.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error("EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set (mobile/.env.local).");
}

// A request gives up after this long instead of hanging the screen.
const TIMEOUT_MS = 10_000;
const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  init?.signal?.addEventListener("abort", () => controller.abort());
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
};

export const supabase = createClient<Database>(url, key, {
  auth: {
    // The session is kept on the device (SQLite-backed localStorage).
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: { fetch: fetchWithTimeout },
});

// Refresh the session only while the app is in the foreground.
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** True when the server couldn't be reached at all (not an answer about the request). */
export function isNetworkError(error: { status?: number; name?: string; message?: string } | null | undefined) {
  return (
    !!error &&
    (error.status === 0 ||
      error.name === "AuthRetryableFetchError" ||
      error.name === "AbortError" ||
      /network|fetch/i.test(error.message ?? ""))
  );
}

export const NETWORK_MESSAGE = "Sunucuya ulaşılamıyor. İnternet bağlantını kontrol edip tekrar dene.";
