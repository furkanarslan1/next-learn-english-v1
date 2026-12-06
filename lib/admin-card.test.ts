import { describe, expect, it } from "vitest";
import { adminError, parseWordForm, wordToForm, type WordFormValues } from "./admin-card";

const form: WordFormValues = {
  english: "  take   off ",
  turkish: "havalanmak",
  level: "B1",
  part_of_speech: "phrasal verb",
  synonyms: "depart, leave ,",
  level_label: "",
  ipa: "/teɪk ɔːf/",
  meanings: "Havalanmak.\n\nÇıkarmak (giysi).",
  when: "Uçaklar için.",
  examples: "The plane took off. | Uçak havalandı.\nTake off your coat. | Ceketini çıkar.",
  notes: "# Kalıp\nAyrılabilir.\n+ take it off | onu çıkar\n- take off it\n* take-off | kalkış\n\n# Boş not",
};

describe("parseWordForm", () => {
  it("turns the text fields into a card", () => {
    expect(parseWordForm(form)).toEqual({
      english: "take off",
      turkish: "havalanmak",
      level: "B1",
      part_of_speech: "phrasal verb",
      synonyms: ["depart", "leave"],
      details: {
        level_label: "B1",
        ipa: "/teɪk ɔːf/",
        meanings: ["Havalanmak.", "Çıkarmak (giysi)."],
        when: "Uçaklar için.",
        examples: [
          { en: "The plane took off.", tr: "Uçak havalandı." },
          { en: "Take off your coat.", tr: "Ceketini çıkar." },
        ],
        notes: [
          {
            title: "Kalıp",
            text: "Ayrılabilir.",
            items: [{ en: "take it off", tr: "onu çıkar", ok: true }, { en: "take off it", ok: false }, { en: "take-off", tr: "kalkış" }],
          },
          { title: "Boş not", items: [] },
        ],
      },
    });
  });

  it("rejects missing parts with a Turkish message", () => {
    expect(() => parseWordForm({ ...form, english: " " })).toThrow("İngilizce");
    expect(() => parseWordForm({ ...form, level: "X" })).toThrow("Seviye");
    expect(() => parseWordForm({ ...form, examples: "Only one. | Tek." })).toThrow("iki örnek");
    expect(() => parseWordForm({ ...form, examples: "One. | Bir.\nTwo." })).toThrow("Türkçesi eksik");
    expect(() => parseWordForm({ ...form, notes: "+ no title" })).toThrow("# Başlık");
  });

  it("round-trips through the edit form", () => {
    const saved = parseWordForm(form);
    expect(parseWordForm(wordToForm({ ...saved, details: saved.details }))).toEqual(saved);
  });
});

describe("adminError", () => {
  it("finds the existing word", () => {
    expect(adminError('word_exists:42')).toEqual({ error: "Bu kelime zaten var.", existingId: 42 });
    expect(adminError("deck_not_empty").error).toContain("boş değil");
    expect(adminError("weird").error).toContain("Kaydedilemedi");
  });
});
