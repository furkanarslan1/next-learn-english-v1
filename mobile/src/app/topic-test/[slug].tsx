// The topic test. Each answer is explained right away; the database grades the
// whole test again and moves the review schedule (passing = 70%).

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { Choice } from "@/components/quiz";
import { Button, Card, ErrorBox, Feedback, Loading, ProgressBar, Screen, T } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { completeGrammarTest, type TestResult } from "@/lib/api";
import { getGrammarTopic } from "@/lib/content";
import { formatWhen } from "@/lib/format";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { space, useColors } from "@/lib/theme";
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
        <Card style={{ alignItems: "center", paddingVertical: space.xxl, gap: space.lg }}>
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              borderWidth: 8,
              borderColor: result.passed ? c.success : c.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <T size={34} weight="800" style={{ letterSpacing: -1 }}>
              {result.correct}/{result.total}
            </T>
          </View>
          <T size={22} weight="800" tone={result.passed ? "success" : "default"}>
            {result.passed ? "Geçtin!" : "Bu sefer olmadı"}
          </T>
          <T tone="muted" style={{ textAlign: "center" }}>
            {!result.scheduled
              ? `Tekrar zamanı gelmediği için takvim değişmedi. Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
              : result.passed
                ? `Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
                : `Konuyu tekrar gözden geçir. Sonraki deneme: ${formatWhen(result.next_review_at)}.`}
          </T>
          <Button style={{ alignSelf: "stretch" }} title="Konuya dön" onPress={() => router.back()} />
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
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T size={13} weight="600" tone="muted">
            Boşluğa gelecek doğru seçeneği bul
          </T>
          <T size={13} weight="600" tone="muted">
            {shown + 1} / {exercises.length}
          </T>
        </View>
        <ProgressBar value={answers.length / exercises.length} />
      </View>
      <Card style={{ paddingVertical: space.xl }}>
        <T size={22} weight="700" style={{ lineHeight: 32 }}>
          {first}
          <T
            size={22}
            weight="800"
            tone={answered ? (picked(shown) === ex.answer ? "success" : "destructive") : "primary"}
          >
            {answered ? ex.options[picked(shown)] : " ______ "}
          </T>
          {rest ?? ""}
        </T>
      </Card>
      <View style={{ gap: space.sm }}>
        {ex.options.map((o, i) => (
          <Choice
            key={o + i}
            label={o}
            badge={"ABCDEF"[i]}
            state={!answered ? "idle" : i === ex.answer ? "right" : picked(shown) === i ? "wrong" : "dim"}
            onPress={() => {
              if (answers.length !== shown) return;
              if (i === ex.answer) haptic.right();
              else haptic.wrong();
              setAnswers((a) => [...a, i]);
            }}
          />
        ))}
      </View>
      {answered && (
        <>
          <Feedback
            ok={picked(shown) === ex.answer}
            title={picked(shown) === ex.answer ? "Doğru!" : `Doğrusu: ${ex.options[ex.answer]}`}
            text={ex.explanation || null}
          />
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
