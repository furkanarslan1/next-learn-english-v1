"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LEVELS } from "@/lib/admin-card";
import { deleteDeck, saveDeck, type AdminState } from "../actions";

const select = "h-11 rounded-xl border-2 border-input bg-card px-3 text-sm";

function Feedback({ state }: { state: AdminState }) {
  if (state?.error) return <p role="alert" className="text-sm text-destructive">{state.error}</p>;
  if (state?.message) return <p role="status" className="text-sm text-success">{state.message}</p>;
  return null;
}

export function NewDeck() {
  const [state, action, pending] = useActionState<AdminState, FormData>(saveDeck, undefined);
  return (
    <form action={action} className="flex flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4">
      <span className="text-sm font-semibold">Yeni deste</span>
      <div className="flex flex-wrap gap-2">
        <Input name="title" placeholder="Örn. Sıfatlar · Hava Durumu" required className="max-w-sm" />
        <select name="level" defaultValue="B1" className={select}>
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <Button type="submit" disabled={pending}>{pending ? "Ekleniyor…" : "Ekle"}</Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function DeckRow({ id, title, level, count }: { id: number; title: string; level: string | null; count: number }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(saveDeck, undefined);
  const [deleted, setDeleted] = useState<AdminState>();
  const [deleting, start] = useTransition();

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <Input name="title" defaultValue={title} required className="max-w-sm flex-1" />
        <select name="level" defaultValue={level ?? "A1"} className={select}>
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <Button type="submit" variant="outline" disabled={pending}>Kaydet</Button>
        <Link href={`/admin?deck=${id}`} className="text-sm underline">{count} kelime</Link>
        {count === 0 && (
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => start(async () => setDeleted(await deleteDeck(id)))}
          >
            Sil
          </Button>
        )}
      </form>
      <Feedback state={deleted ?? state} />
    </li>
  );
}
