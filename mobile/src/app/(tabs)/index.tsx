import { router } from "expo-router";
import { Pressable, RefreshControl, View } from "react-native";
import { Badge, Button, Card, ErrorBox, Loading, ProgressBar, Screen, T, Title } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { loadProgress, type ReviewItem } from "@/lib/progress";
import { useSession } from "@/lib/session";
import {
  groupSchedule,
  MAX_ACTIVE_DECKS,
  recentDays,
  REVIEW_STEPS,
  stepAfter,
  streakStatus,
  todayInTurkey,
} from "@/lib/shared";
import { radius, space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function Today() {
  const { profile, refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const [progress] = await Promise.all([loadProgress(), refreshProfile()]);
    return progress;
  });

  const open = (item: ReviewItem) =>
    item.kind === "deck"
      ? router.push({ pathname: "/deck/[id]", params: { id: String(item.id) } })
      : router.push({ pathname: "/topic/[slug]", params: { slug: String(item.id) } });

  const groups = data ? groupSchedule(data.items) : null;

  return (
    <Screen top refreshControl={<RefreshControl refreshing={false} onRefresh={() => reload()} />}>
      <View style={{ gap: space.xs }}>
        <Title>Merhaba{profile?.username ? `, ${profile.username}` : ""}</Title>
      </View>

      {profile && <Streak count={profile.streak_count} lastDate={profile.streak_last_date} />}

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorBox message={error} onRetry={() => reload()} />
      ) : data && groups ? (
        data.items.length === 0 ? (
          <Card>
            <T size={22} weight="800">
              İlk desteni seç
            </T>
            <T tone="muted">
              Kelimeler 5&apos;erli destelerle gelir. Bir deste başlat; tekrar zamanı gelince burada seni
              bekliyor olacak ve telefonun sana hatırlatacak.
            </T>
            <Button title="Desteleri gör" onPress={() => router.push("/words")} />
          </Card>
        ) : (
          <>
            <Section
              title={groups.due.length ? `Şimdi tekrar et (${groups.due.length})` : "Şimdilik tekrar yok"}
              empty={`Sıradaki tekrar: ${formatWhen(
                [...groups.today, ...groups.week, ...groups.later][0]?.next_review_at ?? "",
              )}`}
              items={groups.due}
              onOpen={open}
              highlight
            />
            <Section title="Bugün" items={groups.today} onOpen={open} />
            <Section title="Bu hafta" items={groups.week} onOpen={open} />
            <Section title="Daha sonra" items={groups.later} onOpen={open} />

            <Ladder />

            <View style={{ flexDirection: "row", gap: space.sm }}>
              <Button
                style={{ flex: 1 }}
                variant="outline"
                title={`Desteler (${data.activeDecks}/${MAX_ACTIVE_DECKS})`}
                onPress={() => router.push("/words")}
              />
              <Button
                style={{ flex: 1 }}
                variant="outline"
                title="Genel pratik"
                onPress={() => router.push({ pathname: "/quiz", params: { source: "practice", mode: "tf" } })}
              />
            </View>
          </>
        )
      ) : null}
    </Screen>
  );
}

function Streak({ count, lastDate }: { count: number; lastDate: string | null }) {
  const c = useColors();
  const today = todayInTurkey();
  const status = streakStatus(count, lastDate, today);
  const days = recentDays(count, lastDate, today);
  return (
    <Card style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
      <View style={{ flex: 1 }}>
        <T size={24} weight="800">
          {status.count} <T weight="600">gün</T>
        </T>
        <T size={13} tone="muted">
          {status.doneToday
            ? "Bugünkü çalışman tamam."
            : status.count > 0
              ? "Seriyi sürdürmek için bugün bir oturum bitir."
              : "Bir oturum bitir, serin başlasın."}
        </T>
      </View>
      <View style={{ flexDirection: "row", gap: 5 }} accessibilityLabel="Son 7 gün">
        {days.map((d) => (
          <View key={d.date} style={{ alignItems: "center", gap: 3 }}>
            <View
              accessibilityLabel={`${d.label}: ${d.active ? "çalışıldı" : "çalışılmadı"}`}
              style={{
                width: 18,
                height: 18,
                borderRadius: 5,
                backgroundColor: d.active ? c.marker : c.muted,
                borderWidth: d.isToday && !d.active ? 2 : 0,
                borderColor: c.marker,
              }}
            />
            <T size={10} tone={d.isToday ? "default" : "muted"} weight={d.isToday ? "700" : "400"}>
              {d.label}
            </T>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Section({
  title,
  items,
  onOpen,
  highlight,
  empty,
}: {
  title: string;
  items: ReviewItem[];
  onOpen: (item: ReviewItem) => void;
  highlight?: boolean;
  empty?: string;
}) {
  const c = useColors();
  if (items.length === 0 && !empty) return null;
  return (
    <View style={{ gap: space.sm }}>
      <T size={13} weight="700" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
        {title}
      </T>
      {items.length === 0 ? (
        <T tone="muted">{empty}</T>
      ) : (
        items.map((item) => (
          <Pressable
            key={`${item.kind}-${item.id}`}
            onPress={() => onOpen(item)}
            accessibilityRole="button"
            style={({ pressed }) => ({
              backgroundColor: highlight ? c.card : "transparent",
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: highlight ? c.marker : c.border,
              padding: space.md,
              gap: space.sm,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <T weight="700">{item.title}</T>
                <T size={13} tone="muted">
                  {item.label} · Tekrar {Math.min(item.stage + 1, REVIEW_STEPS.length)}/{REVIEW_STEPS.length}
                </T>
              </View>
              {highlight ? <Badge tone="marker">Tekrar zamanı</Badge> : <T size={14} weight="600">{formatWhen(item.next_review_at)}</T>}
            </View>
            {item.total ? (
              <View style={{ gap: 4 }}>
                <ProgressBar value={(item.known ?? 0) / item.total} />
                <T size={12} tone="muted">
                  {item.known}/{item.total} kelime biliniyor · sonraki aralık {stepAfter(item.stage).label}
                </T>
              </View>
            ) : null}
          </Pressable>
        ))
      )}
    </View>
  );
}

/** Explains the review ladder once, compactly. */
function Ladder() {
  const c = useColors();
  return (
    <Card>
      <T weight="700">Tekrar merdiveni</T>
      <T size={14} tone="muted">
        Her tekrardan sonra bir sonraki tekrar daha geç gelir. &quot;Biliyorum&quot; dediğin kelimeler desteden
        düşer; hepsini bilince deste tamamlanır.
      </T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {REVIEW_STEPS.map((s, i) => (
          <View key={s.label} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ backgroundColor: c.muted, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <T size={12} weight="700">
                {s.label}
              </T>
            </View>
            {i < REVIEW_STEPS.length - 1 && <T tone="muted">→</T>}
          </View>
        ))}
      </View>
    </Card>
  );
}
