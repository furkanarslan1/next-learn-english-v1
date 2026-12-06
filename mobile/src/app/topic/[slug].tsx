// A grammar topic, one section at a time. A section unlocks after the previous
// one is read; the test unlocks after the last one. Progress is saved per section.

import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Badge, Button, Card, ErrorBox, Loading, ProgressBar, Screen, T } from "@/components/ui";
import { completeGrammarSection, getUserTopics } from "@/lib/api";
import { getGrammarTopic } from "@/lib/content";
import { formatWhen } from "@/lib/format";
import { buildSections, type GrammarSection } from "@/lib/shared";
import { radius, space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { Icon, IconTile } from "@/components/icons";
import { Example, Section } from "@/components/word-card";

export default function TopicScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const topic = await getGrammarTopic(slug);
    const rows = topic ? await getUserTopics() : [];
    return { topic, row: rows.find((r) => r.topic_id === topic?.id) ?? null, now: Date.now() };
  }, slug);
  const c0 = useColors();
  const [open, setOpen] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (error && !data) return <Screen><ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data?.topic) return <Screen><ErrorBox message="Konu bulunamadı." /></Screen>;

  const { topic, row } = data;
  const sections = buildSections(topic.content);
  // A topic with a test result was fully read (also covers topics passed before sections existed).
  const done = row?.next_review_at ? sections.length : Math.min(row?.sections_done ?? 0, sections.length);
  const current = open ?? Math.min(done, sections.length - 1);
  const allRead = done >= sections.length;
  const due = row?.next_review_at ? Date.parse(row.next_review_at) <= data.now : false;

  const markRead = async (index: number) => {
    setSaving(true);
    try {
      if (index + 1 > done) await completeGrammarSection(topic.id, index + 1);
      await reload(true);
      setOpen(index + 1 < sections.length ? index + 1 : null);
    } catch (e) {
      Alert.alert("Kaydedilemedi", e instanceof Error ? e.message : "");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: topic.title }} />
      <Card style={{ gap: space.lg }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <IconTile name="book" color={c0.success} background={c0.successSoft} size={52} />
          <View style={{ flex: 1, gap: 4 }}>
            <T size={22} weight="800" style={{ letterSpacing: -0.5 }}>
              {topic.title}
            </T>
            <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}>
              <Badge tone="primary">{topic.level}</Badge>
              <T size={13} tone="muted">
                {done}/{sections.length} bölüm okundu
              </T>
            </View>
          </View>
        </View>
        <ProgressBar value={sections.length ? done / sections.length : 0} />
      </Card>

      {!!row?.next_review_at && (
        <Card style={[{ flexDirection: "row", gap: space.md, alignItems: "center" }, due ? { backgroundColor: c0.primarySoft } : null]}>
          <Icon name="clock" size={26} color={due ? c0.primary : c0.mutedForeground} />
          <View style={{ flex: 1 }}>
            <T weight="700">{due ? "Tekrar zamanı geldi" : `Sonraki tekrar: ${formatWhen(row.next_review_at)}`}</T>
            <T size={14} tone="muted">
              {due
                ? "Konuyu hızlıca gözden geçir ve testi tekrar çöz."
                : "İstersen şimdi de pratik yapabilirsin; takvim tekrar zamanında ilerler."}
            </T>
          </View>
        </Card>
      )}

      {sections.map((s, i) => {
        const locked = i > done;
        const isOpen = i === current;
        return (
          <SectionCard
            key={i}
            index={i}
            section={s}
            locked={locked}
            read={i < done}
            open={isOpen}
            onToggle={() => setOpen(isOpen ? -1 : i)}
            onRead={() => markRead(i)}
            saving={saving}
            last={i === sections.length - 1}
          />
        );
      })}

      <Card>
        <T size={18} weight="800">
          Test ve pratik
        </T>
        {!allRead && (
          <T size={14} tone="muted">
            Test, bütün bölümleri okuyunca açılır.
          </T>
        )}
        <Button
          title={row?.next_review_at ? "Testi tekrar çöz" : "Teste başla"}
          icon={<Icon name={allRead ? "sparkle" : "lock"} size={18} color={c0.inkForeground} />}
          disabled={!allRead || topic.content.exercises.length === 0}
          onPress={() => router.push({ pathname: "/topic-test/[slug]", params: { slug } })}
        />
        <Button
          variant="outline"
          title="Doğru / Yanlış pratiği"
          disabled={topic.content.exercises.length === 0}
          onPress={() => router.push({ pathname: "/quiz", params: { source: "grammar", slug, mode: "tf" } })}
        />
        <Button
          variant="outline"
          title="Cümle eşleştirme"
          onPress={() => router.push({ pathname: "/quiz", params: { source: "grammar", slug, mode: "match" } })}
        />
      </Card>
    </Screen>
  );
}

