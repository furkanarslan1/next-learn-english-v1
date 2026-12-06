import { describe, expect, it } from "vitest";
import {
  buildGrammarTrueFalse,
  buildSections,
  fillBlank,
  gradeExercises,
  grammarMatchItems,
  parseGrammarContent,
} from "./grammar";

describe("parseGrammarContent", () => {
  it("reads a complete content object", () => {
    const content = parseGrammarContent({
      summary: "Özet",
      rules: [{ title: "Kural", text: "Metin" }],
      forms: [{ label: "Olumlu", formula: "a + b", examples: [{ en: "I go.", tr: "Giderim." }] }],
      signals: ["always"],
      notes: ["Not"],
      exercises: [{ sentence: "I ___ go.", options: ["do", "does"], answer: 0, explanation: "I ile do." }],
    });
    expect(content.summary).toBe("Özet");
    expect(content.rules).toHaveLength(1);
    expect(content.forms[0].examples[0].tr).toBe("Giderim.");
    expect(content.exercises[0].answer).toBe(0);
  });

  it("falls back to empty values for missing or broken content", () => {
    for (const bad of [null, "text", 5, [], {}, { rules: "not a list", exercises: 3 }]) {
      const content = parseGrammarContent(bad as never);
      expect(content.summary).toBe("");
      expect(content.rules).toEqual([]);
      expect(content.exercises).toEqual([]);
    }
  });
});

describe("gradeExercises", () => {
  const ex = (answer: number) => ({ sentence: "a ___", options: ["x", "y"], answer, explanation: "" });

  it("counts correct answers", () => {
    expect(gradeExercises([ex(0), ex(1), ex(1)], [0, 0, 1])).toEqual({ correct: 2, total: 3 });
  });

  it("rejects answer lists that don't fit", () => {
    expect(gradeExercises([ex(0), ex(1)], [0])).toBeNull();
    expect(gradeExercises([ex(0)], ["0"])).toBeNull();
    expect(gradeExercises([], [])).toBeNull();
  });
});

describe("buildSections", () => {
  const content = parseGrammarContent({
    summary: "Alışkanlıklar.",
    rules: [{ title: "Yapı", text: "özne + fiil" }],
    signals: ["always"],
    forms: [
      { label: "Olumlu", formula: "S + V", examples: [{ en: "I work.", tr: "Çalışırım." }] },
      { label: "Teklif", formula: "Shall I ...?", examples: [] },
    ],
    notes: ["Dikkat"],
    exercises: [],
  });

  it("orders usage, forms, then notes", () => {
    expect(buildSections(content).map((s) => s.title)).toEqual([
      "Ne zaman kullanılır?",
      "Olumlu cümle",
      "Teklif",
      "Dikkat!",
    ]);
  });

  it("uses hand-written sections when the content has them", () => {
    const custom = parseGrammarContent({ sections: [{ title: "Bölüm A" }], exercises: [] });
    expect(buildSections(custom).map((s) => s.title)).toEqual(["Bölüm A"]);
  });

  it("skips empty parts", () => {
    expect(buildSections(parseGrammarContent({}))).toEqual([]);
  });
});

describe("buildGrammarTrueFalse", () => {
  const exercises = [
    { sentence: "She ___ coffee.", options: ["drink", "drinks"], answer: 1, explanation: "" },
    { sentence: "They ___ here.", options: ["live", "lives"], answer: 0, explanation: "" },
  ];

  it("shows the right option exactly when the statement is true", () => {
    for (let run = 0; run < 20; run++) {
      for (const q of buildGrammarTrueFalse(exercises)) {
        const ex = exercises[q.id];
        expect(q.correctTurkish).toBe(fillBlank(ex.sentence, ex.options[ex.answer]));
        expect(q.isTrue).toBe(q.english === q.correctTurkish);
      }
    }
  });
});

describe("grammarMatchItems", () => {
  it("pairs each example with its translation, without duplicates", () => {
    const c = parseGrammarContent({
      forms: [
        { label: "A", formula: "", examples: [{ en: "I go.", tr: "Giderim." }, { en: "I go.", tr: "Giderim." }] },
        { label: "B", formula: "", examples: [{ en: "You go.", tr: "Gidersin." }] },
      ],
    });
    expect(grammarMatchItems(c).map((w) => [w.english, w.turkish])).toEqual([
      ["I go.", "Giderim."],
      ["You go.", "Gidersin."],
    ]);
  });
});
