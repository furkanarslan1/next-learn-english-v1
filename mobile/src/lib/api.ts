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
  /** Duels against recorded games: practice, kept apart from the duel record. */
  replay_wins: number;
  replay_losses: number;
  replay_draws: number;
  plan: string;
  plan_expires_at: string | null;
  /** false: hidden from other players (no friend search, no random duels). */
  nickname_visible: boolean;
};

export type UserDeck = {
  deck_id: number;
  stage: number;
  next_review_at: string;
  known_word_ids: number[];
};

/** A deck the user left; start_deck resumes it with this progress. */
export type PausedDeck = { deck_id: number; known_word_ids: number[] };

export type UserTopic = {
  topic_id: number;
  stage: number;
  next_review_at: string | null;
  sections_done: number;
  success_count: number;
};

/** Error codes raised by the database functions, in Turkish. */
const MESSAGES: Record<string, string> = {
  max_active_decks: "Paketindeki aktif deste sınırına ulaştın. Önce birini bitir ya da paketini yükselt.",
  plan_required: "Bu konu Pro ve Gold paketlerde açık.",
  plan_required_duel:
    "Ücretsiz pakette aynı anda 1 arkadaş düellosu açabilirsin. Rastgele rakip her zaman açık; sınırsız arkadaş düellosu için Pro'ya geç.",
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
  no_opponent_found: "Şu an eşleşecek rakip ya da kayıtlı oyun yok. Biraz sonra tekrar dene ya da arkadaşına meydan oku.",
  nickname_required: "Düello için önce bir nickname seçmelisin.",
  nickname_hidden: "Nickname'in gizli. Rastgele rakiple oynamak için Profil'den görünür yap.",
  already_submitted: "Bu düelloyu zaten oynadın.",
  not_started: "Önce düelloyu başlatmalısın.",
  message_too_short: "Mesajın çok kısa; biraz daha anlatır mısın?",
  message_too_long: "Mesaj en fazla 2000 karakter olabilir.",
  too_many_messages: "Bugün çok mesaj gönderdin. Yarın tekrar yazabilirsin; mesajların bize ulaştı.",
  bad_topic: "Bir konu seç.",
};

export class ApiError extends Error {
  /** The database's error code, e.g. "max_active_decks". */
  code = "";
}

/** Turns a Supabase error into a readable Turkish message. */
function fail(error: { message?: string; code?: string } | null): never {
  const code = error?.message ?? "";
  const err = new ApiError(
    MESSAGES[code] ??
      (error?.code === "23505"
        ? "Bu nickname zaten alınmış."
        : /network|fetch|abort/i.test(code)
          ? "Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et."
          : "Bir şeyler ters gitti. Lütfen tekrar dene."),
  );
  err.code = code;
  throw err;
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
      "username, streak_count, streak_best, streak_last_date, learned_deck_ids, learned_word_ids, duel_wins, duel_losses, duel_draws, replay_wins, replay_losses, replay_draws, plan, plan_expires_at, nickname_visible",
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

export const SUPPORT_TOPICS = ["soru", "hata", "öneri", "ödeme", "diğer"] as const;
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];

/** "Bize yaz": the message goes to the admin panel. */
export async function sendSupportMessage(topic: SupportTopic, message: string, appInfo: string) {
  const { error } = await supabase.rpc("send_support_message", { p_topic: topic, p_message: message, p_app_info: appInfo });
  if (error) fail(error);
}

export async function setNicknameVisible(visible: boolean) {
  const { error } = await supabase.rpc("set_nickname_visible", { p_visible: visible });
  if (error) fail(error);
  invalidate("user:");
}

export async function startDeck(deckId: number) {
  const { error } = await supabase.rpc("start_deck", { p_deck_id: deckId });
  if (error) fail(error);
  invalidate("user:");
}

/** Leaves an active deck: frees its slot, keeps its progress for later. */
export async function leaveDeck(deckId: number) {
  const { error } = await supabase.rpc("leave_deck", { p_deck_id: deckId });
  if (error) fail(error);
  invalidate("user:");
}

export function getPausedDecks(): Promise<PausedDeck[]> {
  return memo("user:paused", USER_TTL, async () => {
    const { data, error } = await supabase.from("paused_decks").select("deck_id, known_word_ids");
    if (error) fail(error);
    return data ?? [];
  });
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
      /** Done much later than planned: one step back instead of forward. */
      lapsed?: boolean;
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
  /** friend: by nickname · random: matched live · replay: a recorded game. */
  kind: "friend" | "random" | "replay";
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

/** One matchmaking poll: matched with someone searching, or still waiting. */
export async function findRandomDuel(): Promise<{ status: "waiting" | "matched"; duel_id?: string }> {
  const { data, error } = await supabase.rpc("find_random_duel");
  if (error || !data) fail(error);
  return data as { status: "waiting" | "matched"; duel_id?: string };
}

/** Stops searching; returns a duel if someone matched in the meantime. */
export async function cancelRandomDuel(): Promise<string | null> {
  const { data, error } = await supabase.rpc("cancel_random_duel");
  if (error) fail(error);
  return data;
}

/** Nobody found: a real player's recorded game (or a last-moment live match). */
export async function replayDuel(): Promise<string> {
  const { data, error } = await supabase.rpc("replay_duel");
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
