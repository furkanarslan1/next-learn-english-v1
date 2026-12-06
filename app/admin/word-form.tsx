"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LEVELS, type WordFormValues } from "@/lib/admin-card";
import { deleteWord, findWord, saveWord, type AdminState } from "./actions";

type Deck = { id: number; title: string; level: string | null };

const area =
  "w-full rounded-xl border-2 border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function WordForm({
  id,
  values,
  deckId,
  decks,
  saved,
}: {
  id?: number;
  values: WordFormValues;
  deckId?: number;
  decks: Deck[];
  saved?: boolean;
}) {
  const [state, action, pending] = useActionState<AdminState, FormData>(saveWord, undefined);
  // New words: warn as soon as the English text matches an existing word.
  const [duplicate, setDuplicate] = useState<number | null>(null);
  const [, startCheck] = useTransition();
  const existingId = state?.existingId ?? duplicate;

  const field = (name: keyof WordFormValues, label: string, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={values[name]} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
  const text = (name: keyof WordFormValues, label: string, rows: number, hint: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <textarea id={name} name={name} rows={rows} defaultValue={values[name]} className={area} />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        {id && <input type="hidden" name="id" value={id} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="english">İngilizce</Label>
            <Input
              id="english"
              name="english"
              defaultValue={values.english}
              required
              autoCapitalize="none"
              onBlur={(e) => {
                const value = e.currentTarget.value;
                startCheck(async () => {
                  const found = await findWord(value);
                  setDuplicate(found && found !== id ? found : null);
                });
              }}
            />
          </div>
          {field("turkish", "Kısa Türkçe anlam", "Testlerde ve düellolarda görünen cevap.")}
        </div>

        {existingId && (
          <div role="alert" className="rounded-2xl border-2 border-destructive/40 bg-destructive/10 p-3 text-sm">
            <strong>Bu kelime zaten var.</strong> Aynı kelime ikinci kez eklenemez.{" "}
            <Link href={`/admin/words/${existingId}`} className="font-semibold underline">
              Mevcut kelimeyi düzenle →
            </Link>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="level">Seviye</Label>
            <select id="level" name="level" defaultValue={values.level} className="h-11 rounded-xl border-2 border-input bg-card px-3 text-sm">
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
          {field("level_label", "Kartta görünen seviye", "Örn. B1–B2. Boşsa seviye yazılır.")}
          {field("part_of_speech", "Tür", "noun, verb, adjective, phrasal verb…")}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {field("ipa", "Okunuş (IPA)", "Örn. /əˈweər/")}
          {field("synonyms", "Eş anlamlılar", "Virgülle ayır.")}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="deck_id">Deste</Label>
          <select
            id="deck_id"
            name="deck_id"
            defaultValue={deckId ?? ""}
            required
            className="h-11 rounded-xl border-2 border-input bg-card px-3 text-sm"
          >
            <option value="" disabled>Deste seç…</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.level} · {d.title}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Her kelime tek bir destededir. Yeni deste için <Link href="/admin/decks" className="underline">Desteler</Link>.
          </p>
        </div>

        {text("meanings", "Anlamlar", 3, "Her satıra bir anlam.")}
        {text("when", "Ne zaman kullanılır?", 2, "Kelimenin hangi durumlarda kullanıldığını kısaca anlat.")}
        {text("examples", "Örnek cümleler", 4, "Her satıra bir örnek: İngilizce cümle | Türkçe çevirisi (en az 2).")}
        {text(
          "notes",
          "Önemli kullanım (isteğe bağlı)",
          7,
          "\"# Başlık\" ile not başlat. Düz satır açıklama; \"+ doğru | çeviri\", \"- yanlış\", \"* nötr | çeviri\".",
        )}

        {state?.error && !state.existingId && (
          <p role="alert" className="text-sm text-destructive">{state.error}</p>
        )}
        {(state?.message || (saved && !state)) && (
          <p role="status" className="text-sm text-success">{state?.message ?? "Kaydedildi."}</p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : id ? "Değişiklikleri kaydet" : "Kelimeyi ekle"}
        </Button>
      </form>

      {id && <DeleteWord id={id} />}
    </div>
  );
}

function DeleteWord({ id }: { id: number }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-2 border-t-2 border-border pt-4">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Kelime kalıcı olarak silinecek. Emin misin?</span>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => start(async () => setError((await deleteWord(id))?.error))}
          >
            {pending ? "Siliniyor…" : "Evet, sil"}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Vazgeç</Button>
        </div>
      ) : (
        <Button variant="destructive" className="self-start" onClick={() => setConfirming(true)}>
          Kelimeyi sil
        </Button>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
