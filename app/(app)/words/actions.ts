"use server";

import { redirect } from "next/navigation";
import { getDeck } from "@/lib/content";
import { msUntil, scheduleNext } from "@/lib/srs";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function startDeck(deckId: number) {
  const supabase = await createClient();
  const userId = await requireUserId(supabase);

  const { data: profile } = await supabase.from("profiles").select("learned_deck_ids").single();
  if (profile?.learned_deck_ids.includes(deckId)) redirect("/words");

  // The 3-active-decks limit is enforced by a trigger (enforce_max_active_decks),
  // so there is no separate count query here: a 4th deck fails the insert.
  const { error } = await supabase
    .from("user_decks")
    .upsert(
      { user_id: userId, deck_id: deckId },
      { onConflict: "user_id,deck_id", ignoreDuplicates: true },
    );
  if (error) redirect("/words");

  redirect(`/words/${deckId}`);
}

/** Saves the result of one study session. */
export async function completeSession(deckId: number, markedKnown: number[]) {
  const supabase = await createClient();
  const userId = await requireUserId(supabase);

  const [{ data: row }, deck] = await Promise.all([
    supabase
      .from("user_decks")
      .select("stage, next_review_at, success_count, known_word_ids")
      .eq("user_id", userId)
      .eq("deck_id", deckId)
      .maybeSingle(),
    getDeck(deckId),
  ]);
  if (!row || !deck) redirect("/words");

  const deckWordIds = new Set(deck.words.map((w) => w.id));
  const known = [
    ...new Set([...row.known_word_ids, ...markedKnown.filter((id) => deckWordIds.has(id))]),
  ];
  const knownSet = new Set(known);

  // Only a real session on an active deck counts for the streak. It runs alongside
  // the save instead of before it.
  const streak = supabase.rpc("touch_streak");

  // Every word is known: the deck is learned.
  if ([...deckWordIds].every((id) => knownSet.has(id))) {
    await Promise.all([streak, supabase.rpc("learn_deck", { p_deck_id: deckId })]);
    redirect("/words");
  }

  // The schedule only advances when the review was actually due.
  const isDue = msUntil(row.next_review_at) <= 0;
  const update = supabase
    .from("user_decks")
    .update(
      isDue
        ? {
            ...scheduleNext(row.stage),
            success_count: row.success_count + 1,
            known_word_ids: known,
          }
        : { known_word_ids: known },
    )
    .eq("user_id", userId)
    .eq("deck_id", deckId);
  // success_count goes up by one on every advance, so it works as a version number:
  // when the same session is sent twice (double tap, two tabs), both requests read
  // the same row, but only the first update still matches it. The second one
  // changes nothing instead of advancing the schedule a second time.
  await Promise.all([streak, isDue ? update.eq("success_count", row.success_count) : update]);

  redirect("/words");
}

export async function learnDeck(deckId: number) {
  const supabase = await createClient();
  await requireUserId(supabase);
  await supabase.rpc("learn_deck", { p_deck_id: deckId });
  redirect("/words");
}
