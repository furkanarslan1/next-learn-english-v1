// A deck: start it, then study the words you don't know yet. "Biliyorum" words
// drop out for good; the rest come back at growing intervals until all are known.

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Badge, Button, Card, ErrorBox, IconButton, Loading, ProgressBar, Screen, T } from "@/components/ui";
import {
  completeDeckSession,
  getPausedDecks,
  getUserDecks,
  leaveDeck,
  learnDeck,
  startDeck,
  type SessionResult,
} from "@/lib/api";
import { getDeck, type DeckWord } from "@/lib/content";
import { formatWhen } from "@/lib/format";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { isLateReview, msUntil, REVIEW_STEPS, stepAfter } from "@/lib/shared";
import { space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { Icon } from "@/components/icons";
import { SwipeCard } from "@/components/swipe-card";
import { WordCard } from "@/components/word-card";
import { haptic } from "@/lib/haptics";
import { alertError } from "@/lib/plan";


export default function DeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deckId = Number(id);
  const { profile, refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const [deck, userDecks] = await Promise.all([getDeck(deckId), getUserDecks()]);
    const row = userDecks.find((u) => u.deck_id === deckId) ?? null;
    // Only an inactive deck can have a paused copy to resume.
    const paused = row ? null : ((await getPausedDecks()).find((p) => p.deck_id === deckId) ?? null);
    return { deck, row, paused };
  }, id);

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (error && !data) return <Screen><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data?.deck) return <Screen><ErrorBox message="Deste bulunamadı." /></Screen>;

  const { deck, row, paused } = data;
  const learned = profile?.learned_deck_ids.includes(deckId);

  const title = <Stack.Screen options={{ title: deck.title }} />;

  if (!learned && row) {
    const leave = () =>
      Alert.alert(
        "Desteyi bırak",
        "Deste aktif listenden çıkar ve yer açılır. \"Biliyorum\" dediğin kelimeler kaybolmaz; tekrar başlatınca kaldığın yerden devam edersin.",
        [
          { text: "Vazgeç", style: "cancel" },
          {
            text: "Bırak",
            style: "destructive",
            onPress: async () => {
              try {
                await leaveDeck(deckId);
                router.back();
              } catch (e) {
                alertError("Bırakılamadı", e);
              }
            },
          },
        ],
      );
    return (
      <>
        <Stack.Screen
          options={{
            title: deck.title,
            headerRight: () => (
              <Pressable onPress={leave} accessibilityRole="button" hitSlop={8}>
                <T weight="600" tone="muted">
                  Bırak
                </T>
              </Pressable>
            ),
          }}
        />
        <Study
          key={row.next_review_at + row.known_word_ids.length}
          deckId={deckId}
          words={deck.words.filter((w) => !row.known_word_ids.includes(w.id))}
          totalWords={deck.words.length}
          knownBefore={row.known_word_ids.length}
          stage={row.stage}
          isDue={msUntil(row.next_review_at) <= 0}
          isLate={isLateReview(row.stage, row.next_review_at)}
          nextReview={row.next_review_at}
          onSaved={async () => {
            await refreshProfile();
            await reload(true);
          }}
        />
      </>
    );
  }

  return (
    <Screen>
      {title}
      {learned ? (
        <Card>
          <Badge tone="success">Öğrenildi</Badge>
          <T>Bu destedeki bütün kelimeleri biliyorsun. İstersen pratik yapabilirsin.</T>
          <PracticeButtons deckId={deckId} />
        </Card>
      ) : (
        <StartCard
          deckId={deckId}
          wordCount={deck.words.length}
          knownBefore={paused?.known_word_ids.length ?? null}
          onStarted={() => reload(true)}
        />
      )}
    </Screen>
  );
}

function StartCard({
  deckId,
  wordCount,
  knownBefore,
  onStarted,
}: {
  deckId: number;
  wordCount: number;
  /** Set when the deck was left earlier: its known words come back with it. */
  knownBefore: number | null;
  onStarted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <T size={20} weight="800">
        {wordCount} kelime
      </T>
      {knownBefore !== null && (
        <T>
          Bu desteyi bırakmıştın. {knownBefore}/{wordCount} kelimeyi biliyorsun; kaldığın yerden devam edersin.
        </T>
      )}
      <T tone="muted">
        Desteyi başlat, kartlara bak ve bildiklerini işaretle. Bilmediklerin {REVIEW_STEPS[0].label}, sonra{" "}
        {REVIEW_STEPS[1].label}, {REVIEW_STEPS[2].label}... aralıklarla yeniden karşına çıkar.
      </T>
      <Button
        title={knownBefore === null ? "Desteyi başlat" : "Kaldığın yerden devam et"}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await startDeck(deckId);
            onStarted();
          } catch (e) {
            alertError("Başlatılamadı", e);
          } finally {
            setBusy(false);
          }
        }}
      />
    </Card>
  );
}

function PracticeButtons({ deckId }: { deckId: number }) {
  const go = (mode: string) =>
    router.push({ pathname: "/quiz", params: { source: "deck", id: String(deckId), mode } });
  return (
    <View style={{ gap: space.sm }}>
      <Button variant="outline" title="Eşleştirme" onPress={() => go("match")} />
      <Button variant="outline" title="Boşluk doldurma" onPress={() => go("fill")} />
      <Button variant="outline" title="Doğru / Yanlış" onPress={() => go("tf")} />
    </View>
  );
}

