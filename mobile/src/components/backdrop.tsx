// The light behind every screen: a paper gradient with soft, warm glows.
//
// "calm" (app screens) is still, so many stacked screens cost nothing.
// "vivid" (sign-in, tour) is brighter and the glows drift slowly; it can also
// carry English words floating up behind the glass.
//
// Glows are SVG radial gradients (colour → transparent), not blurred views:
// they look like out-of-focus light and are cheap on every phone.

import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useId } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useColors, useIsDark } from "@/lib/theme";

type Glow = { x: number; y: number; size: number; color: number; opacity: number; drift: number; period: number };

const CALM: Glow[] = [
  { x: -0.25, y: -0.12, size: 1.1, color: 0, opacity: 0.55, drift: 0, period: 0 },
  { x: 0.55, y: 0.05, size: 0.9, color: 2, opacity: 0.45, drift: 0, period: 0 },
  { x: 0.35, y: 0.7, size: 1.2, color: 3, opacity: 0.35, drift: 0, period: 0 },
];

const VIVID: Glow[] = [
  { x: -0.35, y: -0.15, size: 1.3, color: 0, opacity: 0.95, drift: 40, period: 9000 },
  { x: 0.5, y: -0.05, size: 1.0, color: 1, opacity: 0.6, drift: 55, period: 11000 },
  { x: 0.45, y: 0.5, size: 1.2, color: 2, opacity: 0.7, drift: 45, period: 13000 },
  { x: -0.4, y: 0.65, size: 1.1, color: 3, opacity: 0.75, drift: 50, period: 10000 },
];

function GlowBlob({ glow, width, height, color, animate, id }: { glow: Glow; width: number; height: number; color: string; animate: boolean; id: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!animate || !glow.period) return;
    t.value = withDelay(
      glow.period / 7,
      withRepeat(withTiming(1, { duration: glow.period, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [animate, glow.period, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: t.value * glow.drift }, { translateY: -t.value * glow.drift * 0.8 }, { scale: 1 + t.value * 0.08 }],
  }));
  const size = width * glow.size;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: glow.x * width, top: glow.y * height, width: size, height: size }, style]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={glow.opacity} />
            <Stop offset="0.55" stopColor={color} stopOpacity={glow.opacity * 0.45} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const WORDS = [
  "serendipity", "resilient", "although", "brave", "whenever", "aware", "indeed",
  "take off", "meanwhile", "curious", "however", "valuable", "lately", "rather than",
];

function FloatingWord({ word, index, width, height, color }: { word: string; index: number; width: number; height: number; color: string }) {
  const t = useSharedValue(0);
  // Spread the words evenly; each rises at its own pace.
  const lane = (index * 0.37) % 1;
  const duration = 16000 + ((index * 2311) % 9000);
  const size = 15 + ((index * 7) % 4) * 5;
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
  }, [duration, t]);
  const start = (index * 0.29) % 1; // where in its cycle this word starts
  const style = useAnimatedStyle(() => {
    const p = (t.value + start) % 1;
    return {
      opacity: Math.sin(p * Math.PI) * 0.32,
      transform: [{ translateY: height * (1.05 - p * 1.2) }, { rotate: `${(index % 2 ? 1 : -1) * 4}deg` }],
    };
  });
  return (
    <Animated.Text
      pointerEvents="none"
      style={[{ position: "absolute", left: lane * (width - 120), top: 0, color, fontSize: size, fontWeight: "700", letterSpacing: -0.3 }, style]}
    >
      {word}
    </Animated.Text>
  );
}

export function Backdrop({ variant = "calm", words = false }: { variant?: "calm" | "vivid"; words?: boolean }) {
  const c = useColors();
  const dark = useIsDark();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const glows = variant === "vivid" ? VIVID : CALM;
  const animate = variant === "vivid" && !reduced;
  const base: [string, string] = dark
    ? [c.background, variant === "vivid" ? "#1C1511" : c.background]
    : [c.background, variant === "vivid" ? "#F9E7DA" : "#F3ECE3"];
  const wordColor = dark ? "rgba(255,214,190,0.5)" : "rgba(160,70,30,0.42)";
  // Unique gradient ids per backdrop (several screens can be mounted at once).
  const key = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={base} style={StyleSheet.absoluteFill} />
      {glows.map((g, i) => (
        <GlowBlob key={i} id={`g${key}${i}`} glow={g} width={width} height={height} color={c.glow[g.color]} animate={animate} />
      ))}
      {words && !reduced
        ? WORDS.map((w, i) => <FloatingWord key={w} word={w} index={i} width={width} height={height} color={wordColor} />)
        : null}
    </View>
  );
}
