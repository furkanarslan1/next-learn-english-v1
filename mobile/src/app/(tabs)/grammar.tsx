import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { Badge, Card, Divider, ErrorBox, Loading, Row, Screen, Segments, T, Title } from "@/components/ui";
import { refreshAll } from "@/lib/refresh";
import { formatWhen } from "@/lib/format";
import { askUpgrade } from "@/lib/plan";
import { loadProgress } from "@/lib/progress";
import { canStudyGrammarLevel } from "@/lib/shared";
import { useLoad } from "@/lib/use-load";
import { Icon, IconTile } from "@/components/icons";
import { useColors } from "@/lib/theme";

export default function Grammar() {
  const c = useColors();
  // The time is taken when data loads, so "due" badges match the loaded data.
  const { data, error, loading, reload } = useLoad(async () => ({ ...(await loadProgress()), now: Date.now() }));
  const [tab, setTab] = useState<string | null>(null);

  if (loading && !data) return <Screen top><Loading /></Screen>;
  if (error && !data) return <Screen top><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data) return null;

  const levels = [...new Set(data.topics.map((t) => t.level))].sort();
  const level = tab ?? levels[0] ?? "";
  const progress = new Map(data.userTopics.map((u) => [u.topic_id, u]));
  const topics = data.topics.filter((t) => t.level === level);

  return (
    <Screen
      top
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {
            void refreshAll().then(() => reload(true));
          }}
        />
      }
    >
      <Title>Gramer</Title>
      <T tone="muted">
        Her konu küçük bölümlerden oluşur. Bölümleri sırayla oku, sonra testi çöz. Geçtiğin konular unutmaman için
        aralıklarla tekrar gelir.
      </T>
      <Segments options={levels} value={level} onChange={setTab} />
      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        {topics.map((t, i) => {
          const u = progress.get(t.id);
          // Topics already started stay open on every plan.
          const locked = !u && !canStudyGrammarLevel(data.plan, t.level);
          const subtitle = locked
            ? "Pro ve Gold paketlerde açık"
            : u?.next_review_at
            ? `Tekrar: ${formatWhen(u.next_review_at)}`
            : u?.sections_done
              ? `${u.sections_done} bölüm okundu`
              : (t.summary ?? "");
          return (
            <View key={t.id}>
              {i > 0 && <Divider />}
              <Row
                left={
                  <IconTile
                    name="book"
                    color={u?.next_review_at ? c.success : u?.sections_done ? c.primary : c.mutedForeground}
                    background={u?.next_review_at ? c.successSoft : u?.sections_done ? c.primarySoft : c.muted}
                    size={40}
                  />
                }
                title={t.title}
                subtitle={subtitle}
                right={
                  u?.next_review_at ? (
                    <Badge tone={Date.parse(u.next_review_at) <= data.now ? "primary" : "success"}>
                      {Date.parse(u.next_review_at) <= data.now ? "Tekrar" : "Geçildi"}
                    </Badge>
                  ) : (
                    <Icon name={locked ? "lock" : "chevronRight"} size={18} color={c.mutedForeground} />
                  )
                }
                onPress={() =>
                  locked
                    ? askUpgrade(`${t.level} ve üstü gramer konuları Pro ve Gold paketlerde açık.`)
                    : router.push({ pathname: "/topic/[slug]", params: { slug: t.slug } })
                }
              />
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
