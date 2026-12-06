// Rich word cards. Pure functions, shared by the web app and the mobile app.
import type { Json } from "./supabase/database.types";

export type WordExample = { en: string; tr: string };

/** One line of a note: a pattern or sentence, its meaning, and whether it is right (✓) or wrong (✗). */
export type WordNoteItem = { en: string; tr?: string; ok?: boolean };

export type WordNote = { title: string; text?: string; items?: WordNoteItem[] };

/** The `words.details` column. Every part is optional; old words have none. */
export type WordDetails = {
  /** CEFR range shown on the card, e.g. "B1–B2". */
  level_label?: string;
  ipa?: string;
  meanings: string[];
  /** "Hangi durumlarda kullanılır?" */
  when?: string;
  examples: WordExample[];
  /** "Önemli kullanım" */
  notes: WordNote[];
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const obj = (v: unknown) => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const list = (v: unknown) => (Array.isArray(v) ? v : []);

/** Safely reads `words.details`; returns null when there is nothing to show. */
export function parseWordDetails(json: Json | null | undefined): WordDetails | null {
  const d = obj(json);
  if (!d) return null;
  const details: WordDetails = {
    level_label: str(d.level_label),
    ipa: str(d.ipa),
    meanings: list(d.meanings).flatMap((m) => (str(m) ? [m as string] : [])),
    when: str(d.when),
    examples: list(d.examples).flatMap((e) => {
      const o = obj(e);
      return o && str(o.en) ? [{ en: o.en as string, tr: str(o.tr) ?? "" }] : [];
    }),
    notes: list(d.notes).flatMap((n) => {
      const o = obj(n);
      if (!o || !str(o.title)) return [];
      return [
        {
          title: o.title as string,
          text: str(o.text),
          items: list(o.items).flatMap((i) => {
            const it = obj(i);
            return it && str(it.en)
              ? [{ en: it.en as string, tr: str(it.tr), ok: typeof it.ok === "boolean" ? it.ok : undefined }]
              : [];
          }),
        },
      ];
    }),
  };
  const empty =
    !details.meanings.length && !details.examples.length && !details.notes.length && !details.when && !details.ipa;
  return empty ? null : details;
}
