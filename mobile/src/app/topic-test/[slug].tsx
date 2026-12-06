// The topic test. Each answer is explained right away; the database grades the
// whole test again and moves the review schedule (passing = 70%).

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Button, Card, ErrorBox, Loading, ProgressBar, Screen, T } from "@/components/ui";
import { completeGrammarTest, type TestResult } from "@/lib/api";
import { getGrammarTopic } from "@/lib/content";
import { formatWhen } from "@/lib/format";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { radius, space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function TopicTest() {
  const c = useColors();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { refreshProfile } = useSession();
  const { data: topic, error, loading, reload } = useLoad(() => getGrammarTopic(slug), slug);
  const [answers, setAnswers] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  if (loading && !topic) return <Screen><Loading /></Screen>;
  if (error && !topic) return <Screen><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!topic) return <Screen><ErrorBox message="Konu bulunamadı." /></Screen>;

  const exercises = topic.content.exercises;
  const picked = (i: number) => answers[i];
  if (exercises.length === 0) return <Screen><ErrorBox message="Bu konuda test yok." /></Screen>;

  if (result) {
    return (
      <Screen>
        <Stack.Screen options={{ title: topic.title }} />
        <Card>
          <T size={26} weight="800">
            {result.correct}/{result.total}
          </T>
          <T weight="700" tone={result.passed ? "success" : "destructive"}>
            {result.passed ? "Geçtin! 🎉" : "Bu sefer olmadı."}
          </T>
          <T tone="muted">
            {!result.scheduled
              ? `Tekrar zamanı gelmediği için takvim değişmedi. Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
              : result.passed
                ? `Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
                : `Konuyu tekrar gözden geçir. Sonraki deneme: ${formatWhen(result.next_review_at)}.`}
          </T>
          <Button title="Konuya dön" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  const submit = async (all: number[]) => {
    setBusy(true);
    try {
      setResult(await completeGrammarTest(topic.id, all));
      void refreshProfile();
      void loadProgress().catch(() => {});
    } catch (e) {
      Alert.alert("Kaydedilemedi", e instanceof Error ? e.message : "");
    } finally {
      setBusy(false);
    }
  };

  // Show the current question; after answering, its explanation and "next".
  const shown = Math.min(pos, exercises.length - 1);
  const answered = picked(shown) !== undefined;
  const ex = exercises[shown];
  const [first, rest] = ex.sentence.split("___");

  return (
    <Screen>
      <Stack.Screen options={{ title: topic.title }} />
      <View style={{ gap: space.xs }}>
        <T size={13} tone="muted">
          Soru {shown + 1}/{exercises.length}
        </T>
        <ProgressBar value={answers.length / exercises.length} />
      </View>
      <Card>
        <T size={20} weight="700">
          {first}
          <T size={20} weight="800" tone="primary">
            {answered ? ex.options[picked(shown)] : "_____"}
          </T>
          {rest ?? ""}
        </T>
      </Card>
      <View style={{ gap: space.sm }}>
        {ex.options.map((o, i) => {
          const isPicked = picked(shown) === i;
          const isRight = i === ex.answer;
          const border = !answered
            ? "transparent"
            : isRight
              ? c.success
              : isPicked
                ? c.destructive
                : "transparent";
          return (
            <Pressable
              key={o + i}
              disabled={answered}
              accessibilityRole="button"
              onPress={() => setAnswers((a) => (a.length === shown ? [...a, i] : a))}
              style={({ pressed }) => ({
                borderWidth: 2,
                borderColor: border,
                borderRadius: radius.lg,
                borderCurve: "continuous",
                padding: space.lg,
                backgroundColor: c.card,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <T weight="600">{o}</T>
            </Pressable>
          );
        })}
      </View>
      {answered && (
        <>
          <T tone={picked(shown) === ex.answer ? "success" : "destructive"} weight="700" accessibilityRole="alert">
            {picked(shown) === ex.answer ? "Doğru!" : "Yanlış."}
          </T>
          {ex.explanation ? <T tone="muted">{ex.explanation}</T> : null}
          {answers.length < exercises.length ? (
            <Button title="Sonraki" onPress={() => setPos((p) => p + 1)} />
          ) : (
            <Button title="Testi bitir" loading={busy} onPress={() => submit(answers)} />
          )}
        </>
      )}
    </Screen>
  );
}
