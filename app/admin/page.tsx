import Link from "next/link";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LEVELS } from "@/lib/admin-card";
import { createClient } from "@/lib/supabase/server";

export default async function AdminWordsPage({ searchParams }: PageProps<"/admin">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const level = typeof sp.level === "string" && (LEVELS as readonly string[]).includes(sp.level) ? sp.level : "";
  const deck = Number(sp.deck) || null;

  const supabase = await createClient();
  let query = supabase
    .from("words")
    .select("id, english, turkish, level, details, deck_words!inner(deck_id, decks(title))")
    .order("english")
    .limit(1000);
  if (q) {
    const like = `%${q.replace(/[\\%_,()]/g, (c) => `\\${c}`)}%`;
    query = query.or(`english.ilike.${like},turkish.ilike.${like}`);
  }
  if (level) query = query.eq("level", level as (typeof LEVELS)[number]);
  if (deck) query = query.eq("deck_words.deck_id", deck);
  const [{ data: words, error }, { count }] = await Promise.all([
    query,
    supabase.from("words").select("id", { count: "exact", head: true }),
  ]);

  return (
    <main className="flex flex-col gap-4">
      {sp.deleted && <p role="status" className="text-sm text-success">Kelime silindi.</p>}
      <form className="flex flex-wrap items-end gap-2" action="/admin">
        <Input name="q" defaultValue={q} placeholder="İngilizce ya da Türkçe ara…" className="max-w-xs" />
        <select name="level" defaultValue={level} className="h-11 rounded-xl border-2 border-input bg-card px-3 text-sm">
          <option value="">Tüm seviyeler</option>
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        {deck && <input type="hidden" name="deck" value={deck} />}
        <Button type="submit" variant="outline">Filtrele</Button>
        <Button nativeButton={false} render={<Link href="/admin/words/new" />}>+ Yeni kelime</Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">Kelimeler okunamadı: {error.message}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {words.length} sonuç · toplam {count ?? "?"} kelime
            {deck && (
              <>
                {" "}· <Link href="/admin" className="underline">deste filtresini kaldır</Link>
              </>
            )}
          </p>
          <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border bg-card">
            {words.map((w) => (
              <li key={w.id}>
                <Link href={`/admin/words/${w.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted">
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{w.english}</span>
                    <span className="text-muted-foreground"> — {w.turkish}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {w.deck_words.map((d) => d.decks?.title).join(", ")}
                    </span>
                  </span>
                  {!w.details && <Badge variant="destructive">kart yok</Badge>}
                  <Badge variant="outline">{w.level}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
