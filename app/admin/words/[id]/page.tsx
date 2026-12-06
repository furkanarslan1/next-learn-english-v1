import { notFound } from "next/navigation";
import { connection } from "next/server";
import { wordToForm } from "@/lib/admin-card";
import { createClient } from "@/lib/supabase/server";
import { parseWordDetails } from "@/lib/words";
import { WordForm } from "../../word-form";

export default async function EditWordPage({ params, searchParams }: PageProps<"/admin/words/[id]">) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const saved = Boolean((await searchParams).saved);

  const supabase = await createClient();
  const [{ data: word }, { data: decks }] = await Promise.all([
    supabase
      .from("words")
      .select("id, english, turkish, level, part_of_speech, synonyms, details, deck_words(deck_id)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("decks").select("id, title, level").order("level").order("position"),
  ]);
  if (!word) notFound();

  return (
    <main className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-bold">{word.english}</h1>
      <WordForm
        key={id}
        id={id}
        values={wordToForm({ ...word, details: parseWordDetails(word.details) })}
        deckId={word.deck_words[0]?.deck_id}
        decks={decks ?? []}
        saved={saved}
      />
    </main>
  );
}
