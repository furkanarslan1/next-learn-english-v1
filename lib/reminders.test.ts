import { describe, expect, it } from "vitest";
import { MAX_REMINDERS, outOfQuietHours, planReminders, reminderBody } from "./reminders";

// Turkey is UTC+3 all year.
const tr = (iso: string) => Date.parse(`${iso}+03:00`);

describe("outOfQuietHours", () => {
  it("keeps daytime as is", () => {
    expect(outOfQuietHours(tr("2026-12-06T14:25:00"))).toBe(tr("2026-12-06T14:25:00"));
    expect(outOfQuietHours(tr("2026-12-06T09:00:00"))).toBe(tr("2026-12-06T09:00:00"));
    expect(outOfQuietHours(tr("2026-12-06T21:59:00"))).toBe(tr("2026-12-06T21:59:00"));
  });
  it("moves late evening to 09:00 next day", () => {
    expect(outOfQuietHours(tr("2026-12-06T22:00:00"))).toBe(tr("2026-12-07T09:00:00"));
    expect(outOfQuietHours(tr("2026-12-06T23:40:00"))).toBe(tr("2026-12-07T09:00:00"));
  });
  it("moves the early morning to 09:00 same day", () => {
    expect(outOfQuietHours(tr("2026-12-07T00:10:00"))).toBe(tr("2026-12-07T09:00:00"));
    expect(outOfQuietHours(tr("2026-12-07T08:59:00"))).toBe(tr("2026-12-07T09:00:00"));
  });
});

describe("planReminders", () => {
  const now = tr("2026-12-06T12:00:00");
  it("skips past reviews and sorts", () => {
    const plan = planReminders(
      [
        { at: new Date(tr("2026-12-08T15:00:00")).toISOString(), title: "B" },
        { at: new Date(tr("2026-12-06T11:00:00")).toISOString(), title: "old" },
        { at: new Date(tr("2026-12-06T16:00:00")).toISOString(), title: "A" },
      ],
      now,
    );
    expect(plan.map((p) => p.titles)).toEqual([["A"], ["B"]]);
  });
  it("groups reviews within an hour and night reviews at 09:00", () => {
    const plan = planReminders(
      [
        { at: new Date(tr("2026-12-06T16:00:00")).toISOString(), title: "A" },
        { at: new Date(tr("2026-12-06T16:40:00")).toISOString(), title: "B" },
        { at: new Date(tr("2026-12-06T23:00:00")).toISOString(), title: "C" },
        { at: new Date(tr("2026-12-07T03:00:00")).toISOString(), title: "D" },
      ],
      now,
    );
    expect(plan).toEqual([
      { at: tr("2026-12-06T16:00:00"), titles: ["A", "B"] },
      { at: tr("2026-12-07T09:00:00"), titles: ["C", "D"] },
    ]);
  });
  it("caps the number of reminders", () => {
    const many = Array.from({ length: 40 }, (_, i) => ({
      at: new Date(now + (i + 1) * 3 * 60 * 60 * 1000).toISOString(),
      title: `T${i}`,
    }));
    expect(planReminders(many, now)).toHaveLength(MAX_REMINDERS);
  });
});

describe("reminderBody", () => {
  it("names one, two or more topics", () => {
    expect(reminderBody(["A"])).toContain('"A"');
    expect(reminderBody(["A", "B"])).toBe("A, B seni bekliyor.");
    expect(reminderBody(["A", "B", "C", "D"])).toBe("A, B ve 2 konu daha seni bekliyor.");
  });
});
