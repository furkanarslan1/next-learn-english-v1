// Grammar helpers. Pure functions, shared by the web app and the mobile app.
import type { Json } from "./supabase/database.types";
import { shuffle, type QuizWord, type TrueFalseQuestion } from "./quiz";

export type GrammarContent = {
  summary: string;
  rules: { title: string; text: string }[];
  forms: {
    label: string;
    formula: string;
    examples: { en: string; tr: string }[];
  }[];
  signals: string[];
  notes: string[];
  exercises: GrammarExercise[];
  /** Optional hand-written sections; when missing they are built from the parts above. */
  sections?: GrammarSection[];
};

/** One step of a topic. The user reads them in order, then takes the test. */
export type GrammarSection = {
  title: string;
  text?: string;
  rules?: { title: string; text: string }[];
  formula?: string;
  examples?: { en: string; tr: string }[];
  signals?: string[];
  notes?: string[];
};

export type GrammarExercise = {
  /** Sentence with "___" where the answer goes. */
  sentence: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
};

/** Safely reads the jsonb `content` column; missing parts become empty. */
export function parseGrammarContent(json: Json): GrammarContent {
  const c = (typeof json === "object" && json && !Array.isArray(json) ? json : {}) as Record<string, unknown>;
  const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  return {
    summary: typeof c.summary === "string" ? c.summary : "",
    rules: list(c.rules),
    forms: list(c.forms),
    signals: list(c.signals),
    notes: list(c.notes),
    exercises: list(c.exercises),
    ...(Array.isArray(c.sections) ? { sections: list<GrammarSection>(c.sections) } : {}),
  };
}

/**
 * Counts correct answers. `answers[i]` is the option index picked for exercise i.
 * Returns null when the answer list doesn't fit the exercises.
 */
export function gradeExercises(exercises: GrammarExercise[], answers: unknown) {
  if (
    exercises.length === 0 ||
    !Array.isArray(answers) ||
    answers.length !== exercises.length ||
    !answers.every((a) => Number.isInteger(a))
  ) {
    return null;
  }
  const correct = exercises.filter((ex, i) => ex.answer === answers[i]).length;
  return { correct, total: exercises.length };
}

/**
 * The sections of a topic, in reading order:
 * 1. "Ne zaman kullanılır?" (summary, rules, signal words)
 * 2. one section per form (Olumlu, Olumsuz, Soru ...) with formula and examples
 * 3. "Dikkat!" (common mistakes), when there are notes.
 * Hand-written `content.sections` replace this.
 */
export function buildSections(c: GrammarContent): GrammarSection[] {
  if (c.sections?.length) return c.sections;
  const sections: GrammarSection[] = [];
  if (c.summary || c.rules.length || c.signals.length) {
    sections.push({ title: "Ne zaman kullanılır?", text: c.summary, rules: c.rules, signals: c.signals });
  }
  for (const f of c.forms) {
    sections.push({
      title: STANDARD_FORM_LABELS.includes(f.label) ? `${f.label} cümle` : f.label,
      formula: f.formula,
      examples: f.examples,
    });
  }
  if (c.notes.length) sections.push({ title: "Dikkat!", notes: c.notes });
  return sections;
}

/** Only these labels read naturally with "cümle" appended. */
export const STANDARD_FORM_LABELS = ["Olumlu", "Olumsuz", "Soru"];

/** Fills the blank ("___") of an exercise sentence. */
export function fillBlank(sentence: string, word: string) {
  return sentence.replace("___", word);
}

/**
 * True/false practice from the exercises: each sentence is shown filled with the
 * right option or, half of the time, a wrong one. Nothing is saved.
 */
export function buildGrammarTrueFalse(exercises: GrammarExercise[]): TrueFalseQuestion[] {
  return shuffle(exercises.map((ex, i) => ({ ex, i }))).map(({ ex, i }) => {
    const right = ex.options[ex.answer] ?? "";
    const wrongOptions = ex.options.filter((_, j) => j !== ex.answer);
    const useWrong = wrongOptions.length > 0 && Math.random() < 0.5;
    const shown = useWrong ? shuffle(wrongOptions)[0] : right;
    return {
      id: i,
      english: fillBlank(ex.sentence, shown),
      shownTurkish: "",
      isTrue: !useWrong,
      correctTurkish: fillBlank(ex.sentence, right),
    };
  });
}

/**
 * Matching practice: every example sentence with its Turkish translation, in the
 * shape the word matching game uses (english = sentence, turkish = translation).
 */
export function grammarMatchItems(c: GrammarContent): QuizWord[] {
  const examples = [
    ...c.forms.flatMap((f) => f.examples),
    ...(c.sections ?? []).flatMap((s) => s.examples ?? []),
  ];
  const seen = new Set<string>();
  return examples
    .filter((e) => e.en && e.tr && !seen.has(e.en) && seen.add(e.en))
    .map((e, i) => ({ id: i, english: e.en, turkish: e.tr, example_en: null }));
}
