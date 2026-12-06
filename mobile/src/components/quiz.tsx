// Practice games: fill in the blank, true/false and matching. Results are not
// saved (practice never changes the review schedule), so they cost nothing.
// A wrong answer buzzes, a right one taps lightly.

import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Icon } from "@/components/icons";
import { Button, Card, Feedback, Input, ProgressBar, T } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { normalizeAnswer, type FillQuestion, type MatchRound, type TrueFalseQuestion } from "@/lib/shared";
import { radius, space, useColors, useShadow } from "@/lib/theme";

/** Score at the end of a game. */
export function Done({ correct, total, onAgain }: { correct: number; total: number; onAgain?: () => void }) {
  const c = useColors();
  const ratio = total ? correct / total : 0;
  return (
    <Card style={{ alignItems: "center", paddingVertical: space.xxl, gap: space.lg }}>
      <Animated.View
        entering={ZoomIn.springify().damping(14)}
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          borderWidth: 8,
          borderColor: ratio >= 0.7 ? c.success : c.primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T size={34} weight="800" style={{ letterSpacing: -1 }}>
          {correct}/{total}
        </T>
      </Animated.View>
      <View style={{ alignItems: "center", gap: 4 }}>
        <T size={22} weight="800">
          {correct === total ? "Harika, hepsi doğru!" : ratio >= 0.7 ? "Çok iyi!" : "Devam et, gelişiyorsun"}
        </T>
        <T tone="muted" style={{ textAlign: "center" }}>
          {correct === total ? "Bu kelimeler artık senin." : "Yanlışlar bir sonraki tekrarda daha kolay gelecek."}
        </T>
      </View>
      <View style={{ alignSelf: "stretch", gap: space.sm }}>
        {onAgain && <Button title="Tekrar oyna" variant="outline" onPress={onAgain} />}
        <Button title="Bitir" onPress={() => router.back()} />
      </View>
    </Card>
  );
}

function Header({ index, total, hint }: { index: number; total: number; hint?: string }) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <T size={13} weight="600" tone="muted">
          {hint ?? "Soru"}
        </T>
        <T size={13} weight="600" tone="muted">
          {Math.min(index + 1, total)} / {total}
        </T>
      </View>
      <ProgressBar value={index / total} />
    </View>
  );
}

/** A big tappable answer card (true/false, multiple choice). */
export function Choice({
  label,
  badge,
  state,
  onPress,
}: {
  label: string;
  badge?: string;
  /** idle, or after answering: right / wrong (picked) / dim (not picked). */
  state: "idle" | "right" | "wrong" | "dim";
  onPress: () => void;
}) {
  const c = useColors();
  const shadow = useShadow();
  const border = state === "right" ? c.success : state === "wrong" ? c.destructive : "transparent";
  const bg = state === "right" ? c.successSoft : state === "wrong" ? c.destructiveSoft : c.card;
  return (
    <Pressable
      disabled={state !== "idle"}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: state !== "idle" }}
      style={({ pressed }) => [
        {
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          borderWidth: 2,
          borderColor: border,
          backgroundColor: bg,
          borderRadius: radius.lg,
          borderCurve: "continuous",
          padding: space.lg,
          opacity: state === "dim" ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        state === "idle" ? shadow : null,
      ]}
    >
      {badge ? (
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: state === "idle" ? c.muted : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {state === "right" ? (
            <Icon name="check" size={20} color={c.success} strokeWidth={2.6} />
          ) : state === "wrong" ? (
            <Icon name="close" size={20} color={c.destructive} strokeWidth={2.6} />
          ) : (
            <T size={13} weight="700" tone="muted">
              {badge}
            </T>
          )}
        </View>
      ) : null}
      <T weight="600" style={{ flex: 1 }}>
        {label}
      </T>
    </Pressable>
  );
}

export function FillQuiz({ questions, onAgain }: { questions: FillQuestion[]; onAgain?: () => void }) {
  const c = useColors();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);

  if (index >= questions.length) return <Done correct={correct} total={questions.length} onAgain={onAgain} />;
  const q = questions[index];

  const check = () => {
    if (!value.trim()) return;
    const ok = normalizeAnswer(value) === normalizeAnswer(q.answer);
    setChecked(ok);
    if (ok) {
      haptic.right();
      setCorrect((n) => n + 1);
    } else {
      haptic.wrong();
    }
  };
  const next = () => {
    setIndex((i) => i + 1);
    setValue("");
    setChecked(null);
  };

  return (
    <View style={{ gap: space.lg }}>
      <Header index={index} total={questions.length} hint="İngilizcesini yaz" />
      <Animated.View key={q.id} entering={FadeIn.duration(200)}>
        <Card style={{ gap: space.lg, paddingVertical: space.xl }}>
          <T size={26} weight="800" style={{ letterSpacing: -0.5 }}>
            {q.turkish}
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {[...q.answer].map((ch, i) =>
              ch === " " ? (
                <View key={i} style={{ width: 12 }} />
              ) : (
                <View
                  key={i}
                  style={{
                    minWidth: 26,
                    height: 34,
                    borderBottomWidth: 2,
                    borderBottomColor: q.mask[i] ? c.foreground : c.border,
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingBottom: 2,
                  }}
                >
                  <T size={20} weight="700">
                    {q.mask[i] || checked !== null ? ch : ""}
                  </T>
                </View>
              ),
            )}
          </View>
          {!!q.hint && (
            <T tone="muted" style={{ fontStyle: "italic", lineHeight: 22 }}>
              {q.hint}
            </T>
          )}
        </Card>
      </Animated.View>
      <Input
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        editable={checked === null}
        placeholder="Cevabını yaz"
        accessibilityLabel="Cevap"
        onSubmitEditing={checked === null ? check : next}
        style={checked === null ? undefined : { borderColor: checked ? c.success : c.destructive, borderWidth: 2 }}
      />
      {checked !== null && (
        <Feedback ok={checked} title={checked ? "Doğru!" : "Olmadı"} text={checked ? null : `Doğrusu: ${q.answer}`} />
      )}
      {checked === null ? (
        <Button title="Kontrol et" disabled={!value.trim()} onPress={check} />
      ) : (
        <Button title="Sonraki" onPress={next} />
      )}
    </View>
  );
}

