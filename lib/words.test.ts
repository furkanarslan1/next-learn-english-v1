import { describe, expect, it } from "vitest";
import { parseWordDetails } from "./words";

describe("parseWordDetails", () => {
  it("returns null for missing or empty details", () => {
    expect(parseWordDetails(null)).toBeNull();
    expect(parseWordDetails(undefined)).toBeNull();
    expect(parseWordDetails([])).toBeNull();
    expect(parseWordDetails({})).toBeNull();
    expect(parseWordDetails({ meanings: [], examples: [] })).toBeNull();
  });

  it("reads a full card", () => {
    const d = parseWordDetails({
      level_label: "B1–B2",
      ipa: "/bloʊ ʌp/",
      meanings: ["Patlamak.", "Çok sinirlenmek."],
      when: "Tartışmalarda.",
      examples: [{ en: "The car blew up.", tr: "Araba patladı." }],
      notes: [{ title: "Blow up at someone", text: "Öfkelenmek.", items: [{ en: "Check it out.", ok: true }] }],
    });
    expect(d).toEqual({
      level_label: "B1–B2",
      ipa: "/bloʊ ʌp/",
      meanings: ["Patlamak.", "Çok sinirlenmek."],
      when: "Tartışmalarda.",
      examples: [{ en: "The car blew up.", tr: "Araba patladı." }],
      notes: [
        { title: "Blow up at someone", text: "Öfkelenmek.", items: [{ en: "Check it out.", tr: undefined, ok: true }] },
      ],
    });
  });

  it("drops malformed parts instead of failing", () => {
    const d = parseWordDetails({
      meanings: ["ok", 3, "", null],
      examples: [{ en: "Hi." }, { tr: "only tr" }, "text"],
      notes: [{ text: "no title" }, { title: "T", items: [{ en: "" }, { en: "x", ok: "yes" }] }],
    });
    expect(d?.meanings).toEqual(["ok"]);
    expect(d?.examples).toEqual([{ en: "Hi.", tr: "" }]);
    expect(d?.notes).toEqual([{ title: "T", text: undefined, items: [{ en: "x", tr: undefined, ok: undefined }] }]);
  });
});
