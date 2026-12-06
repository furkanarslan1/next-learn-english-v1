"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteMessage, resolveMessage, type AdminState } from "../actions";

export function MessageActions({ id, resolved, email }: { id: number; resolved: boolean; email: string | null }) {
  const [state, setState] = useState<AdminState>();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<AdminState>) => start(async () => setState(await action()));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {email && (
        <Button variant="outline" size="sm" nativeButton={false} render={<a href={`mailto:${email}?subject=İngilizce Öğren`} />}>
          E-postayla yanıtla
        </Button>
      )}
      <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => resolveMessage(id, !resolved))}>
        {resolved ? "Tekrar aç" : "Çözüldü"}
      </Button>
      <Button variant="destructive" size="sm" disabled={pending} onClick={() => run(() => deleteMessage(id))}>
        Sil
      </Button>
      {state?.error && <span role="alert" className="text-sm text-destructive">{state.error}</span>}
    </div>
  );
}