export function TrueFalseQuiz({
  questions,
  onAgain,
  prompt = "Bu çeviri doğru mu?",
}: {
  questions: TrueFalseQuestion[];
  onAgain?: () => void;
  prompt?: string;
}) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);

  if (index >= questions.length) return <Done correct={correct} total={questions.length} onAgain={onAgain} />;
  const q = questions[index];
  const ok = answer !== null && answer === q.isTrue;

  const pick = (value: boolean) => {
    if (answer !== null) return;
    setAnswer(value);
    if (value === q.isTrue) {
      haptic.right();
      setCorrect((n) => n + 1);
    } else {
      haptic.wrong();
    }
  };
  const state = (value: boolean) =>
    answer === null ? "idle" : value === q.isTrue ? "right" : value === answer ? "wrong" : "dim";

  return (
    <View style={{ gap: space.lg }}>
      <Header index={index} total={questions.length} hint={prompt} />
      <Animated.View key={q.id + "-" + index} entering={FadeIn.duration(200)}>
        <Card style={{ gap: space.md, paddingVertical: space.xl }}>
          <T size={q.shownTurkish ? 28 : 20} weight={q.shownTurkish ? "800" : "600"} style={{ letterSpacing: -0.3, lineHeight: q.shownTurkish ? 34 : 28 }}>
            {q.english}
          </T>
          {q.shownTurkish ? (
            <T size={20} tone="primary" weight="700">
              {q.shownTurkish}
            </T>
          ) : null}
        </Card>
      </Animated.View>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Choice label="Yanlış" state={state(false)} onPress={() => pick(false)} />
        </View>
        <View style={{ flex: 1 }}>
          <Choice label="Doğru" state={state(true)} onPress={() => pick(true)} />
        </View>
      </View>
      {answer !== null && (
        <>
          <Feedback
            ok={ok}
            title={ok ? "Doğru bildin!" : "Olmadı"}
            text={q.isTrue ? (ok ? null : "Bu doğruydu.") : `Doğrusu: ${q.correctTurkish}`}
          />
          <Button
            title="Sonraki"
            onPress={() => {
              setIndex((i) => i + 1);
              setAnswer(null);
            }}
          />
        </>
      )}
    </View>
  );
}

export function MatchGame({ rounds, onAgain }: { rounds: MatchRound[]; onAgain?: () => void }) {
  const c = useColors();
  const shadow = useShadow();
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const total = useMemo(() => rounds.reduce((n, r) => n + r.left.length, 0), [rounds]);

  if (round >= rounds.length) return <Done correct={Math.max(0, total - mistakes)} total={total} onAgain={onAgain} />;
  const r = rounds[round];

  const pickRight = (id: number) => {
    if (left === null || matched.has(id)) return;
    if (id === left) {
      haptic.right();
      const next = new Set(matched).add(id);
      setMatched(next);
      setLeft(null);
      if (next.size === r.left.length) {
        setTimeout(() => {
          setRound((x) => x + 1);
          setMatched(new Set());
        }, 400);
      }
    } else {
      haptic.wrong();
      setWrong(id);
      setMistakes((m) => m + 1);
      setTimeout(() => setWrong(null), 500);
    }
  };

  const tile = (key: string, text: string, state: "idle" | "selected" | "done" | "wrong", onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      disabled={state === "done"}
      accessibilityRole="button"
      accessibilityState={{ selected: state === "selected", disabled: state === "done" }}
      style={({ pressed }) => [
        {
          minHeight: 60,
          justifyContent: "center",
          padding: space.sm,
          borderRadius: radius.lg,
          borderCurve: "continuous",
          borderWidth: 2,
          borderColor: state === "selected" ? c.primary : state === "wrong" ? c.destructive : "transparent",
          backgroundColor:
            state === "done" ? c.successSoft : state === "wrong" ? c.destructiveSoft : state === "selected" ? c.primarySoft : c.card,
          opacity: state === "done" ? 0.6 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        state === "idle" ? shadow : null,
      ]}
    >
      <T size={15} weight="600" style={{ textAlign: "center" }}>
        {text}
      </T>
    </Pressable>
  );

  return (
    <View style={{ gap: space.lg }}>
      <Header index={round} total={rounds.length} hint="Soldan birini, sonra karşılığını seç" />
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <View style={{ flex: 1, gap: space.sm }}>
          {r.left.map((w) =>
            tile(`l${w.id}`, w.text, matched.has(w.id) ? "done" : left === w.id ? "selected" : "idle", () => {
              haptic.select();
              setLeft(w.id);
            }),
          )}
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          {r.right.map((w) =>
            tile(`r${w.id}`, w.text, matched.has(w.id) ? "done" : wrong === w.id ? "wrong" : "idle", () => pickRight(w.id)),
          )}
        </View>
      </View>
    </View>
  );
}
