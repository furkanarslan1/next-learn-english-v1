// Review reminders are LOCAL notifications scheduled on the phone itself: when the
// app knows the next review times, it sets one reminder per review moment. No
// server, no push service, no cron job, so they cost nothing.
//
// They are rescheduled every time progress is loaded (Today screen) or saved, so
// they always match the current schedule.

import "expo-sqlite/localStorage/install"; // localStorage on iOS/Android
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { planReminders, reminderBody, type Reminder } from "./shared";

export type { Reminder };

const ENABLED_KEY = "notifications:enabled";
/** Scheduling changes run one after another (see scheduleReminders). */
let queue: Promise<void> = Promise.resolve();
/** The plan scheduled last; an unchanged plan is not rescheduled (it runs on every progress load). */
let scheduledPlan = "";
const CHANNEL = "reviews";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});


/** The user's choice in Profile. On by default; permission is asked on first use. */
export function remindersEnabled() {
  return localStorage.getItem(ENABLED_KEY) !== "0";
}

export async function setRemindersEnabled(on: boolean, reminders: Reminder[] = []) {
  localStorage.setItem(ENABLED_KEY, on ? "1" : "0");
  if (!on) {
    await clearReminders();
    return true;
  }
  const granted = await ensurePermission(true);
  if (granted) await scheduleReminders(reminders);
  return granted;
}

/** Removes every scheduled reminder (sign-out, account deletion). */
export function clearReminders() {
  scheduledPlan = "";
  queue = queue.then(() => (Platform.OS === "web" ? undefined : Notifications.cancelAllScheduledNotificationsAsync())).catch(() => {});
  return queue;
}

/** Asks for permission once (or when `ask` is true); returns whether it is granted. */
export async function ensurePermission(ask = false) {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android") {
    // Must exist before the Android 13+ permission prompt.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Tekrar hatırlatmaları",
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain && !ask) return false;
  if (!ask && localStorage.getItem("notifications:asked") === "1") return false;
  localStorage.setItem("notifications:asked", "1");
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

/**
 * Replaces all scheduled reminders with one per upcoming review moment.
 * Reviews that are already due get none: the user is in the app and sees them.
 */
export function scheduleReminders(reminders: Reminder[]) {
  // One at a time: two overlapping runs would each cancel, then both schedule (duplicates).
  queue = queue.then(() => replaceReminders(reminders)).catch(() => {});
  return queue;
}

async function replaceReminders(reminders: Reminder[]) {
  if (Platform.OS === "web" || !remindersEnabled()) return;
  if (!(await ensurePermission())) return;

  const plan = planReminders(reminders);
  const key = JSON.stringify(plan);
  if (key === scheduledPlan) return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  scheduledPlan = "";
  for (const { at, titles } of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Tekrar zamanı 🔔", body: reminderBody(titles) },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}),
      },
    });
  }
  scheduledPlan = key; // only once everything is scheduled
}

/**
 * Sends one notification in 5 seconds, so the player can check that reminders
 * reach this phone (permission, channel, battery settings). Returns false when
 * permission is missing.
 */
export async function sendTestNotification() {
  if (Platform.OS === "web") return false;
  if (!(await ensurePermission(true))) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: "Bildirimler çalışıyor ✓", body: "Tekrar zamanı gelince sana böyle haber vereceğiz." },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}),
    },
  });
  return true;
}
