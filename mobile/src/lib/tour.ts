// The welcome tour runs once, right after a new player picks a nickname (and
// again when they ask for it in Profile). Existing players never get it on update.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

const KEY = "tour:pending";
const listeners = new Set<() => void>();

function pending() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setTourPending(on: boolean) {
  if (on) localStorage.setItem(KEY, "1");
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useTourPending() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    pending,
    pending,
  );
}
