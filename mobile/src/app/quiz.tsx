// One screen for every practice game:
//   source=deck&id=<deckId>   words of a deck
//   source=practice           random words the user already knows
//   source=hard               words the user struggles with (Zorlandıklarım)
//   source=grammar&slug=<s>   sentences of a grammar topic (tf / match)
// mode = fill | tf | match

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FillQuiz, MatchGame, TrueFalseQuiz } from "@/components/quiz";
import { Button, Card, ErrorBox, Loading, Screen, T } from "@/components/ui";
import { countPractice, getPlan, practiceLeft } from "@/lib/plan";
import { getProfile, getUserDecks } from "@/lib/api";
import { getHardWords } from "@/lib/hard-words";
import { getDeck, getGrammarTopic, getWordsByIds } from "@/lib/content";
import {
  buildFillQuestions,
  buildGrammarTrueFalse,
  buildMatchRounds,
  buildTrueFalseQuestions,
  FREE_PRACTICE_PER_DAY,
  grammarMatchItems,
  pickRandom,
  type FillQuestion,
  type MatchRound,
  type QuizWord,
  type TrueFalseQuestion,
} from "@/lib/shared";

const PRACTICE_COUNT = 10;
const TITLES = { fill: "Boşluk doldurma", tf: "Doğru / Yanlış", match: "Eşleştirme" } as const;
type Mode = keyof typeof TITLES;

type Game =
  | { mode: "fill"; questions: FillQuestion[] }
  | { mode: "tf"; questions: TrueFalseQuestion[]; prompt?: string }
  | { mode: "match"; rounds: MatchRound[] }
  | { empty: string }
  | { locked: string };

/** Free plan: no Zorlandıklarım, and a few games a day. */
async function loadGame(params: Record<string, string | undefined>): Promise<Game> {
  const plan = await getPlan();
  if (plan === "free" && params.source === "hard") {
    return { locked: "Zorlandığın kelimelerle pratik Pro ve Gold paketlerde açık." };
  }
  if (practiceLeft(plan) <= 0) {
    return { locked: `Ücretsiz pakette günde ${FREE_PRACTICE_PER_DAY} pratik oyunu oynayabilirsin. Yarın yine gel ya da Pro ile sınırsız oyna.` };
  }
  const game = await buildGame(params);
  if (plan === "free" && !("empty" in game)) countPractice();
  return game;
}

async function buildGame(params: Record<string, string | undefined>): Promise<Game> {
  const mode = (params.mode as Mode) in TITLES ? (params.mode as Mode) : "tf";

  if (params.source === "grammar") {
    const topic = params.slug ? await getGrammarTopic(params.slug) : null;
    if (!topic) return { empty: "Konu bulunamadı." };
    if (mode === "match") {
      const items = pickRandom(grammarMatchItems(topic.content), 8);
      if (items.length < 2) return { empty: "Bu konuda eşleştirme için yeterli örnek yok." };
      return { mode, rounds: buildMatchRounds(items, 4) };
    }
    const questions = buildGrammarTrueFalse(topic.content.exercises);
    if (!questions.length) return { empty: "Bu konuda alıştırma yok." };
    return { mode: "tf", questions, prompt: "Bu cümle dilbilgisi açısından doğru mu?" };
  }

  let words: QuizWord[];
  if (params.source === "deck") {
    const deck = await getDeck(Number(params.id));
    words = deck?.words ?? [];
  } else if (params.source === "hard") {
    words = pickRandom(await getHardWords(await getUserDecks()), PRACTICE_COUNT);
  } else {
    // Words the user knows: learned decks plus "Biliyorum" words of active decks.
    const [profile, decks] = await Promise.all([getProfile(), getUserDecks()]);
    const ids = [...new Set([...(profile?.learned_word_ids ?? []), ...decks.flatMap((d) => d.known_word_ids)])];
    words = await getWordsByIds(pickRandom(ids, PRACTICE_COUNT));
  }
  if (words.length < 2) {
    return {
      empty:
        'Henüz yeterli kelime yok. Bir deste çalışıp birkaç kelimeyi "Biliyorum" olarak işaretle, sonra buraya dön.',
    };
  }
  if (mode === "fill") return { mode, questions: buildFillQuestions(words) };
  if (mode === "match") return { mode, rounds: buildMatchRounds(words) };
  return { mode, questions: buildTrueFalseQuestions(words) };
}

export default function Quiz() {
  const params = useLocalSearchParams<{ source?: string; mode?: string; id?: string; slug?: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  const { source, mode, id, slug } = params;
  // `round` changes for "play again" and "retry": a new random game is loaded.
  useEffect(() => {
    let alive = true;
    loadGame({ source, mode, id, slug }).then(
      (g) => alive && setGame(g),
      (e) => alive && setError(e instanceof Error ? e.message : "Yüklenemedi."),
    );
    return () => {
      alive = false;
    };
  }, [source, mode, id, slug, round]);

  const again = () => {
    setGame(null);
    setRound((r) => r + 1);
  };
  const title = TITLES[(params.mode as Mode) in TITLES ? (params.mode as Mode) : "tf"];

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setError(null);
            again();
          }}
        />
      ) : !game ? (
        <Loading />
      ) : "locked" in game ? (
        <Card style={{ gap: 12 }}>
          <T size={20} weight="800">
            Pro özelliği
          </T>
          <T tone="muted">{game.locked}</T>
          <Button title="Paketleri gör" onPress={() => router.replace("/plans")} />
        </Card>
      ) : "empty" in game ? (
        <Card>
          <T tone="muted">{game.empty}</T>
        </Card>
      ) : game.mode === "fill" ? (
        <FillQuiz key={round} questions={game.questions} onAgain={again} />
      ) : game.mode === "tf" ? (
        <TrueFalseQuiz key={round} questions={game.questions} prompt={game.prompt} onAgain={again} />
      ) : (
        <MatchGame key={round} rounds={game.rounds} onAgain={again} />
      )}
    </Screen>
  );
}