function SectionCard({
  index,
  section,
  locked,
  read,
  open,
  onToggle,
  onRead,
  saving,
  last,
}: {
  index: number;
  section: GrammarSection;
  locked: boolean;
  read: boolean;
  open: boolean;
  onToggle: () => void;
  onRead: () => void;
  saving: boolean;
  last: boolean;
}) {
  const c = useColors();
  return (
    <Card style={locked ? { opacity: 0.5 } : undefined}>
      <Pressable
        onPress={locked ? undefined : onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: locked }}
        style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}
      >
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: read ? c.success : c.muted,
          }}
        >
          {read ? (
            <Icon name="check" size={16} color={c.card} strokeWidth={2.6} />
          ) : locked ? (
            <Icon name="lock" size={15} color={c.mutedForeground} strokeWidth={2} />
          ) : (
            <T size={13} weight="800">
              {index + 1}
            </T>
          )}
        </View>
        <T weight="700" style={{ flex: 1 }}>
          {section.title}
        </T>
        {!locked && (
          <View style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}>
            <Icon name="chevronRight" size={18} color={c.mutedForeground} />
          </View>
        )}
      </Pressable>

      {open && !locked && (
        <View style={{ gap: space.md }}>
          {section.text ? <T style={{ lineHeight: 23 }}>{section.text}</T> : null}
          {section.rules?.map((r) => (
            <View key={r.title} style={{ flexDirection: "row", gap: space.md }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary, marginTop: 9 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <T weight="700">{r.title}</T>
                <T tone="muted" style={{ lineHeight: 22 }}>
                  {r.text}
                </T>
              </View>
            </View>
          ))}
          {section.formula ? (
            <View
              style={{ backgroundColor: c.primarySoft, borderRadius: radius.lg, borderCurve: "continuous", padding: space.lg, gap: 4 }}
            >
              <T size={12} weight="700" tone="primary" style={{ textTransform: "uppercase", letterSpacing: 0.8 }}>
                Formül
              </T>
              <T size={17} weight="700">
                {section.formula}
              </T>
            </View>
          ) : null}
          {section.examples?.length ? (
            <Section title="Örnekler (dinlemek için dokun)">
              {section.examples.map((e) => (
                <Example key={e.en} en={e.en} tr={e.tr} />
              ))}
            </Section>
          ) : null}
          {section.signals?.length ? (
            <View style={{ gap: space.xs }}>
              <T size={14} weight="700">
                İpucu kelimeler
              </T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {section.signals.map((s) => (
                  <Badge key={s} tone="marker">
                    {s}
                  </Badge>
                ))}
              </View>
            </View>
          ) : null}
          {section.notes?.map((n) => (
            <View key={n} style={{ flexDirection: "row", gap: space.sm, alignItems: "flex-start" }}>
              <Icon name="alert" size={18} color={c.primary} />
              <T size={14} style={{ flex: 1 }}>
                {n}
              </T>
            </View>
          ))}
          <Button
            title={read ? (last ? "Okundu" : "Sonraki bölüm") : last ? "Okudum, bitir" : "Okudum, devam"}
            variant={read ? "outline" : "primary"}
            loading={saving}
            onPress={onRead}
          />
        </View>
      )}
    </Card>
  );
}
