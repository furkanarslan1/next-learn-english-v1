// Practice games: fill in the blank, true/false and matching. Results are not
// saved (practice never changes the review schedule), so they cost nothing.

import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Button, Card, Input, ProgressBar, T } from "@/components/ui";
import { normalizeAnswer, type FillQuestion, type MatchRound, type TrueFalseQuestion } from "@/lib/shared";
import { radius, space, useColors } from "@/lib/theme";

function Done({ correct, total, onAgain }: { correct: number; total: number; onAgain?: () => void }) {
  return (
    <Card>
      <T size={22} weight="800">
        {correct}/{total} doğru
      </T>
      <T tone="muted">
        {correct === total ? "Harika, hepsi doğru!" : "Yanlışlar bir sonraki tekrarda daha kolay gelecek."}
      </T>
      {onAgain && <Button title="Tekrar oyna" variant="outline" onPress={onAgain} />}
      <Button title="Bitir" onPress={() => router.back()} />
    </Card>
  );
}

function Header({ index, total }: { index: number; total: number }) {
  return (
    <View style={{ gap: space.xs }}>
      <T size={13} tone="muted">
        Soru {Math.min(index + 1, total)}/{total}
      </T>
      <ProgressBar value={index / total} />
    </View>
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
  const shown = [...q.answer].map((ch, i) => (q.mask[i] ? ch : "_")).join(" ");

  const check = () => {
    const ok = normalizeAnswer(value) === normalizeAnswer(q.answer);
    setChecked(ok);
    if (ok) setCorrect((n) => n + 1);
  };
  const next = () => {
    setIndex((i) => i + 1);
    setValue("");
    setChecked(null);
  };

  return (
    <View style={{ gap: space.lg }}>
      <Header index={index} total={questions.length} />
      <Card>
        <T size={22} weight="800">
          {q.turkish}
        </T>
        <T size={20} style={{ letterSpacing: 2, fontVariant: ["tabular-nums"] }}>
          {shown}
        </T>
        {!!q.hint && (
          <T tone="muted" style={{ fontStyle: "italic" }}>
            {q.hint}
          </T>
        )}
      </Card>
      <Input
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        editable={checked === null}
        placeholder="İngilizcesini yaz"
        accessibilityLabel="Cevap"
        onSubmitEditing={checked === null ? check : next}
        style={checked === null ? undefined : { borderColor: checked ? c.success : c.destructive, borderWidth: 2 }}
      />
      {checked !== null && (
        <T weight="700" tone={checked ? "success" : "destructive"} accessibilityRole="alert">
          {checked ? "Doğru!" : `Doğrusu: ${q.answer}`}
        </T>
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
    if (value === q.isTrue) setCorrect((n) => n + 1);
  };

  return (
    <View style={{ gap: space.lg }}>
      <Header index={index} total={questions.length} />
      <T tone="muted">{prompt}</T>
      <Card>
        <T size={22} weight="800">
          {q.english}
        </T>
        {q.shownTurkish ? (
          <T size={18} tone="primary" weight="600">
            {q.shownTurkish}
          </T>
        ) : null}
      </Card>
      {answer === null ? (
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <Button style={{ flex: 1 }} variant="outline" title="Yanlış" onPress={() => pick(false)} />
          <Button style={{ flex: 1 }} title="Doğru" onPress={() => pick(true)} />
        </View>
      ) : (
        <>
          <T weight="700" tone={ok ? "success" : "destructive"} accessibilityRole="alert">
            {ok ? "Doğru bildin!" : q.isTrue ? "Bu doğruydu." : `Yanlıştı. Doğrusu: ${q.correctTurkish}`}
          </T>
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
      setWrong(id);
      setMistakes((m) => m + 1);
      setTimeout(() => setWrong(null), 500);
    }
  };

  const tile = (text: string, state: "idle" | "selected" | "done" | "wrong", onPress: () => void) => (
    <Pressable
      key={text}
      onPress={onPress}
      disabled={state === "done"}
      accessibilityRole="button"
      accessibilityState={{ selected: state === "selected", disabled: state === "done" }}
      style={{
        minHeight: 56,
        justifyContent: "center",
        padding: space.sm,
        borderRadius: radius.md,
        borderWidth: 2,
        borderColor: state === "selected" ? c.primary : state === "wrong" ? c.destructive : "transparent",
        backgroundColor: state === "done" ? c.muted : c.card,
        opacity: state === "done" ? 0.4 : 1,
      }}
    >
      <T size={15} weight="600" style={{ textAlign: "center" }}>
        {text}
      </T>
    </Pressable>
  );

  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <T size={13} tone="muted">
          Tur {round + 1}/{rounds.length} · Soldan birini, sonra karşılığını seç.
        </T>
        <ProgressBar value={round / rounds.length} />
      </View>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <View style={{ flex: 1, gap: space.sm }}>
          {r.left.map((w) =>
            tile(w.text, matched.has(w.id) ? "done" : left === w.id ? "selected" : "idle", () => setLeft(w.id)),
          )}
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          {r.right.map((w) =>
            tile(w.text, matched.has(w.id) ? "done" : wrong === w.id ? "wrong" : "idle", () => pickRight(w.id)),
          )}
        </View>
      </View>
    </View>
  );
}
