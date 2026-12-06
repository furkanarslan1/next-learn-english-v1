"use server";

import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

// The rules live in the database (start_deck, complete_deck_session), shared with
// the mobile app. These actions only call them and redirect.

export async function startDeck(deckId: number) {
  const supabase = await createClient();
  await requireUserId(supabase);
  // Fails for a learned deck or a 4th active deck; the list page explains both.
  const { error } = await supabase.rpc("start_deck", { p_deck_id: deckId });
  redirect(error ? "/words" : `/words/${deckId}`);
}

/** Saves one study session: the words marked "Biliyorum". */
export async function completeSession(deckId: number, markedKnown: number[]) {
  const supabase = await createClient();
  await requireUserId(supabase);
  await supabase.rpc("complete_deck_session", { p_deck_id: deckId, p_known: markedKnown });
  redirect("/words");
}

export async function learnDeck(deckId: number) {
  const supabase = await createClient();
  await requireUserId(supabase);
  await supabase.rpc("learn_deck", { p_deck_id: deckId });
  redirect("/words");
}
