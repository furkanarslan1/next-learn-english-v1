import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, RefreshControl, View } from "react-native";
import { Badge, Button, Card, ErrorBox, Loading, ProgressBar, Screen, T } from "@/components/ui";
import { getDuels, startDuel, submitDuel, type DuelQuestion, type DuelRow } from "@/lib/api";
import { invalidate } from "@/lib/memo";
import { useSession } from "@/lib/session";
import { DUEL_OPEN_DAYS, duelOutcome, formatSeconds, OUTCOME_LABEL } from "@/lib/shared";
import { radius, space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function DuelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => (await getDuels(id))[0] ?? null, id);
  const [questions, setQuestions] = useState<DuelQuestion[] | null>(null);
  const [starting, setStarting] = useState(false);

  // A live random match usually ends within a minute: check for the other
  // player's result every 5 s for up to 3 minutes, then pull-to-refresh as usual.
  const waitingLive = !!data && data.kind === "random" && data.my_finished && !data.their_finished && data.status === "active";
  useEffect(() => {
    if (!waitingLive) return;
    const until = Date.now() + 3 * 60_000;
    const t = setInterval(() => {
      if (Date.now() > until) return clearInterval(t);
      invalidate(`user:duels:${id}`);
      void reload(true);
    }, 5_000);
    return () => clearInterval(t);
  }, [waitingLive, id, reload]);

  if (loading && data === undefined) return <Screen><Loading /></Screen>;
  if (error && data === undefined) return <Screen><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data) return <Screen><ErrorBox message="Düello bulunamadı." /></Screen>;

  if (questions) {
    return (
      <Screen>
        <Play
          duelId={id}
          questions={questions}
          onDone={async () => {
            setQuestions(null);
            await reload(true);
            void refreshProfile();
          }}
        />
      </Screen>
    );
  }

  const outcome = duelOutcome(data);
  const start = async () => {
    setStarting(true);
    try {
      setQuestions(await startDuel(id));
    } catch (e) {
      Alert.alert("Başlatılamadı", e instanceof Error ? e.message : "");
      void reload(true);
    } finally {
      setStarting(false);
    }
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={() => reload()} />}>
      <Card>
        <T size={13} tone="muted">
          Rakip
        </T>
        <T size={24} weight="800">
          {data.opponent_nickname}
        </T>
        {data.kind === "replay" && (
          <T size={14} tone="muted">
            Kayıtlı oyun: bu oyuncu aynı soruları daha önce çözdü, şu an çevrimiçi değil. Sonuç antrenman olarak
            sayılır, düello rekoruna yazılmaz.
          </T>
        )}
        {data.kind === "random" && (
          <T size={14} tone="muted">
            Rastgele eşleştiğin oyuncu
          </T>
        )}
        <Badge tone={outcome === "won" ? "success" : outcome === "my_turn" ? "marker" : "muted"}>
          {OUTCOME_LABEL[outcome]}
        </Badge>
      </Card>

      {outcome === "my_turn" ? (
        <Card>
          <T>
            {data.question_count} soru seni bekliyor. Başladığında süre işler; her soruda İngilizce kelimenin Türkçe
            karşılığını seç.
          </T>
          {data.kind !== "replay" && (
            <T size={13} tone="muted">
              Düello {DUEL_OPEN_DAYS} gün içinde bitmezse kapanır.
            </T>
          )}
          <Button title="Başla" loading={starting} onPress={start} />
        </Card>
      ) : outcome === "cancelled" || outcome === "expired" ? (
        <Card>
          <T tone="muted">
            {outcome === "cancelled"
              ? "Rakip hesabını sildiği için bu düello iptal oldu."
              : `Bu düello ${DUEL_OPEN_DAYS} gün içinde tamamlanmadığı için kapandı.`}
          </T>
        </Card>
      ) : (
        <Score row={data} />
      )}

      {outcome === "waiting" && (
        <Button variant="outline" title="Sonucu yenile" onPress={() => reload()} />
      )}
    </Screen>
  );
}

function Score({ row }: { row: DuelRow }) {
  const both = row.my_finished && row.their_finished;
  return (
    <Card>
      <View style={{ flexDirection: "row" }}>
        <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
          <T size={13} tone="muted">
            Sen
          </T>
          <T size={32} weight="800">
            {row.my_score ?? "-"}
          </T>
          <T size={13} tone="muted">
            {formatSeconds(row.my_time_ms)}
          </T>
        </View>
        <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
          <T size={13} tone="muted">
            Rakip
          </T>
          <T size={32} weight="800">
            {both ? (row.their_score ?? "-") : "?"}
          </T>
          <T size={13} tone="muted">
            {both ? formatSeconds(row.their_time_ms) : row.their_finished ? "Bitirdi" : "Oynamadı"}
          </T>
        </View>
      </View>
      {!both && (
        <T size={14} tone="muted" style={{ textAlign: "center" }}>
          {row.kind === "random"
            ? "Rakibin de çözüyor; bitirince sonuç kendiliğinden burada görünür."
            : "Rakibin oynayınca sonuç burada görünür. Aşağı çekerek yenileyebilirsin."}
        </T>
      )}
    </Card>
  );
}

function Play({ duelId, questions, onDone }: { duelId: string; questions: DuelQuestion[]; onDone: () => void }) {
  const c = useColors();
  const [answers, setAnswers] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const sent = useRef(false);

  const finished = answers.length >= questions.length;

  const send = async (all: number[]) => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    setSendError(null);
    try {
      await submitDuel(duelId, all);
      onDone();
    } catch (e) {
      sent.current = false;
      setSendError(e instanceof Error ? e.message : "Gönderilemedi.");
    } finally {
      setBusy(false);
    }
  };

  if (finished) {
    return (
      <Card>
        {sendError ? (
          <>
            <T tone="destructive">{sendError}</T>
            <Button title="Tekrar gönder" loading={busy} onPress={() => send(answers)} />
          </>
        ) : (
          <Loading />
        )}
      </Card>
    );
  }

  const q = questions[answers.length];
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <T size={13} tone="muted">
          Soru {answers.length + 1}/{questions.length}
        </T>
        <ProgressBar value={answers.length / questions.length} />
      </View>
      <Card>
        <T size={30} weight="800" style={{ textAlign: "center" }}>
          {q.english}
        </T>
      </Card>
      <View style={{ gap: space.sm }}>
        {q.options.map((o, i) => (
          <Pressable
            key={o + i}
            accessibilityRole="button"
            onPress={() => {
              const next = [...answers, i];
              setAnswers(next);
              // The last answer sends the duel right away.
              if (next.length === questions.length) void send(next);
            }}
            style={({ pressed }) => ({
              borderWidth: 2,
              borderColor: pressed ? c.primary : "transparent",
              borderRadius: radius.lg,
              borderCurve: "continuous",
              padding: space.lg,
              backgroundColor: c.card,
            })}
          >
            <T weight="600" style={{ textAlign: "center" }}>
              {o}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
