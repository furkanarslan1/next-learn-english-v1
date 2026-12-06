import { router } from "expo-router";
import { Pressable, RefreshControl, View } from "react-native";
import { Badge, Button, Card, ErrorBox, Heading, Loading, ProgressBar, Screen, T, Title } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { loadProgress, type ReviewItem } from "@/lib/progress";
import { refreshAll } from "@/lib/refresh";
import { useSession } from "@/lib/session";
import {
  DECK_LIMIT,
  groupSchedule,
  recentDays,
  REVIEW_STEPS,
  stepAfter,
  streakStatus,
  todayInTurkey,
} from "@/lib/shared";
import { radius, space, useColors, useShadow } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { Icon, IconTile } from "@/components/icons";

function todayLabel() {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

export default function Today() {
  const c = useColors();
  const { profile, refreshProfile } = useSession();
  const { data, error, loading, reload } = useLoad(async () => {
    const [progress] = await Promise.all([loadProgress(), refreshProfile()]);
    return { ...progress, now: Date.now(), dateLabel: todayLabel() };
  });

  const open = (item: ReviewItem) =>
    item.kind === "deck"
      ? router.push({ pathname: "/deck/[id]", params: { id: String(item.id) } })
      : router.push({ pathname: "/topic/[slug]", params: { slug: String(item.id) } });

  const groups = data ? groupSchedule(data.items, data.now) : null;
  const next = groups ? [...groups.today, ...groups.week, ...groups.later][0] : undefined;

  return (
    <Screen top refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshAll().then(() => reload(true))} />}>
      <View>
        {data && (
          <T size={13} weight="600" tone="muted" style={{ textTransform: "capitalize" }}>
            {data.dateLabel}
          </T>
        )}
        <Title>Merhaba{profile?.username ? `, ${profile.username}` : ""}</Title>
      </View>

      {profile && <Streak count={profile.streak_count} lastDate={profile.streak_last_date} />}

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorBox message={error} onRetry={() => reload()} />
      ) : data && groups ? (
        data.items.length === 0 ? (
          <Card style={{ gap: space.md, paddingVertical: space.xl }}>
            <T size={24} weight="800" style={{ letterSpacing: -0.5 }}>
              İlk desteni seç
            </T>
            <T tone="muted">
              Kelimeler küçük destelerle gelir. Bir deste başlat; tekrar zamanı gelince burada seni bekler ve telefonun
              sana hatırlatır.
            </T>
            <Button title="Desteleri gör" onPress={() => router.push("/words")} />
          </Card>
        ) : (
          <>
            <Heading right={groups.due.length ? <Badge tone="primary">{groups.due.length}</Badge> : undefined}>
              Şimdi tekrar et
            </Heading>
            {groups.due.length === 0 ? (
              <Card style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
                <IconTile name="cup" color={c.mutedForeground} background={c.muted} />
                <View style={{ flex: 1 }}>
                  <T weight="700">Şimdilik her şey tamam</T>
                  <T size={14} tone="muted">
                    {next ? `Sıradaki tekrar: ${formatWhen(next.next_review_at, data.now)}` : "Yeni bir deste başlatabilirsin."}
                  </T>
                </View>
              </Card>
            ) : (
              groups.due.map((item) => <ItemCard key={`${item.kind}-${item.id}`} item={item} due now={data.now} onOpen={open} />)
            )}

            <Group title="Bugün" items={groups.today} now={data.now} onOpen={open} />
            <Group title="Bu hafta" items={groups.week} now={data.now} onOpen={open} />
            <Group title="Daha sonra" items={groups.later} now={data.now} onOpen={open} />

            <Ladder />

            <View style={{ flexDirection: "row", gap: space.sm }}>
              <Button
                style={{ flex: 1 }}
                variant="outline"
                title={`Desteler ${data.activeDecks}/${DECK_LIMIT[data.plan] ?? "∞"}`}
                onPress={() => router.push("/words")}
              />
              <Button
                style={{ flex: 1 }}
                variant="outline"
                title="Pratik yap"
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
    <Card style={{ gap: space.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <IconTile
          name="flame"
          size={48}
          color={status.count > 0 ? c.primary : c.mutedForeground}
          background={status.count > 0 ? c.primarySoft : c.muted}
        />
        <View style={{ flex: 1 }}>
          <T size={22} weight="800" style={{ letterSpacing: -0.5 }}>
            {status.count} günlük seri
          </T>
          <T size={14} tone="muted">
            {status.doneToday
              ? "Bugünkü çalışman tamam."
              : status.count > 0
                ? "Seriyi sürdürmek için bugün bir oturum bitir."
                : "Bir oturum bitir, serin başlasın."}
          </T>
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }} accessibilityLabel="Son 7 gün">
        {days.map((d) => (
          <View key={d.date} style={{ alignItems: "center", gap: 6 }}>
            <View
              accessibilityLabel={`${d.label}: ${d.active ? "çalışıldı" : "çalışılmadı"}`}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: d.active ? c.primary : c.muted,
                borderWidth: d.isToday && !d.active ? 2 : 0,
                borderColor: c.primary,
              }}
            >
              {d.active && <Icon name="check" size={16} color={c.primaryForeground} strokeWidth={2.6} />}
            </View>
            <T size={11} tone={d.isToday ? "default" : "muted"} weight={d.isToday ? "700" : "500"}>
              {d.label}
            </T>
          </View>
        ))}
      </View>
    </Card>
  );
}

