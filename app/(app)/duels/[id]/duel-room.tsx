"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { startDuel, type DuelQuestion } from "../actions";
import { Play } from "./play";

/**
 * "Başla" fetches the questions and starts the clock on the server. Each player
 * plays at their own time; there is no live connection.
 */
export function DuelRoom({ duelId, questionCount }: { duelId: string; questionCount: number }) {
  const [questions, setQuestions] = useState<DuelQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, startStarting] = useTransition();

  const begin = () =>
    startStarting(async () => {
      setError(null);
      const result = await startDuel(duelId);
      if ("error" in result) setError(result.error);
      else setQuestions(result.questions);
    });

  if (questions) return <Play duelId={duelId} questions={questions} />;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Hazır mısın?</h2>
        <p className="text-sm text-muted-foreground">
          {questionCount} soru var. Her kelimenin Türkçesini seç. Süre &quot;Başla&quot;ya
          bastığın an başlar ve sayfayı yenilesen de durmaz. Eşitlikte hızlı olan kazanır.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button onClick={begin} disabled={starting}>
          {starting ? "Sorular geliyor…" : "Başla"}
        </Button>
      </CardContent>
    </Card>
  );
}
