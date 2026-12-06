// The animated scenes of the welcome tour, built from the app's own pieces
// (glass, word cards, icons) so the tour shows the real app, not stock art.

import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Icon } from "@/components/icons";
import { Badge, Glass, T } from "@/components/ui";
import { radius, space, useColors } from "@/lib/theme";

/** 0 → 1 → 0 … forever (or a still 1 when the user prefers less motion). */
function useLoop(duration: number, delay = 0) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      t.value = 1;
      return;
    }
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) }), -1, true));
  }, [delay, duration, reduced, t]);
  return t;
}

function WordCard({ en, tr, level, blank = false }: { en: string; tr: string; level: string; blank?: boolean }) {
  if (blank) return <Glass level="regular" rounded={radius.xl} style={{ width: 230, height: 128 }} />;
  return (
    <Glass level="thick" float rounded={radius.xl} style={{ width: 230, padding: space.lg, gap: space.xs }}>
      <Badge tone="primary">{level}</Badge>
      <T size={26} weight="800" style={{ letterSpacing: -0.6, marginTop: space.xs }}>
        {en}
      </T>
      <T tone="muted">{tr}</T>
    </Glass>
  );
}

/** 1. Spaced repetition: each review comes later, memory grows. */
export function ReviewArt() {
  const c = useColors();
  const steps = [
    { label: "1 gün", h: 46 },
    { label: "3 gün", h: 76 },
    { label: "1 hafta", h: 112 },
    { label: "1 ay", h: 156 },
  ];
  return (
    <View style={{ alignItems: "center", gap: space.xl }}>
      <WordCard en="resilient" tr="dayanıklı, çabuk toparlanan" level="B2" />
      <Glass level="thin" rounded={radius.xl} style={{ flexDirection: "row", alignItems: "flex-end", gap: space.lg, padding: space.lg, paddingTop: space.xl }}>
        {steps.map((s, i) => (
          <Bar key={s.label} label={s.label} height={s.h} delay={i * 260} color={i === steps.length - 1 ? c.marker : c.primary} />
        ))}
      </Glass>
    </View>
  );
}

function Bar({ label, height, delay, color }: { label: string; height: number; delay: number; color: string }) {
  const t = useLoop(1600, delay);
  const style = useAnimatedStyle(() => ({ height: interpolate(t.value, [0, 1], [10, height]) }));
  return (
    <View style={{ alignItems: "center", gap: space.sm }}>
      <Animated.View style={[{ width: 34, borderRadius: 10, backgroundColor: color }, style]} />
      <T size={12} tone="muted" weight="600">
        {label}
      </T>
    </View>
  );
}

/** 2. Swipe the cards: right = "I know it". */
export function SwipeArt() {
  const c = useColors();
  const t = useLoop(1400, 300);
  const top = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(t.value, [0, 1], [0, 70]) }, { rotate: `${interpolate(t.value, [0, 1], [-2, 9])}deg` }],
  }));
  const tag = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.4, 1], [0, 1]) }));
  return (
    <View style={{ width: 260, height: 240, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", transform: [{ rotate: "8deg" }, { translateX: 14 }], opacity: 0.7 }}>
        <WordCard en="whenever" tr="her ne zaman" level="B1" blank />
      </View>
      <View style={{ position: "absolute", transform: [{ rotate: "-5deg" }, { translateX: -10 }], opacity: 0.8 }}>
        <WordCard en="aware" tr="farkında" level="B1" blank />
      </View>
      <Animated.View style={[{ position: "absolute" }, top]}>
        <WordCard en="brave" tr="cesur" level="A2" />
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 14,
              right: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: c.success,
              borderRadius: radius.pill,
              paddingHorizontal: 10,
              paddingVertical: 5,
            },
            tag,
          ]}
        >
          <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.8} />
          <T size={13} weight="700" style={{ color: "#FFFFFF" }}>
            Biliyorum
          </T>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** 3. Duels: a friend or a random opponent, same ten questions. */
export function DuelArt() {
  const c = useColors();
  const t = useLoop(1800, 200);
  const me = useAnimatedStyle(() => ({ width: `${interpolate(t.value, [0, 1], [20, 80])}%` }));
  const them = useAnimatedStyle(() => ({ width: `${interpolate(t.value, [0, 1], [15, 60])}%` }));
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(t.value, [0, 1], [0.92, 1.08]) }] }));
  const player = (name: string, bg: string, fill: object) => (
    <Glass level="thick" float rounded={radius.xl} style={{ flex: 1, padding: space.lg, gap: space.md, alignItems: "center" }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
        <T size={22} weight="800" style={{ color: "#FFFFFF" }}>
          {name[0]}
        </T>
      </View>
      <T weight="700">{name}</T>
      <View style={{ alignSelf: "stretch", height: 8, borderRadius: 4, backgroundColor: c.muted, overflow: "hidden" }}>
        <Animated.View style={[{ height: "100%", borderRadius: 4, backgroundColor: bg }, fill]} />
      </View>
    </Glass>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, width: 320 }}>
      {player("Sen", c.primary, me)}
      <Animated.View style={[{ zIndex: 1, marginHorizontal: -space.xl }, pulse]}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.ink, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: c.background }}>
          <Icon name="bolt" size={24} color={c.marker} strokeWidth={2.2} />
        </View>
      </Animated.View>
      {player("Rakip", "#5C7A9C", them)}
    </View>
  );
}

/** 4. Reminders: a notification slides in at the right moment. */
export function ReminderArt() {
  const c = useColors();
  const reduced = useReducedMotion();
  const ring = useSharedValue(0);
  const slide = useLoop(2200, 400);
  useEffect(() => {
    if (reduced) return;
    ring.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 120 }),
        withTiming(-1, { duration: 120 }),
        withTiming(1, { duration: 120 }),
        withTiming(0, { duration: 120 }),
        withDelay(1400, withTiming(0, { duration: 0 })),
      ),
      -1,
    );
  }, [reduced, ring]);
  const bell = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring.value * 14}deg` }] }));
  const banner = useAnimatedStyle(() => ({
    opacity: interpolate(slide.value, [0, 0.4], [0, 1], "clamp"),
    transform: [{ translateY: interpolate(slide.value, [0, 0.4], [-24, 0], "clamp") }],
  }));
  return (
    <View style={{ alignItems: "center", gap: space.xl, width: 320 }}>
      <Animated.View style={[{ alignSelf: "stretch" }, banner]}>
        <Glass level="thick" float rounded={22} style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md }}>
          <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}>
            <Icon name="cards" size={22} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <T size={14} weight="700">
              Tekrar zamanı 🔔
            </T>
            <T size={13} tone="muted" numberOfLines={1}>
              “Sıfatlar · Davranış” seni bekliyor
            </T>
          </View>
          <T size={12} tone="muted">
            şimdi
          </T>
        </Glass>
      </Animated.View>
      <Animated.View style={bell}>
        <Glass level="regular" float rounded={60} style={{ width: 120, height: 120, alignItems: "center", justifyContent: "center" }}>
          <Icon name="bell" size={56} color={c.primary} strokeWidth={1.6} />
        </Glass>
      </Animated.View>
    </View>
  );
}