function ItemCard({
  item,
  due,
  now,
  onOpen,
}: {
  item: ReviewItem;
  due?: boolean;
  now: number;
  onOpen: (item: ReviewItem) => void;
}) {
  const c = useColors();
  const shadow = useShadow();
  return (
    <Pressable
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          backgroundColor: c.card,
          borderRadius: radius.xl,
          borderCurve: "continuous",
          padding: space.lg,
          gap: space.md,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        shadow,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <IconTile
          name={item.kind === "deck" ? "cards" : "book"}
          color={item.kind === "deck" ? c.primary : c.success}
          background={item.kind === "deck" ? c.primarySoft : c.successSoft}
        />
        <View style={{ flex: 1 }}>
          <T weight="700" numberOfLines={1}>
            {item.title}
          </T>
          <T size={13} tone="muted">
            {item.label} · {Math.min(item.stage + 1, REVIEW_STEPS.length)}. tekrar
          </T>
        </View>
        {due ? (
          <Badge tone="primary">Şimdi</Badge>
        ) : (
          <T size={13} weight="600" tone="muted">
            {formatWhen(item.next_review_at, now)}
          </T>
        )}
      </View>
      {item.total ? (
        <View style={{ gap: 6 }}>
          <ProgressBar value={(item.known ?? 0) / item.total} />
          <T size={12} tone="muted">
            {item.known}/{item.total} kelime biliniyor · sonraki aralık {stepAfter(item.stage).label}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

function Group({
  title,
  items,
  now,
  onOpen,
}: {
  title: string;
  items: ReviewItem[];
  now: number;
  onOpen: (item: ReviewItem) => void;
}) {
  if (items.length === 0) return null;
  return (
    <>
      <Heading>{title}</Heading>
      {items.map((item) => (
        <ItemCard key={`${item.kind}-${item.id}`} item={item} now={now} onOpen={onOpen} />
      ))}
    </>
  );
}

/** Explains the review intervals once, compactly. */
function Ladder() {
  const c = useColors();
  return (
    <Card style={{ backgroundColor: c.muted, shadowOpacity: 0, elevation: 0 }}>
      <T weight="700">Nasıl çalışır?</T>
      <T size={14} tone="muted">
        Her tekrardan sonra bir sonraki daha geç gelir. &quot;Biliyorum&quot; dediğin kelimeler desteden düşer; hepsini
        bilince deste tamamlanır.
      </T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {REVIEW_STEPS.map((s) => (
          <View key={s.label} style={{ backgroundColor: c.card, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
            <T size={12} weight="600">
              {s.label}
            </T>
          </View>
        ))}
      </View>
    </Card>
  );
}
