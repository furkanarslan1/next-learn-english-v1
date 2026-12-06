import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { Badge, Card, Divider, ErrorBox, Loading, ProgressBar, Row, Screen, Segments, T, Title } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { refreshAll } from "@/lib/refresh";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { MAX_ACTIVE_DECKS } from "@/lib/shared";
import { space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { Icon, IconTile } from "@/components/icons";

export default function Words() {
  const c = useColors();
  const { profile, refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(loadProgress);
  const [tab, setTab] = useState<string | null>(null);

  if (loading && !data) return <Screen top><Loading /></Screen>;
  if (error && !data) return <Screen top><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data) return null;

  const learned = new Set(profile?.learned_deck_ids ?? []);
  const active = new Map(data.userDecks.map((u) => [u.deck_id, u]));
  const tabs = [...new Set(data.decks.filter((d) => d.level).map((d) => d.level!))].sort();
  const current = tab ?? tabs[0] ?? "";
  const decks = data.decks.filter((d) => d.level === current);
  const hard = data.hardWords.length;

  return (
    <Screen
      top
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {
            void refreshAll().then(() => Promise.all([refreshProfile(), reload(true)]));
          }}
        />
      }
    >
      <Title>Kelimeler</Title>
      <T tone="muted">
        Aynı anda en fazla {MAX_ACTIVE_DECKS} deste çalışabilirsin ({data.activeDecks}/{MAX_ACTIVE_DECKS} aktif).
        &quot;Biliyorum&quot; dediğin kelimeler bir daha sorulmaz.
      </T>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <Row
          title="Zorlandıklarım"
          subtitle={
            hard
              ? `${hard} kelime: çalıştığın destelerde henüz "Biliyorum" demediklerin`
              : "Bir desteyi çalıştıktan sonra bilmediğin kelimeler burada toplanır"
          }
          left={<IconTile name="flame" color={hard ? c.primary : c.mutedForeground} background={hard ? c.primarySoft : c.muted} size={40} />}
          right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />}
          onPress={() => router.push("/hard")}
        />
      </Card>

      <Segments options={tabs} value={current} onChange={setTab} />

      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        {decks.map((d, i) => {
          const u = active.get(d.id);
          const isLearned = learned.has(d.id);
          return (
            <View key={d.id}>
              {i > 0 && <Divider />}
              <Row
                left={
                  <IconTile
                    name={isLearned ? "check" : "cards"}
                    color={isLearned ? c.success : u ? c.primary : c.mutedForeground}
                    background={isLearned ? c.successSoft : u ? c.primarySoft : c.muted}
                    size={40}
                  />
                }
                title={d.title}
                subtitle={
                  isLearned
                    ? "Öğrenildi"
                    : u
                      ? `${u.known_word_ids.length}/${d.wordCount} biliniyor · ${formatWhen(u.next_review_at)}`
                      : `${d.wordCount} kelime`
                }
                right={isLearned ? <Badge tone="success">Öğrenildi</Badge> : u ? <Badge tone="primary">Aktif</Badge> : <Icon name="chevronRight" size={18} color={c.mutedForeground} />}
                onPress={() => router.push({ pathname: "/deck/[id]", params: { id: String(d.id) } })}
              />
              {u && d.wordCount > 0 && (
                <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
                  <ProgressBar value={u.known_word_ids.length / d.wordCount} />
                </View>
              )}
            </View>
          );
        })}
      </Card>

      <Card>
        <T weight="700">Genel pratik</T>
        <T size={14} tone="muted">Bildiğin kelimelerden rastgele 10 soru. Takvimi etkilemez.</T>
        <View>
          <Row title="Doğru / Yanlış" left={<IconTile name="check" color={c.primary} background={c.primarySoft} size={36} />} onPress={() => router.push({ pathname: "/quiz", params: { source: "practice", mode: "tf" } })} right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />} />
          <Row title="Boşluk doldurma" left={<IconTile name="doc" color={c.primary} background={c.primarySoft} size={36} />} onPress={() => router.push({ pathname: "/quiz", params: { source: "practice", mode: "fill" } })} right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />} />
          <Row title="Eşleştirme" left={<IconTile name="cards" color={c.primary} background={c.primarySoft} size={36} />} onPress={() => router.push({ pathname: "/quiz", params: { source: "practice", mode: "match" } })} right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />} />
        </View>
      </Card>
    </Screen>
  );
}