function Study({
  deckId,
  words,
  totalWords,
  knownBefore,
  stage,
  isDue,
  isLate,
  nextReview,
  onSaved,
}: {
  deckId: number;
  words: DeckWord[];
  totalWords: number;
  knownBefore: number;
  stage: number;
  isDue: boolean;
  /** Overdue by more than the step itself: this session goes one step back. */
  isLate: boolean;
  nextReview: string;
  onSaved: () => Promise<void>;
}) {
  const c = useColors();
  const [index, setIndex] = useState(0);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SessionResult | null>(null);

  const finish = async () => {
    setBusy(true);
    try {
      setResult(await completeDeckSession(deckId, [...known]));
      // Reminders follow the new schedule right away.
      void loadProgress().catch(() => {});
    } catch (e) {
      Alert.alert("Kaydedilemedi", e instanceof Error ? e.message : "");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <Screen>
      <Card>
        {result.learned ? (
          <>
            <T size={22} weight="800">
              Deste tamamlandı! 🎉
            </T>
            <T tone="muted">Bütün kelimeleri biliyorsun. Bu deste artık tekrar listende yok.</T>
          </>
        ) : (
          <>
            <T size={22} weight="800">
              Oturum kaydedildi
            </T>
            <T tone="muted">
              {result.known_count}/{result.word_count} kelime biliniyor.{" "}
              {result.lapsed
                ? `Tekrara uzun ara verdiğin için deste bir adım geri alındı; kelimeler unutulmadan önce daha sık gelecek. Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
                : result.advanced
                  ? `Sonraki tekrar: ${formatWhen(result.next_review_at)}.`
                  : `Tekrar zamanı gelmediği için takvim değişmedi (${formatWhen(result.next_review_at)}).`}
            </T>
          </>
        )}
        <Button
          title="Tamam"
          onPress={async () => {
            await onSaved();
            router.back();
          }}
        />
      </Card>
      </Screen>
    );
  }

  if (words.length === 0) {
    return (
      <Screen>
        <Card>
          <T>Bu destede bilmediğin kelime kalmadı.</T>
          <Button title="Desteyi tamamla" loading={busy} onPress={finish} />
        </Card>
      </Screen>
    );
  }

  const summary = index >= words.length;
  const word = words[Math.min(index, words.length - 1)];
  const isKnown = known.has(word.id);
  const toggle = (id: number) =>
    setKnown((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const footer = summary ? undefined : (
    <>
      <IconButton
        label="Önceki kart"
        icon={<Icon name="chevronLeft" size={22} color={c.foreground} strokeWidth={2.2} />}
        disabled={index === 0}
        onPress={() => setIndex((i) => Math.max(0, i - 1))}
      />
      <Button
        style={{ flex: 1 }}
        variant={isKnown ? "marker" : "outline"}
        title="Biliyorum"
        icon={<Icon name="check" size={20} color={isKnown ? c.markerForeground : c.foreground} strokeWidth={2.4} />}
        accessibilityState={{ selected: isKnown }}
        accessibilityHint={isKnown ? "İşareti geri alır" : "Kelime bir daha sorulmaz"}
        onPress={() => {
          haptic.select();
          toggle(word.id);
        }}
      />
      <IconButton
        dark
        label="Sonraki kart"
        icon={<Icon name="chevronRight" size={22} color={c.inkForeground} strokeWidth={2.2} />}
        onPress={() => setIndex((i) => i + 1)}
      />
    </>
  );

  return (
    <Screen footer={footer} scrollKey={index}>
      <View style={{ gap: space.xs }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T size={13} tone="muted">
            {knownBefore + known.size}/{totalWords} biliniyor
          </T>
          <T size={13} tone="muted">
            Kart {Math.min(index + 1, words.length)}/{words.length}
          </T>
        </View>
        <ProgressBar value={index / words.length} />
      </View>

      {isLate && !summary && (
        <T size={14} tone="muted">
          Bu tekrarın zamanı çoktan geçti. Uzun ara verdiğin için deste bir adım geri alınacak ve kelimeler daha
          sık gelecek.
        </T>
      )}

      {!isDue && (
        <T size={14} tone="muted">
          Tekrar zamanı: {formatWhen(nextReview)}. Şimdi çalışırsan &quot;Biliyorum&quot; işaretlerin kaydedilir
          ama takvim ilerlemez.
        </T>
      )}

      {summary ? (
        <Card>
          <T size={20} weight="800">
            Kartlar bitti
          </T>
          <T tone="muted">
            {known.size} kelimeyi &quot;Biliyorum&quot; olarak işaretledin.
            {isDue && !isLate && known.size + knownBefore < totalWords
              ? ` Kalanlar ${stepAfter(stage).label} sonra tekrar gelecek.`
              : ""}
          </T>
          <Button title="Oturumu bitir" loading={busy} onPress={finish} />
          <Button variant="ghost" title="Kartları tekrar gez" onPress={() => setIndex(0)} />
          <T size={13} tone="muted">
            İsteğe bağlı pratik (takvimi etkilemez):
          </T>
          <PracticeButtons deckId={deckId} />
          <Button
            variant="danger"
            title="Hepsini biliyorum, desteyi bitir"
            onPress={() =>
              Alert.alert("Desteyi bitir", "Bu destedeki bütün kelimeler öğrenildi sayılacak.", [
                { text: "Vazgeç", style: "cancel" },
                {
                  text: "Bitir",
                  onPress: async () => {
                    try {
                      await learnDeck(deckId);
                      await onSaved();
                      router.back();
                    } catch (e) {
                      Alert.alert("Olmadı", e instanceof Error ? e.message : "");
                    }
                  },
                },
              ])
            }
          />
        </Card>
      ) : (
        <SwipeCard
          key={word.id}
          canGoBack={index > 0}
          onSwipe={(direction) => setIndex((i) => (direction === "next" ? i + 1 : Math.max(0, i - 1)))}
        >
          <WordCard word={word} known={isKnown} />
        </SwipeCard>
      )}
    </Screen>
  );
}
