import { describe, expect, it } from "vitest";
import { formatWait, groupSchedule, isLateReview, msUntil, REVIEW_STEPS, stepAfter } from "./srs";

const HOUR = 60 * 60 * 1000;

describe("REVIEW_STEPS", () => {
  it("matches srs_wait() in the database: 4h, 1d, 3d, 1w, 2w, 1mo, 2mo", () => {
    expect(REVIEW_STEPS.map((s) => s.hours)).toEqual([4, 24, 72, 168, 336, 720, 1440]);
  });

  it("stepAfter clamps the stage", () => {
    expect(stepAfter(-1).hours).toBe(4);
    expect(stepAfter(3).label).toBe("1 hafta");
    expect(stepAfter(99).hours).toBe(1440);
  });
});

describe("formatWait", () => {
  it("formats hours and days", () => {
    expect(formatWait(0)).toBe("şimdi");
    expect(formatWait(-5)).toBe("şimdi");
    expect(formatWait(2.5 * HOUR)).toBe("3 saat sonra");
    expect(formatWait(30 * HOUR)).toBe("2 gün sonra");
  });
});

describe("msUntil", () => {
  it("is negative in the past", () => {
    const now = Date.parse("2026-01-01T12:00:00Z");
    expect(msUntil("2026-01-01T11:00:00Z", now)).toBe(-HOUR);
    expect(msUntil("2026-01-01T13:00:00Z", now)).toBe(HOUR);
  });
});

describe("groupSchedule", () => {
  // 10:00 in Turkey (UTC+3).
  const now = Date.parse("2026-03-10T07:00:00Z");
  const item = (id: number, iso: string) => ({ kind: "deck" as const, id, title: `d${id}`, next_review_at: iso });

  it("sorts items into due, later today, this week and later", () => {
    const g = groupSchedule(
      [
        item(5, "2026-04-20T07:00:00Z"), // a month away
        item(1, "2026-03-10T06:00:00Z"), // an hour ago
        item(3, "2026-03-11T07:00:00Z"), // tomorrow
        item(2, "2026-03-10T19:00:00Z"), // 22:00 Turkey time, still today
        item(4, "2026-03-10T21:30:00Z"), // 00:30 Turkey time: tomorrow
      ],
      now,
    );
    expect(g.due.map((i) => i.id)).toEqual([1]);
    expect(g.today.map((i) => i.id)).toEqual([2]);
    expect(g.week.map((i) => i.id)).toEqual([4, 3]);
    expect(g.later.map((i) => i.id)).toEqual([5]);
  });
});

describe("isLateReview", () => {
  const now = Date.parse("2026-12-06T12:00:00Z");
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  it("is never late on the first session", () => {
    expect(isLateReview(0, ago(24 * 365), now)).toBe(false);
  });
  it("allows being late by up to the step's own wait", () => {
    expect(isLateReview(1, ago(4), now)).toBe(false); // 4-hour step, 4 hours late
    expect(isLateReview(1, ago(5), now)).toBe(true);
    expect(isLateReview(3, ago(48), now)).toBe(false); // 3-day step, 2 days late
    expect(isLateReview(3, ago(24 * 30), now)).toBe(true);
  });
  it("is not late before the review time", () => {
    expect(isLateReview(4, new Date(now + 3_600_000).toISOString(), now)).toBe(false);
  });
});
