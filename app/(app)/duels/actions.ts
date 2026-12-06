"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DuelState = { error?: string } | undefined;
export type DuelQuestion = { english: string; options: string[] };

const ERRORS: Record<string, string> = {
  opponent_not_found: "Bu nickname ile bir oyuncu bulunamadı.",
  cannot_duel_self: "Kendine meydan okuyamazsın.",
  not_enough_words: "Düello için yeterli kelime yok.",
  too_many_duels: "Son bir saatte çok fazla düello açtın. Biraz sonra tekrar dene.",
};

const START_ERRORS: Record<string, string> = {
  duel_expired: "Bu düellonun süresi doldu.",
  duel_cancelled: "Rakip hesabını sildiği için bu düello iptal oldu.",
  already_submitted: "Bu düelloyu zaten oynadın.",
};

export async function createDuel(
  _prev: DuelState,
  formData: FormData,
): Promise<DuelState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (!nickname) return { error: "Rakibin nickname'ini yaz." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_duel", {
    p_opponent_nickname: nickname,
  });

  if (error || !data) {
    return {
      error: ERRORS[error?.message ?? ""] ?? "Düello oluşturulamadı. Lütfen tekrar dene.",
    };
  }

  redirect(`/duels/${data}`);
}

/**
 * Starts the clock on the server and returns the questions. Calling it again
 * (e.g. after a page refresh) returns the same questions without resetting the clock.
 */
export async function startDuel(
  duelId: string,
): Promise<{ questions: DuelQuestion[] } | { error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_duel", { p_duel_id: duelId });
  if (error || !Array.isArray(data)) {
    return {
      error:
        START_ERRORS[error?.message ?? ""] ??
        "Düello başlatılamadı. Sayfayı yenileyip tekrar dene.",
    };
  }
  return { questions: data as DuelQuestion[] };
}

/** The score and the time are both computed on the server. */
export async function submitDuel(
  duelId: string,
  answers: number[],
): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_duel", {
    p_duel_id: duelId,
    p_answers: answers,
  });
  // submit_duel also counts the day for the streak, in the same transaction.
  return { ok: !error };
}
