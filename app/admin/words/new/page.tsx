import { connection } from "next/server";
import type { WordFormValues } from "@/lib/admin-card";
import { createClient } from "@/lib/supabase/server";
import { WordForm } from "../../word-form";

const EMPTY: WordFormValues = {
  english: "", turkish: "", level: "B1", part_of_speech: "", synonyms: "",
  level_label: "", ipa: "", meanings: "", when: "", examples: "", notes: "",
};

export default async function NewWordPage() {
  await connection();
  const supabase = await createClient();
  const { data: decks } = await supabase.from("decks").select("id, title, level").order("level").order("position");
  return (
    <main className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-bold">Yeni kelime</h1>
      <WordForm values={EMPTY} decks={decks ?? []} />
    </main>
  );
}
