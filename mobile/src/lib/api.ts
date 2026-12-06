// Per-user data and actions. Every rule (scheduling, grading, limits, streak) runs
// in the database functions, shared with the web app; this file only calls them.

import { invalidate, memo } from "./memo";
import { supabase } from "./supabase";

export type Profile = {
  username: string | null;
  streak_count: number;
  streak_best: number;
  streak_last_date: string | null;
  learned_deck_ids: number[];
  learned_word_ids: number[];
  duel_wins: number;
  duel_losses: number;
  duel_draws: number;
};

export type UserDeck = {
  deck_id: number;
  stage: number;
  next_review_at: string;
  known_word_ids: number[];
};

export type UserTopic = {
  topic_id: number;
  stage: number;
  next_review_at: string | null;
  sections_done: number;
  success_count: number;
};

/** Error codes raised by the database functions, in Turkish. */
const MESSAGES: Record<string, string> = {
  max_active_decks:
    "Aynı anda en fazla 3 deste çalışabilirsin. Önce birini bitir.",
  deck_learned: "Bu desteyi zaten öğrendin.",
  deck_not_active: "Bu deste aktif değil.",
  invalid_answers: "Cevaplar okunamadı. Testi baştan çöz.",
  opponent_not_found: "Bu nickname ile bir oyuncu bulunamadı.",
  cannot_duel_self: "Kendine meydan okuyamazsın.",
  not_enough_words: "Düello için yeterli kelime yok.",
  too_many_duels:
    "Son bir saatte çok fazla düello açtın. Biraz sonra tekrar dene.",
  duel_expired: "Bu düellonun süresi doldu.",
  duel_cancelled: "Rakip hesabını sildiği için bu düello iptal oldu.",
  already_submitted: "Bu düelloyu zaten oynadın.",
  not_started: "Önce düelloyu başlatmalısın.",
};

export class ApiError extends Error {}

/** Turns a Supabase error into a readable Turkish message. */
function fail(error: { message?: string; code?: string } | null): never {
  const code = error?.message ?? "";
  throw new ApiError(
    MESSAGES[code] ??
      (error?.code === "23505"
        ? "Bu nickname zaten alınmış."
        : /network|fetch|abort/i.test(code)
          ? "Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et."
          : "Bir şeyler ters gitti. Lütfen tekrar dene."),
  );
}

/** Per-user data stays fresh this long; every save below clears it at once. */
const USER_TTL = 10 * 60 * 1000;
/** Duels change when the other player moves, so they are refreshed more often. */
const DUELS_TTL = 30 * 1000;

export function getProfile(): Promise<Profile | null> {
  return memo("user:profile", USER_TTL, loadProfile);
}

async function loadProfile(): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "username, streak_count, streak_best, streak_last_date, learned_deck_ids, learned_word_ids, duel_wins, duel_losses, duel_draws",
    )
    .maybeSingle();
  if (error) fail(error);
  return data;
}

export function getUserDecks(): Promise<UserDeck[]> {
  return memo("user:decks", USER_TTL, async () => {
    const { data, error } = await supabase
      .from("user_decks")
      .select("deck_id, stage, next_review_at, known_word_ids");
    if (error) fail(error);
    return data ?? [];
  });
}

export function getUserTopics(): Promise<UserTopic[]> {
  return memo("user:topics", USER_TTL, async () => {
    const { data, error } = await supabase
      .from("user_grammar")
      .select("topic_id, stage, next_review_at, sections_done, success_count");
    if (error) fail(error);
    return data ?? [];
  });
}

/** Same rule as the database check on profiles.username. */
export const NICKNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export async function setNickname(nickname: string) {
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) throw new ApiError("Oturum bulunamadı. Tekrar giriş yap.");
  const { error } = await supabase
    .from("profiles")
    .update({ username: nickname })
    .eq("id", id);
  if (error) fail(error);
  invalidate("user:");
}

export async function startDeck(deckId: number) {
  const { error } = await supabase.rpc("start_deck", { p_deck_id: deckId });
  if (error) fail(error);
  invalidate("user:");
}

/** Marks the whole deck as learned (all its words drop out of reviews). */
export async function learnDeck(deckId: number) {
  const { error } = await supabase.rpc("learn_deck", { p_deck_id: deckId });
  if (error) fail(error);
  invalidate("user:");
}

export type SessionResult =
  | { learned: true }
  | {
      learned: false;
      advanced: boolean;
      stage: number;
      next_review_at: string;
      known_count: number;
      word_count: number;
    };

export async function completeDeckSession(
  deckId: number,
  known: number[],
): Promise<SessionResult> {
  const { data, error } = await supabase.rpc("complete_deck_session", {
    p_deck_id: deckId,
    p_known: known,
  });
  if (error) fail(error);
  invalidate("user:");
  return data as SessionResult;
}

export async function completeGrammarSection(topicId: number, section: number) {
  const { error } = await supabase.rpc("complete_grammar_section", {
    p_topic_id: topicId,
    p_section: section,
  });
  if (error) fail(error);
  invalidate("user:");
}

export type TestResult = {
  correct: number;
  total: number;
  passed: boolean;
  scheduled: boolean;
  next_review_at: string;
};

export async function completeGrammarTest(
  topicId: number,
  answers: number[],
): Promise<TestResult> {
  const { data, error } = await supabase.rpc("complete_grammar_test", {
    p_topic_id: topicId,
    p_answers: answers,
  });
  if (error) fail(error);
  invalidate("user:");
  return data as TestResult;
}

// ---------------------------------------------------------------------------
// Duels
// ---------------------------------------------------------------------------

export type DuelRow = {
  id: string;
  created_at: string;
  status: string;
  opponent_nickname: string;
  question_count: number;
  my_finished: boolean;
  their_finished: boolean;
  my_score: number | null;
  my_time_ms: number | null;
  their_score: number | null;
  their_time_ms: number | null;
};

export type DuelQuestion = { english: string; options: string[] };

export function getDuels(duelId?: string): Promise<DuelRow[]> {
  return memo(`user:duels:${duelId ?? "all"}`, DUELS_TTL, async () => {
    const { data, error } = await supabase.rpc(
      "my_duels",
      duelId ? { p_duel_id: duelId } : {},
    );
    if (error) fail(error);
    return (data ?? []) as DuelRow[];
  });
}

export async function createDuel(nickname: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_duel", {
    p_opponent_nickname: nickname,
  });
  if (error || !data) fail(error);
  invalidate("user:");
  return data;
}

export async function startDuel(duelId: string): Promise<DuelQuestion[]> {
  const { data, error } = await supabase.rpc("start_duel", {
    p_duel_id: duelId,
  });
  if (error || !Array.isArray(data)) fail(error);
  invalidate("user:");
  return data as DuelQuestion[];
}

export async function submitDuel(
  duelId: string,
  answers: number[],
): Promise<number> {
  const { data, error } = await supabase.rpc("submit_duel", {
    p_duel_id: duelId,
    p_answers: answers,
  });
  if (error) fail(error);
  invalidate("user:");
  return data as number;
}

export async function deleteAccount() {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) fail(error);
  invalidate("user:");
  await supabase.auth.signOut();
}
