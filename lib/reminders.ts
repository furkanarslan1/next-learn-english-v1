// Planning of review reminders (the mobile app schedules them on the phone).
// Pure functions, shared and tested here.

export type Reminder = { at: string; title: string };

/** iOS keeps at most 64 scheduled notifications per app; stay far below. */
export const MAX_REMINDERS = 20;
/** Reviews due within this window share one reminder. */
const GROUP_MS = 60 * 60 * 1000;
/** No reminders at night (Turkey time): they move to 09:00. */
const QUIET_START = 22;
const QUIET_END = 9;

function turkeyHour(ms: number) {
  return Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", hourCycle: "h23" }).format(
      new Date(ms),
    ),
  );
}

/** Moves a time inside the quiet hours (22:00-09:00 Turkey time) to the next 09:00. */
export function outOfQuietHours(ms: number) {
  const hour = turkeyHour(ms);
  if (hour >= QUIET_END && hour < QUIET_START) return ms;
  const hoursToNine = hour >= QUIET_START ? 24 - hour + QUIET_END : QUIET_END - hour;
  // Turkey has no daylight saving time, so whole hours are safe here.
  const shifted = ms + hoursToNine * 60 * 60 * 1000;
  return shifted - (shifted % (60 * 60 * 1000));
}

/** Groups review times into reminder moments, soonest first, at most MAX_REMINDERS. */
export function planReminders(reminders: Reminder[], now = Date.now()) {
  const future = reminders
    .filter((r) => Date.parse(r.at) > now)
    .map((r) => ({ at: outOfQuietHours(Date.parse(r.at)), title: r.title }))
    .sort((a, b) => a.at - b.at);
  const plan: { at: number; titles: string[] }[] = [];
  for (const r of future) {
    const last = plan[plan.length - 1];
    if (last && r.at - last.at <= GROUP_MS) {
      if (!last.titles.includes(r.title)) last.titles.push(r.title);
    } else {
      plan.push({ at: r.at, titles: [r.title] });
    }
  }
  return plan.slice(0, MAX_REMINDERS);
}

/** Notification text for one reminder moment. */
export function reminderBody(titles: string[]) {
  if (titles.length === 1) return `"${titles[0]}" seni bekliyor. Unutmadan önce bir göz at.`;
  const shown = titles.slice(0, 2).join(", ");
  return titles.length > 2 ? `${shown} ve ${titles.length - 2} konu daha seni bekliyor.` : `${shown} seni bekliyor.`;
}
