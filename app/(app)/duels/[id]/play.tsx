"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { submitDuel, type DuelQuestion } from "../actions";

/** Plays the questions. The clock already runs on the server (see startDuel). */
export function Play({ duelId, questions }: { duelId: string; questions: DuelQuestion[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const index = Math.min(answers.length, questions.length - 1);
  const question = questions[index];
  const allAnswered = answers.length >= questions.length;

  const send = (list: number[]) => {
    setFailed(false);
    startTransition(async () => {
      const { ok } = await submitDuel(duelId, list);
      if (!ok) {
        setFailed(true);
        return;
      }
      router.refresh(); // the page now shows the result
    });
  };

  const choose = (option: number) => {
    if (pending || allAnswered) return;
    const next = [...answers, option];
    setAnswers(next);
    if (next.length === questions.length) send(next);
  };

  if (allAnswered) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-3">
          {failed ? (
            <>
              <p role="alert" className="text-sm text-destructive">
                Cevapların gönderilemedi. Bağlantını kontrol edip tekrar gönder.
              </p>
              <Button onClick={() => send(answers)} disabled={pending}>
                Tekrar gönder
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Sonuç gönderiliyor…</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground tabular-nums">
        Soru {index + 1}/{questions.length}
      </p>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="font-display text-4xl font-bold tracking-tight">{question.english}</p>
          <div className="flex flex-col gap-2">
            {question.options.map((option, i) => (
              <Button
                key={`${index}-${i}`}
                variant="outline"
                className="h-auto justify-start whitespace-normal py-3 text-left text-base"
                onClick={() => choose(i)}
              >
                {option}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
