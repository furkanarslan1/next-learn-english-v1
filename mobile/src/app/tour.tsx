// Welcome tour: four short pages after sign-up. The last one asks for
// notification permission, where the reason is right on screen.

import { useRef, useState } from "react";
import { FlatList, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Backdrop } from "@/components/backdrop";
import { DuelArt, ReminderArt, ReviewArt, SwipeArt } from "@/components/tour-art";
import { Button, T } from "@/components/ui";
import { ensurePermission, setRemindersEnabled } from "@/lib/notifications";
import { setTourPending } from "@/lib/tour";
import { space, useColors } from "@/lib/theme";

const PAGES = [
  {
    key: "review",
    Art: ReviewArt,
    title: "Unutmadan önce\ntekrar et.",
    text: "Her kelime, tam unutmak üzereyken karşına çıkar. Bildikçe aralar uzar: 1 gün, 3 gün, 1 hafta, 1 ay.",
  },
  {
    key: "swipe",
    Art: SwipeArt,
    title: "Kaydır,\nöğren.",
    text: "Desteni seç; bildiğin kartı sağa, tekrar görmek istediğini sola kaydır. Her kartta anlam, örnek ve ipucu var.",
  },
  {
    key: "duel",
    Art: DuelArt,
    title: "Arkadaşınla\nyarış.",
    text: "Aynı on soru, aynı süre. Arkadaşını davet et ya da rastgele bir rakip bul; gramer konularıyla da kendini sına.",
  },
  {
    key: "remind",
    Art: ReminderArt,
    title: "Doğru anda\nhaber verelim.",
    text: "Tekrar zamanı gelince küçük bir hatırlatma gönderelim. Reklam yok, gereksiz bildirim yok.",
  },
] as const;

function Dot({ active }: { active: boolean }) {
  const c = useColors();
  const style = useAnimatedStyle(() => ({
    width: withTiming(active ? 26 : 8, { duration: 250 }),
    opacity: withTiming(active ? 1 : 0.35, { duration: 250 }),
  }));
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: c.primary }, style]} />;
}

export default function Tour() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pageHeight, setPageHeight] = useState(0);
  const last = index === PAGES.length - 1;

  const next = () => {
    list.current?.scrollToIndex({ index: index + 1, animated: true });
    setIndex(index + 1);
  };
  const finish = async (askReminders: boolean) => {
    setBusy(true);
    try {
      if (askReminders) {
        const granted = await ensurePermission(true);
        await setRemindersEnabled(granted);
      }
    } finally {
      setTourPending(false); // the root layout opens the app
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop variant="vivid" />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ height: 44, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: space.xl }}>
          {!last ? (
            <Pressable onPress={() => finish(false)} hitSlop={10} accessibilityRole="button">
              <T tone="muted" weight="600">
                Atla
              </T>
            </Pressable>
          ) : null}
        </View>

        <FlatList
          ref={list}
          style={{ flex: 1 }}
          onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
          data={PAGES}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(p) => p.key}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          renderItem={({ item, index: i }) => (
            <View style={{ width, height: pageHeight || undefined, alignItems: "center" }}>
            <View style={{ flex: 1, width: "100%", maxWidth: 560, paddingHorizontal: space.xl }}>
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                {Math.abs(i - index) <= 1 ? <item.Art /> : null}
              </View>
              <Animated.View key={i === index ? "on" : "off"} entering={FadeIn.duration(400)} style={{ gap: space.md, paddingBottom: space.xl }}>
                <T size={34} weight="800" style={{ letterSpacing: -1.1, lineHeight: 39 }} accessibilityRole="header">
                  {item.title}
                </T>
                <T size={17} tone="muted" style={{ lineHeight: 25 }}>
                  {item.text}
                </T>
              </Animated.View>
            </View>
            </View>
          )}
        />

        <View style={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.lg, width: "100%", maxWidth: 560, alignSelf: "center" }}>
          <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={`Sayfa ${index + 1} / ${PAGES.length}`}>
            {PAGES.map((p, i) => (
              <Dot key={p.key} active={i === index} />
            ))}
          </View>
          {last ? (
            <View style={{ gap: space.sm }}>
              <Button variant="accent" title="Hatırlatmaları aç ve başla" loading={busy} onPress={() => finish(true)} />
              <Button variant="ghost" title="Şimdilik değil" disabled={busy} onPress={() => finish(false)} />
            </View>
          ) : (
            <Button variant="accent" title="Devam" onPress={next} />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
