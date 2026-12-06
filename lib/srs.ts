// Spaced repetition: display helpers. Pure functions, shared by the web app and
// the mobile app.
//
// The schedule itself is computed in the database (srs_wait, complete_deck_session,
// complete_grammar_test), so both apps always agree. REVIEW_STEPS mirrors srs_wait()
// and is only used to show the ladder; keep the two in sync.

/** Wait after each completed review, by stage: 4h, 1d, 3d, 1w, 2w, 1mo, 2mo. */
export const REVIEW_STEPS = [
  { hours: 4, label: "4 saat" },
  { hours: 24, label: "1 gün" },
  { hours: 72, label: "3 gün" },
  { hours: 168, label: "1 hafta" },
  { hours: 336, label: "2 hafta" },
  { hours: 720, label: "1 ay" },
  { hours: 1440, label: "2 ay" },
] as const;


/** A grammar test counts as passed with at least this share of correct answers. */
export const PASS_RATIO = 0.7;

/**
 * A review done later than its step's own wait (so more than twice the planned
 * gap) goes one step back. Same rule as complete_deck_session (migration 1700).
 */
export function isLateReview(stage: number, nextReviewAt: string, now = Date.now()) {
  if (stage < 1) return false;
  const step = REVIEW_STEPS[Math.min(stage, REVIEW_STEPS.length) - 1];
  return now - Date.parse(nextReviewAt) > step.hours * 3_600_000;
}

/** The wait that follows a completed review at `stage`. */
export function stepAfter(stage: number) {
  return REVIEW_STEPS[Math.min(Math.max(stage, 0), REVIEW_STEPS.length - 1)];
}

/** "şimdi", "3 saat sonra", "2 gün sonra" */
export function formatWait(ms: number) {
  if (ms <= 0) return "şimdi";
  const hours = Math.ceil(ms / (60 * 60 * 1000));
  if (hours < 24) return `${hours} saat sonra`;
  return `${Math.ceil(hours / 24)} gün sonra`;
}

/** Milliseconds until an ISO timestamp (negative if it is in the past). */
export function msUntil(iso: string, now: number = Date.now()) {
  return new Date(iso).getTime() - now;
}

export type ScheduleItem = {
  kind: "deck" | "grammar";
  id: number | string;
  title: string;
  /** ISO time of the next review. */
  next_review_at: string;
};

export type ScheduleGroups<T extends ScheduleItem> = {
  /** Due now. */
  due: T[];
  /** Later today (Turkey time). */
  today: T[];
  /** Tomorrow up to 7 days. */
  week: T[];
  /** Further away. */
  later: T[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar day (YYYY-MM-DD) of a moment in Turkey time. */
function turkeyDay(ms: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date(ms));
}

/** Sorts review items into due / later today / this week / later, soonest first. */
export function groupSchedule<T extends ScheduleItem>(items: T[], now: number = Date.now()): ScheduleGroups<T> {
  const groups: ScheduleGroups<T> = { due: [], today: [], week: [], later: [] };
  const today = turkeyDay(now);
  const sorted = [...items].sort((a, b) => Date.parse(a.next_review_at) - Date.parse(b.next_review_at));
  for (const item of sorted) {
    const at = Date.parse(item.next_review_at);
    if (at <= now) groups.due.push(item);
    else if (turkeyDay(at) === today) groups.today.push(item);
    else if (at - now <= 7 * DAY_MS) groups.week.push(item);
    else groups.later.push(item);
  }
  return groups;
}
