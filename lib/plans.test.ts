import { describe, expect, it } from "vitest";
import { canStartDeck, canStudyGrammarLevel, effectivePlan, nextPlan } from "./plans";

const NOW = Date.parse("2026-12-06T12:00:00Z");

describe("effectivePlan", () => {
  it("is free without a profile or with an unknown plan", () => {
    expect(effectivePlan(null, NOW)).toBe("free");
    expect(effectivePlan({ plan: "platinum" }, NOW)).toBe("free");
  });
  it("keeps a paid plan until it expires", () => {
    expect(effectivePlan({ plan: "pro", plan_expires_at: "2026-12-07T00:00:00Z" }, NOW)).toBe("pro");
    expect(effectivePlan({ plan: "gold", plan_expires_at: null }, NOW)).toBe("gold");
    expect(effectivePlan({ plan: "pro", plan_expires_at: "2026-12-06T11:59:59Z" }, NOW)).toBe("free");
  });
});

describe("limits", () => {
  it("allows 1 / 5 / unlimited active decks", () => {
    expect(canStartDeck("free", 0)).toBe(true);
    expect(canStartDeck("free", 1)).toBe(false);
    expect(canStartDeck("pro", 4)).toBe(true);
    expect(canStartDeck("pro", 5)).toBe(false);
    expect(canStartDeck("gold", 500)).toBe(true);
  });
  it("opens B1+ grammar only on paid plans", () => {
    expect(canStudyGrammarLevel("free", "A2")).toBe(true);
    expect(canStudyGrammarLevel("free", "B1")).toBe(false);
    expect(canStudyGrammarLevel("pro", "C1")).toBe(true);
  });
  it("suggests the next plan up", () => {
    expect(nextPlan("free")).toBe("pro");
    expect(nextPlan("pro")).toBe("gold");
    expect(nextPlan("gold")).toBeNull();
  });
});
