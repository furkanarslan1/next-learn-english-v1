import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DeckRow, NewDeck } from "./deck-forms";

export default async function AdminDecksPage() {
  await connection();
  const supabase = await createClient();
  const { data: decks, error } = await supabase
    .from("decks")
    .select("id, title, level, deck_words(count)")
    .order("level")
    .order("position");

  return (
    <main className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-bold">Desteler</h1>
      <NewDeck />
      {error ? (
        <p role="alert" className="text-sm text-destructive">Desteler okunamadı: {error.message}</p>
      ) : (
        <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border bg-card">
          {decks.map((d) => (
            <DeckRow key={d.id} id={d.id} title={d.title} level={d.level} count={d.deck_words[0]?.count ?? 0} />
          ))}
        </ul>
      )}
    </main>
  );
}
