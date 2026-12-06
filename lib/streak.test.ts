import { describe, expect, it } from "vitest";
import { recentDays, streakStatus, todayInTurkey } from "./streak";

describe("streakStatus", () => {
  it("is 0 when there is no activity yet", () => {
    expect(streakStatus(0, null, "2026-11-08")).toEqual({ count: 0, doneToday: false });
  });

  it("counts as done today when the last activity was today", () => {
    expect(streakStatus(4, "2026-11-08", "2026-11-08")).toEqual({ count: 4, doneToday: true });
  });

  it("is still alive, but not done, when the last activity was yesterday", () => {
    expect(streakStatus(4, "2026-11-07", "2026-11-08")).toEqual({ count: 4, doneToday: false });
  });

  it("is broken after a missed day", () => {
    expect(streakStatus(4, "2026-11-06", "2026-11-08")).toEqual({ count: 0, doneToday: false });
  });

  it("works across a month boundary", () => {
    expect(streakStatus(3, "2026-10-31", "2026-11-01")).toEqual({ count: 3, doneToday: false });
  });
});

describe("todayInTurkey", () => {
  it("returns a YYYY-MM-DD date", () => {
    expect(todayInTurkey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("recentDays", () => {
  it("marks the streak days that fall inside the window", () => {
    const days = recentDays(3, "2026-11-28", "2026-11-29");
    expect(days.map((d) => d.active)).toEqual([false, false, false, true, true, true, false]);
    expect(days.at(-1)).toMatchObject({ date: "2026-11-29", isToday: true, label: "Pz" });
  });

  it("includes today when today is already done", () => {
    const days = recentDays(10, "2026-11-29", "2026-11-29");
    expect(days.every((d) => d.active)).toBe(true);
  });

  it("shows nothing for a broken streak", () => {
    expect(recentDays(5, "2026-11-20", "2026-11-29").some((d) => d.active)).toBe(false);
    expect(recentDays(0, null, "2026-11-29").some((d) => d.active)).toBe(false);
  });
});
