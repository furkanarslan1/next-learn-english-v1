"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { FiCheck, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SwipeCard, type SwipeCardHandle, type SwipeDirection } from "@/components/swipe-card";
import { completeSession, learnDeck } from "../actions";

type Word = {
  id: number;
  english: string;
  turkish: string;
  part_of_speech: string | null;
  example_en: string | null;
  example_tr: string | null;
  usage_note: string | null;
  synonyms: string[];
};

const PART_OF_SPEECH_TR: Record<string, string> = {
  noun: "isim",
  verb: "fiil",
  adjective: "sıfat",
  adverb: "zarf",
  "noun/verb": "isim/fiil",
  preposition: "edat",
  conjunction: "bağlaç",
  phrase: "kalıp",
  "phrasal verb": "deyimsel fiil",
};

export function Study({
  deckId,
  title,
  words,
  isDue,
}: {
  deckId: number;
  title: string;
  words: Word[];
  isDue: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [pending, startTransition] = useTransition();
  const cardRef = useRef<SwipeCardHandle>(null);

  const isSummary = index >= words.length;
  const word = words[index];

  const toggleKnown = (id: number) =>
    setKnown((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Swipe left = next card, swipe right = previous card.
  const onSwipe = (direction: SwipeDirection) =>
    setIndex((i) => Math.max(0, direction === "left" ? i + 1 : i - 1));

  const goPrevious = () =>
    isSummary ? setIndex(words.length - 1) : cardRef.current?.swipe("right");
  const goNext = () => cardRef.current?.swipe("left");

  // Arrow keys move between cards on a keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=dialog]")) return;
      if (e.key === "ArrowRight") cardRef.current?.swipe("left");
      else if (e.key === "ArrowLeft") cardRef.current?.swipe("right");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <span className="text-sm text-muted-foreground tabular-nums">
            {Math.min(index + 1, words.length)}/{words.length}
          </span>
        </div>
        <div
          className="h-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Oturum ilerlemesi"
          aria-valuemin={0}
          aria-valuemax={words.length}
          aria-valuenow={Math.min(index, words.length)}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${words.length ? (Math.min(index, words.length) / words.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {!isDue && (
        <p className="text-sm text-muted-foreground">
          Henüz tekrar zamanı gelmedi. Bu ekstra pratik, tekrar takvimini ilerletmez.
        </p>
      )}

      {isSummary ? (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Oturum tamamlandı</h2>
            <p className="text-sm text-muted-foreground">
              {known.size} kelime &quot;biliyorum&quot; olarak işaretlendi.
            </p>
            <Button
              disabled={pending}
              onClick={() => startTransition(() => completeSession(deckId, [...known]))}
            >
              Oturumu bitir
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => startTransition(() => learnDeck(deckId))}
            >
              Desteyi öğrendim
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => setIndex(0)}>
              Kartları tekrar gez
            </Button>
            <div className="grid gap-2">
              <Button
                variant="secondary"
                nativeButton={false}
                render={<Link href={`/words/${deckId}/test/match`} />}
              >
                Eşleştirme
              </Button>
              <Button
                variant="secondary"
                nativeButton={false}
                render={<Link href={`/words/${deckId}/test/fill`} />}
              >
                Boşluk doldurma
              </Button>
              <Button
                variant="secondary"
                nativeButton={false}
                render={<Link href={`/words/${deckId}/test/tf`} />}
              >
                Doğru / Yanlış
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              Testler isteğe bağlıdır.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="relative">
          {/* A hint of the cards waiting underneath. */}
          {index + 1 < words.length && (
            <div
              aria-hidden
              className="absolute inset-x-3 -bottom-2 top-3 -z-10 rounded-2xl bg-card ring-1 ring-border"
            />
          )}
          <SwipeCard
            key={word.id}
            ref={cardRef}
            onSwipe={onSwipe}
            canSwipeRight={index > 0}
            className="index-card rounded-2xl ring-0"
          >
            <div className="flex min-h-80 flex-col gap-5 py-6 pr-5 pl-12">
              <div className="flex flex-col gap-1">
                <p className="font-display text-[2.75rem] leading-none font-bold tracking-tight [font-stretch:85%]">
                  <span className="highlight" data-on={known.has(word.id)}>
                    {word.english}
                  </span>
                </p>
                {word.part_of_speech && (
                  <p className="text-sm text-muted-foreground italic">
                    {PART_OF_SPEECH_TR[word.part_of_speech] ?? word.part_of_speech}
                  </p>
                )}
              </div>

              <p className="text-xl font-semibold text-primary">{word.turkish}</p>

              {word.synonyms.length > 0 && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Eş anlamlılar: </span>
                  <span className="font-semibold">{word.synonyms.join(", ")}</span>
                </p>
              )}

              {word.example_en && (
                <div className="text-[15px] leading-7">
                  <p className="italic">{word.example_en}</p>
                  {word.example_tr && (
                    <p className="mt-1 text-muted-foreground">{word.example_tr}</p>
                  )}
                </div>
              )}

              {word.usage_note && (
                <div className="text-sm">
                  <p className="font-medium">Ne için kullanılır?</p>
                  <p className="text-muted-foreground">{word.usage_note}</p>
                </div>
              )}
            </div>
          </SwipeCard>
        </div>
      )}

      {!isSummary && (
        <>
          <Button
            variant="outline"
            size="lg"
            aria-pressed={known.has(word.id)}
            className="aria-pressed:border-marker aria-pressed:bg-marker aria-pressed:text-marker-foreground"
            onClick={() => toggleKnown(word.id)}
          >
            <FiCheck /> {known.has(word.id) ? "Biliyorum (geri al)" : "Biliyorum"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Sola kaydır: sonraki kart. Sağa kaydır: önceki kart. Klavyede ok tuşları.
          </p>
        </>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label="Önceki"
            disabled={index === 0}
            onClick={goPrevious}
          >
            <FiChevronLeft />
          </Button>
          <p className="flex-1 text-center text-sm text-muted-foreground tabular-nums">
            {known.size > 0 ? `${known.size} kelime biliniyor` : ""}
          </p>
          <Button
            variant="outline"
            size="icon"
            aria-label="Sonraki"
            disabled={isSummary}
            onClick={goNext}
          >
            <FiChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
