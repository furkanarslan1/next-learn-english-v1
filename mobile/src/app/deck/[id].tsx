// A deck: start it, then study the words you don't know yet. "Biliyorum" words
// drop out for good; the rest come back at growing intervals until all are known.

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { Badge, Button, Card, ErrorBox, Loading, ProgressBar, Screen, T } from "@/components/ui";
import { completeDeckSession, getUserDecks, learnDeck, startDeck, type SessionResult } from "@/lib/api";
import { getDeck, type DeckWord } from "@/lib/content";
import { formatWhen } from "@/lib/format";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { msUntil, REVIEW_STEPS, stepAfter } from "@/lib/shared";
import { space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { Icon } from "@/components/icons";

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

export default function DeckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deckId = Number(id);
  const { profile, refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const [deck, userDecks] = await Promise.all([getDeck(deckId), getUserDecks()]);
    return { deck, row: userDecks.find((u) => u.deck_id === deckId) ?? null };
  }, id);

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (error && !data) return <Screen><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data?.deck) return <Screen><ErrorBox message="Deste bulunamadı." /></Screen>;

  const { deck, row } = data;
  const learned = profile?.learned_deck_ids.includes(deckId);

  return (
    <Screen>
      <Stack.Screen options={{ title: deck.title }} />
      {learned ? (
        <Card>
          <Badge tone="success">Öğrenildi</Badge>
          <T>Bu destedeki bütün kelimeleri biliyorsun. İstersen pratik yapabilirsin.</T>
          <PracticeButtons deckId={deckId} />
        </Card>
      ) : !row ? (
        <StartCard deckId={deckId} wordCount={deck.words.length} onStarted={() => reload(true)} />
      ) : (
        <Study
          key={row.next_review_at + row.known_word_ids.length}
          deckId={deckId}
          words={deck.words.filter((w) => !row.known_word_ids.includes(w.id))}
          totalWords={deck.words.length}
          knownBefore={row.known_word_ids.length}
          stage={row.stage}
          isDue={msUntil(row.next_review_at) <= 0}
          nextReview={row.next_review_at}
          onSaved={async () => {
            await refreshProfile();
            await reload(true);
          }}
        />
      )}
    </Screen>
  );
}

function StartCard({ deckId, wordCount, onStarted }: { deckId: number; wordCount: number; onStarted: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <T size={20} weight="800">
        {wordCount} kelime
      </T>
      <T tone="muted">
        Desteyi başlat, kartlara bak ve bildiklerini işaretle. Bilmediklerin {REVIEW_STEPS[0].label}, sonra{" "}
        {REVIEW_STEPS[1].label}, {REVIEW_STEPS[2].label}... aralıklarla yeniden karşına çıkar.
      </T>
      <Button
        title="Desteyi başlat"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await startDeck(deckId);
            onStarted();
          } catch (e) {
            Alert.alert("Başlatılamadı", e instanceof Error ? e.message : "");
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
  nextReview,
  onSaved,
}: {
  deckId: number;
  words: DeckWord[];
  totalWords: number;
  knownBefore: number;
  stage: number;
  isDue: boolean;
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
              {result.advanced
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
    );
  }

  if (words.length === 0) {
    return (
      <Card>
        <T>Bu destede bilmediğin kelime kalmadı.</T>
        <Button title="Desteyi tamamla" loading={busy} onPress={finish} />
      </Card>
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

  return (
    <View style={{ gap: space.lg }}>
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
            {isDue && known.size + knownBefore < totalWords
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
        <>
          <Card style={{ minHeight: 320, padding: space.xl, gap: space.lg }}>
            <View>
              <T
                size={40}
                weight="800"
                style={[
                  { letterSpacing: -1, lineHeight: 48, alignSelf: "flex-start", paddingHorizontal: isKnown ? 6 : 0, borderRadius: 6, overflow: "hidden" },
                  isKnown && { backgroundColor: c.marker, color: c.markerForeground },
                ]}
              >
                {word.english}
              </T>
              {!!word.part_of_speech && (
                <T size={14} tone="muted" style={{ fontStyle: "italic" }}>
                  {PART_OF_SPEECH_TR[word.part_of_speech] ?? word.part_of_speech}
                </T>
              )}
            </View>
            <T size={20} weight="700" tone="primary">
              {word.turkish}
            </T>
            {word.synonyms.length > 0 && (
              <T size={14}>
                <T size={14} tone="muted">
                  Eş anlamlılar:{" "}
                </T>
                <T size={14} weight="600">
                  {word.synonyms.join(", ")}
                </T>
              </T>
            )}
            {!!word.example_en && (
              <View>
                <T style={{ fontStyle: "italic" }}>{word.example_en}</T>
                {!!word.example_tr && <T tone="muted">{word.example_tr}</T>}
              </View>
            )}
            {!!word.usage_note && (
              <View>
                <T size={14} weight="600">
                  Ne için kullanılır?
                </T>
                <T size={14} tone="muted">
                  {word.usage_note}
                </T>
              </View>
            )}
          </Card>
          <Button
            variant={isKnown ? "marker" : "outline"}
            title={isKnown ? "Biliyorum (geri al)" : "Biliyorum"}
            icon={<Icon name="check" size={20} color={isKnown ? c.markerForeground : c.foreground} strokeWidth={2.4} />}
            accessibilityState={{ selected: isKnown }}
            onPress={() => toggle(word.id)}
          />
        </>
      )}

      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Button
          style={{ flex: 1 }}
          variant="outline"
          title="Önceki"
          icon={<Icon name="chevronLeft" size={18} color={c.foreground} />}
          disabled={index === 0}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
        />
        <Button
          style={{ flex: 1 }}
          title="Sonraki"
          icon={<Icon name="chevronRight" size={18} color={c.inkForeground} />}
          disabled={summary}
          onPress={() => setIndex((i) => i + 1)}
        />
      </View>
    </View>
  );
}
