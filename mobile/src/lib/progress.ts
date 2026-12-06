// Everything the Today screen needs, in one load: the user's progress (small,
// per request) joined with the cached content (decks, topics).

import { getUserDecks, getUserTopics, type UserDeck, type UserTopic } from "./api";
import { getDecks, getGrammarTopics, type DeckSummary, type DeckWord, type TopicSummary } from "./content";
import { getHardWords } from "./hard-words";
import { scheduleReminders } from "./notifications";
import { getPlan } from "./plan";
import type { Plan } from "./shared";

export type ReviewItem = {
  kind: "deck" | "grammar";
  /** Deck id or topic slug, for navigation. */
  id: number | string;
  title: string;
  label: string;
  next_review_at: string;
  stage: number;
  /** Words: known / total. Grammar: undefined. */
  known?: number;
  total?: number;
};

export type Progress = {
  items: ReviewItem[];
  activeDecks: number;
  decks: DeckSummary[];
  topics: TopicSummary[];
  userDecks: UserDeck[];
  userTopics: UserTopic[];
  /** Words the user keeps struggling with (see hard-words.ts). */
  hardWords: DeckWord[];
  plan: Plan;
};

export async function loadProgress(): Promise<Progress> {
  const [userDecks, userTopics, decks, topics, plan] = await Promise.all([
    getUserDecks(),
    getUserTopics(),
    getDecks(),
    getGrammarTopics(),
    getPlan(),
  ]);
  const deckById = new Map(decks.map((d) => [d.id, d]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  const items: ReviewItem[] = [
    ...userDecks.flatMap((u) => {
      const d = deckById.get(u.deck_id);
      return d
        ? [
            {
              kind: "deck" as const,
              id: d.id,
              title: d.title,
              label: d.level ?? "",
              next_review_at: u.next_review_at,
              stage: u.stage,
              known: u.known_word_ids.length,
              total: d.wordCount,
            },
          ]
        : [];
    }),
    ...userTopics.flatMap((u) => {
      const t = topicById.get(u.topic_id);
      // Topics without a test result yet have no review time.
      return t && u.next_review_at
        ? [
            {
              kind: "grammar" as const,
              id: t.slug,
              title: t.title,
              label: `Gramer · ${t.level}`,
              next_review_at: u.next_review_at,
              stage: u.stage,
            },
          ]
        : [];
    }),
  ];

  // Keep the phone's reminders in step with the schedule.
  void scheduleReminders(items.map((i) => ({ at: i.next_review_at, title: i.title }))).catch(() => {});

  const hardWords = await getHardWords(userDecks).catch(() => []);
  return { items, activeDecks: userDecks.length, decks, topics, userDecks, userTopics, hardWords, plan };
}
