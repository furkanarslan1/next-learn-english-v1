// Shared content (decks, words, grammar topics) is the same for every user and only
// changes when the seed changes, so it is cached on the server instead of being read
// from Supabase on every page view.
//
// A content change shows up within about an hour (cacheLife "hours"), right away
// after a new deploy, or right away after an admin edit (updateTag(CONTENT_TAG)).
//
// A failed query (or an empty catalog) throws instead of returning empty data, so
// an outage or a missing migration is never cached as "no decks".

import { cacheLife, cacheTag } from "next/cache";
import { parseGrammarContent } from "@/lib/grammar";
import { createPublicClient } from "@/lib/supabase/public";

/** Tag of every cached content read; the admin panel expires it after a change. */
export const CONTENT_TAG = "content";

const MISSING_CONTENT =
  "No shared content visible to the anon role: run the seed and migration 20261108000900_cost_and_perf.sql.";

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
};

/** Every deck with its word count, in display order. */
export async function getDecks(): Promise<DeckSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  const { data, error } = await createPublicClient()
    .from("decks")
    .select("id, title, category, level, position, deck_words(count)")
    .order("position");
  if (error) throw new Error(`getDecks: ${error.message}`);
  // RLS answers "no rows", not an error, when the anon read policies are missing.
  // Fail loudly instead of caching an empty catalog for an hour.
  if (data.length === 0) throw new Error(MISSING_CONTENT);

  return data.map((d) => ({
    id: d.id,
    title: d.title,
    category: d.category,
    level: d.level,
    position: d.position,
    wordCount: d.deck_words[0]?.count ?? 0,
  }));
}

/** One deck with its words in deck order, or null when it doesn't exist. */
export async function getDeck(deckId: number): Promise<{ title: string; words: DeckWord[] } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  const { data, error } = await createPublicClient()
    .from("decks")
    .select(
      "title, deck_words(position, words(id, english, turkish, part_of_speech, example_en, example_tr, usage_note, synonyms))",
    )
    .eq("id", deckId)
    .maybeSingle();
  if (error) throw new Error(`getDeck: ${error.message}`);
  if (!data) return null;

  return {
    title: data.title,
    words: data.deck_words
      .sort((a, b) => a.position - b.position)
      .flatMap((dw) => (dw.words ? [dw.words] : [])),
  };
}

/** Grammar topic list. Only the summary is read from `content`, not the exercises. */
export async function getGrammarTopics() {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  const { data, error } = await createPublicClient()
    .from("grammar_topics")
    .select("id, slug, title, level, position, summary:content->>summary")
    .order("position");
  if (error) throw new Error(`getGrammarTopics: ${error.message}`);
  if (data.length === 0) throw new Error(MISSING_CONTENT);
  return data;
}

/** One grammar topic with parsed content, or null when the slug is unknown. */
export async function getGrammarTopic(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);

  const { data, error } = await createPublicClient()
    .from("grammar_topics")
    .select("id, title, level, content")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`getGrammarTopic: ${error.message}`);
  if (!data) return null;

  return { id: data.id, title: data.title, level: data.level, content: parseGrammarContent(data.content) };
}
