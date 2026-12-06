// Shared content (decks, words, grammar topics) is the same for every user and
// rarely changes, so it is kept on the device for a day. Opening a deck or a
// topic again costs no request. This keeps Supabase egress (the free plan's
// tightest limit) low.

import "expo-sqlite/localStorage/install"; // localStorage on iOS/Android
import { parseGrammarContent, parseWordDetails, type GrammarContent, type WordDetails } from "./shared";
import { supabase } from "./supabase";

const TTL_MS = 24 * 60 * 60 * 1000;
// Bump the version when the cached shape changes, so phones reload it.
const PREFIX = "content:v3:";

type Entry<T> = { at: number; data: T };

/** Returns cached data when fresh; otherwise loads it, and falls back to stale data offline. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let stale: Entry<T> | null = null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw) {
      const entry = JSON.parse(raw) as Entry<T>;
      if (Date.now() - entry.at < TTL_MS) return entry.data;
      stale = entry;
    }
  } catch {
    // A broken entry is just reloaded.
  }
  try {
    const data = await load();
    localStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), data }));
    return data;
  } catch (e) {
    if (stale) return stale.data; // offline: old content is better than nothing
    throw e;
  }
}

// Entries of older cache versions are never read again: drop them.
try {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith("content:") && !key.startsWith(PREFIX)) localStorage.removeItem(key);
  }
} catch {
  // Not important enough to fail on.
}

/** Forgets all cached content (pull to refresh). */
export function clearContentCache() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) localStorage.removeItem(key);
  }
}

export type DeckSummary = {
  id: number;
  title: string;
  category: "general" | "yds";
  level: string | null;
  position: number;
  wordCount: number;
};

export type DeckWord = {
  id: number;
  english: string;
  turkish: string;
  part_of_speech: string | null;
  example_en: string | null;
  example_tr: string | null;
  usage_note: string | null;
  synonyms: string[];
  /** Rich card content; null for words that only have the basic fields. */
  details: WordDetails | null;
};

export function getDecks(): Promise<DeckSummary[]> {
  return cached("decks", async () => {
    const { data, error } = await supabase
      .from("decks")
      .select("id, title, category, level, position, deck_words(count)")
      .order("position");
    if (error) throw error;
    return data.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      level: d.level,
      position: d.position,
      wordCount: d.deck_words[0]?.count ?? 0,
    }));
  });
}

export function getDeck(deckId: number): Promise<{ title: string; words: DeckWord[] } | null> {
  return cached(`deck:${deckId}`, async () => {
    const { data, error } = await supabase
      .from("decks")
      .select(
        "title, deck_words(position, words(id, english, turkish, part_of_speech, example_en, example_tr, usage_note, synonyms, details))",
      )
      .eq("id", deckId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      title: data.title,
      words: data.deck_words
        .sort((a, b) => a.position - b.position)
        .flatMap((dw) => (dw.words ? [{ ...dw.words, details: parseWordDetails(dw.words.details) }] : [])),
    };
  });
}

export type TopicSummary = {
  id: number;
  slug: string;
  title: string;
  level: string;
  position: number;
  summary: string | null;
};

export function getGrammarTopics(): Promise<TopicSummary[]> {
  return cached("topics", async () => {
    const { data, error } = await supabase
      .from("grammar_topics")
      .select("id, slug, title, level, position, summary:content->>summary")
      .order("position");
    if (error) throw error;
    return data as TopicSummary[];
  });
}

export type Topic = { id: number; slug: string; title: string; level: string; content: GrammarContent };

export function getGrammarTopic(slug: string): Promise<Topic | null> {
  return cached(`topic:${slug}`, async () => {
    const { data, error } = await supabase
      .from("grammar_topics")
      .select("id, slug, title, level, content")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { ...data, content: parseGrammarContent(data.content) };
  });
}

/** Words by id (practice from known words). Not cached: the set is random. */
export async function getWordsByIds(ids: number[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("words")
    .select("id, english, turkish, example_en")
    .in("id", ids);
  if (error) throw error;
  return data;
}
