// Admin word form: plain text fields <-> the rich card stored in `words.details`.
// Pure functions, so the format is tested without a browser.
//
//   Anlamlar   one meaning per line
//   Örnekler   one per line: "English sentence | Türkçe çeviri"
//   Notlar     blocks that start with "# Başlık"; plain lines are the note's text,
//              "+ en | tr" a correct use, "- en | tr" a wrong use, "* en | tr" neutral.
import type { WordDetails, WordNote } from "./words";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

export type WordFormValues = {
  english: string;
  turkish: string;
  level: string;
  part_of_speech: string;
  synonyms: string;
  level_label: string;
  ipa: string;
  meanings: string;
  when: string;
  examples: string;
  notes: string;
};

export type SavedWord = {
  english: string;
  turkish: string;
  level: Level;
  part_of_speech: string;
  synonyms: string[];
  details: WordDetails;
};

const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

/** "en | tr" → parts; the Turkish side may be missing. */
function pair(line: string) {
  const i = line.indexOf("|");
  if (i < 0) return { en: line.trim(), tr: "" };
  return { en: line.slice(0, i).trim(), tr: line.slice(i + 1).trim() };
}

function parseNotes(text: string): WordNote[] {
  const notes: WordNote[] = [];
  for (const line of lines(text)) {
    if (line.startsWith("#")) {
      notes.push({ title: line.replace(/^#+/, "").trim(), items: [] });
      continue;
    }
    const note = notes.at(-1);
    if (!note) throw new Error(`Not "# Başlık" satırıyla başlamalı: "${line}"`);
    const mark = line[0];
    if (mark === "+" || mark === "-" || mark === "*") {
      const { en, tr } = pair(line.slice(1));
      if (!en) continue;
      note.items!.push({ en, ...(tr ? { tr } : {}), ...(mark === "*" ? {} : { ok: mark === "+" }) });
    } else {
      note.text = note.text ? `${note.text} ${line}` : line;
    }
  }
  return notes.filter((n) => n.title);
}

/** Checks and converts the form; throws an Error with a Turkish message. */
export function parseWordForm(v: WordFormValues): SavedWord {
  const english = v.english.trim().replace(/\s+/g, " ");
  const turkish = v.turkish.trim();
  if (!english) throw new Error("İngilizce kelime gerekli.");
  if (!turkish) throw new Error("Kısa Türkçe anlam gerekli.");
  if (!LEVELS.includes(v.level as Level)) throw new Error("Seviye seç.");

  const meanings = lines(v.meanings);
  if (!meanings.length) throw new Error("En az bir anlam yaz.");
  const when = v.when.trim();
  if (!when) throw new Error("\"Ne zaman kullanılır?\" alanı gerekli.");
  const examples = lines(v.examples).map(pair);
  if (examples.length < 2) throw new Error("En az iki örnek cümle yaz (her satıra bir tane: İngilizce | Türkçe).");
  const noTr = examples.find((e) => !e.tr);
  if (noTr) throw new Error(`Örneğin Türkçesi eksik: "${noTr.en}"`);

  return {
    english,
    turkish,
    level: v.level as Level,
    part_of_speech: v.part_of_speech.trim(),
    synonyms: v.synonyms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    details: {
      level_label: v.level_label.trim() || v.level,
      ipa: v.ipa.trim() || undefined,
      meanings,
      when,
      examples,
      notes: parseNotes(v.notes),
    },
  };
}

/** The form's text for a stored word (for editing). */
export function wordToForm(w: {
  english: string;
  turkish: string;
  level: string | null;
  part_of_speech: string | null;
  synonyms: string[];
  details: WordDetails | null;
}): WordFormValues {
  const d = w.details;
  const notes = (d?.notes ?? [])
    .map((n) =>
      [
        `# ${n.title}`,
        ...(n.text ? [n.text] : []),
        ...(n.items ?? []).map(
          (i) => `${i.ok === true ? "+" : i.ok === false ? "-" : "*"} ${i.en}${i.tr ? ` | ${i.tr}` : ""}`,
        ),
      ].join("\n"),
    )
    .join("\n\n");
  return {
    english: w.english,
    turkish: w.turkish,
    level: w.level ?? "A1",
    part_of_speech: w.part_of_speech ?? "",
    synonyms: w.synonyms.join(", "),
    level_label: d?.level_label ?? "",
    ipa: d?.ipa ?? "",
    meanings: (d?.meanings ?? []).join("\n"),
    when: d?.when ?? "",
    examples: (d?.examples ?? []).map((e) => `${e.en} | ${e.tr}`).join("\n"),
    notes,
  };
}

/** Database error → Turkish message (and the clashing word's id for "already exists"). */
export function adminError(message: string): { error: string; existingId?: number } {
  const exists = /word_exists:(\d+)/.exec(message);
  if (exists) return { error: "Bu kelime zaten var.", existingId: Number(exists[1]) };
  const known: Record<string, string> = {
    not_admin: "Bu işlem için admin yetkisi gerekli.",
    word_required: "İngilizce kelime ve Türkçe anlam gerekli.",
    bad_level: "Geçersiz seviye.",
    bad_details: "Kart içeriği okunamadı.",
    deck_required: "Bir deste seç.",
    word_not_found: "Kelime bulunamadı (silinmiş olabilir).",
    word_in_use: "Bu kelime devam eden bir düelloda kullanılıyor. Düello bitince (en geç 7 gün) silebilirsin.",
    title_required: "Deste adı gerekli.",
    deck_exists: "Bu isimde bir deste zaten var.",
    deck_not_found: "Deste bulunamadı.",
    deck_not_empty: "Deste boş değil. Önce kelimelerini başka desteye taşı ya da sil.",
    bad_plan: "Geçersiz paket.",
    bad_until: "Bitiş tarihi bugünden sonra olmalı.",
    user_not_found: "Kullanıcı bulunamadı.",
  };
  const key = Object.keys(known).find((k) => message.includes(k));
  return { error: key ? known[key] : "Kaydedilemedi. Lütfen tekrar dene." };
}
