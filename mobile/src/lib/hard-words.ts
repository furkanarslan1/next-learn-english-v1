// "Zorlandıklarım": words of active decks that have had at least one session
// but are still not marked "Biliyorum". Built on the phone from the progress
// rows and the cached deck content, so it costs no extra database reads.

import type { UserDeck } from "./api";
import { getDeck, type DeckWord } from "./content";

export async function getHardWords(userDecks: UserDeck[]): Promise<DeckWord[]> {
  const reviewed = userDecks.filter((u) => u.stage > 0);
  const decks = await Promise.all(reviewed.map((u) => getDeck(u.deck_id)));
  return reviewed.flatMap((u, i) => (decks[i]?.words ?? []).filter((w) => !u.known_word_ids.includes(w.id)));
}
