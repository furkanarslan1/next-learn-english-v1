// Small building blocks in the app's look (same palette as the web app).

import { useEffect, useState, type ReactNode } from "react";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Icon, type IconName } from "@/components/icons";
import { Backdrop } from "@/components/backdrop";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type DimensionValue,
  type PressableProps,
  type RefreshControlProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, space, useColors, useFloatShadow, useIsDark, useShadow } from "@/lib/theme";

type GlassLevel = "thin" | "regular" | "thick";

const WEB_LAYER: ViewStyle | null = Platform.OS === "web" ? { zIndex: 0 } : null;
const WEB_UNDER: ViewStyle | null = Platform.OS === "web" ? { zIndex: -1 } : null;

/**
 * A frosted glass surface. The fill gets clearer from thick to thin; a bright
 * top rim and softer side rims make the edges catch the light.
 * blur: real background blur on iOS and the web (Android draws the frosted
 * fill only: a live blur there needs a wrapped background and costs frames).
 * float: a deeper warm shadow, for surfaces that hover (bars, auth card).
 */
export function Glass({
  children,
  level = "regular",
  blur = false,
  float = false,
  rounded = radius.xl,
  style,
}: {
  children?: ReactNode;
  level?: GlassLevel;
  blur?: boolean;
  float?: boolean;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const dark = useIsDark();
  const floatShadow = useFloatShadow();
  const shadow = useShadow();
  const fill = { thin: c.glassThin, regular: c.glassRegular, thick: c.glassThick }[level];
  const realBlur = blur && Platform.OS !== "android";
  const android = Platform.OS === "android";
  // Android draws elevation from the background, and through a see-through one
  // the shadow shows as a dark rim; so only near-opaque surfaces get it there.
  const elevated = float ? (android ? level === "thick" : true) : !android && !dark;
  const shape = { borderRadius: rounded, borderCurve: "continuous" as const };
  // A surface given its own colour (a highlighted card) keeps it, unfrosted.
  const tinted = !!StyleSheet.flatten(style)?.backgroundColor;
  return (
    <View
      style={[
        shape,
        {
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderColor: c.glassRim,
          borderTopColor: c.glassRimTop,
        },
        elevated && (float ? floatShadow : shadow),
        elevated && android ? { backgroundColor: fill[1] } : null,
        // Web paints positioned layers over plain content; keep the glass layers below.
        WEB_LAYER,
        style,
      ]}
    >
      {realBlur && !tinted ? (
        <BlurView
          intensity={level === "thin" ? 30 : level === "regular" ? 50 : 70}
          tint={dark ? "systemThinMaterialDark" : "systemThinMaterialLight"}
          style={[StyleSheet.absoluteFill, shape, { overflow: "hidden" }, WEB_UNDER]}
        />
      ) : null}
      {tinted ? null : <LinearGradient
        colors={realBlur ? [fill[0], "transparent"] : fill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
        style={[StyleSheet.absoluteFill, shape, WEB_UNDER]}
        pointerEvents="none"
      />}
      {children}
    </View>
  );
}

export function Screen({
  children,
  scroll = true,
  refreshControl,
  padded = true,
  top = false,
  footer,
  scrollKey,
  backdrop = "calm",
  words = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  padded?: boolean;
  /** Tab screens have no header, so they pad for the status bar themselves. */
  top?: boolean;
  /** Actions pinned to the bottom of the screen, floating above the content. */
  footer?: ReactNode;
  /** Changing it scrolls back to the top (e.g. the next card). */
  scrollKey?: string | number;
  /** The light behind the screen (see Backdrop). */
  backdrop?: "calm" | "vivid";
  /** English words floating up behind the content (sign-in). */
  words?: boolean;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const content = <View style={[styles.content, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView edges={top ? ["top", "left", "right"] : ["left", "right"]} style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop variant={backdrop} words={words} />
      {scroll ? (
        <ScrollView
          key={scrollKey}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          contentContainerStyle={{ paddingBottom: footer ? 120 + insets.bottom : 48 }}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
      {footer ? <FloatingBar bottom={insets.bottom}>{footer}</FloatingBar> : null}
    </SafeAreaView>
  );
}

/** A floating capsule for bottom actions: system glass on iOS 26, frosted glass elsewhere. */
function FloatingBar({ children, bottom }: { children: ReactNode; bottom: number }) {
  const style = {
    position: "absolute" as const,
    left: space.lg,
    right: space.lg,
    bottom: bottom + space.sm,
    borderRadius: 32,
    padding: space.sm,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: space.sm,
  };
  return isLiquidGlassAvailable() ? (
    <GlassView glassEffectStyle="regular" style={style}>
      {children}
    </GlassView>
  ) : (
    <Glass level="thick" blur float rounded={32} style={style}>
      {children}
    </Glass>
  );
}

/** A round icon-only button (bottom bars). */
export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  dark,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  dark?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: dark ? c.ink : c.muted,
        opacity: disabled ? 0.35 : pressed ? 0.8 : 1,
      })}
    >
      {icon}
    </Pressable>
  );
}

type Tone = "default" | "muted" | "primary" | "success" | "destructive";

export function T({
  children,
  size = 16,
  weight = "400",
  tone = "default",
  style,
  ...rest
}: TextProps & {
  size?: number;
  weight?: "400" | "500" | "600" | "700" | "800";
  tone?: Tone;
}) {
  const c = useColors();
  const color = {
    default: c.foreground,
    muted: c.mutedForeground,
    primary: c.primaryText,
    success: c.success,
    destructive: c.destructive,
  }[tone];
  return (
    <Text {...rest} style={[{ color, fontSize: size, fontWeight: weight, lineHeight: size * 1.35 }, style]}>
      {children}
    </Text>
  );
}

export function Title({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <View style={{ gap: 2, paddingTop: space.sm }}>
      <T size={34} weight="800" style={{ letterSpacing: -1, lineHeight: 40 }} accessibilityRole="header">
        {children}
      </T>
      {subtitle ? <T tone="muted">{subtitle}</T> : null}
    </View>
  );
}

/** Section heading inside a screen ("Şimdi tekrar et", "Bu hafta" ...). */
export function Heading({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: space.sm }}>
      <T size={20} weight="700" style={{ letterSpacing: -0.4 }} accessibilityRole="header">
        {children}
      </T>
      {right}
    </View>
  );
}

export function Card({ children, style, level = "regular" }: { children: ReactNode; style?: StyleProp<ViewStyle>; level?: GlassLevel }) {
  return (
    <Glass level={level} style={[{ padding: space.lg, gap: space.md }, style]}>
      {children}
    </Glass>
  );
}

type Variant = "primary" | "accent" | "glass" | "outline" | "ghost" | "danger" | "marker";

export function Button({
  title,
  variant = "primary",
  loading,
  disabled,
  icon,
  style,
  ...rest
}: Omit<PressableProps, "style"> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const palette = {
    primary: { bg: c.ink, fg: c.inkForeground, border: c.ink },
    accent: { bg: "transparent", fg: "#FFFFFF", border: "transparent" },
    glass: { bg: c.glassThick[1], fg: c.foreground, border: c.glassRimTop },
    outline: { bg: c.muted, fg: c.foreground, border: c.muted },
    ghost: { bg: "transparent", fg: c.primary, border: "transparent" },
    danger: { bg: "transparent", fg: c.destructive, border: "transparent" },
    marker: { bg: c.marker, fg: c.markerForeground, border: c.marker },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        WEB_LAYER,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: off ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
      {...rest}
    >
      {variant === "accent" ? (
        <LinearGradient
          colors={c.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }, WEB_UNDER]}
          pointerEvents="none"
        />
      ) : null}
      {loading ? <ActivityIndicator color={palette.fg} /> : icon}
      <Text style={{ color: palette.fg, fontSize: 16, fontWeight: variant === "accent" ? "700" : "600", letterSpacing: -0.2 }}>{title}</Text>
    </Pressable>
  );
}

/** A text field on frosted glass; an optional leading icon, and a show/hide eye for passwords. */
export function Input({ icon, style, secureTextEntry, onFocus, onBlur, ...props }: TextInputProps & { icon?: IconName }) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 1.5,
          borderColor: focused ? c.primary : c.glassRimTop,
          backgroundColor: c.glassThick[0],
          borderRadius: radius.lg,
          borderCurve: "continuous",
          paddingHorizontal: space.lg,
          gap: space.sm,
        },
        style as StyleProp<ViewStyle>,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={focused ? c.primary : c.mutedForeground} /> : null}
      <TextInput
        placeholderTextColor={c.mutedForeground}
        {...props}
        secureTextEntry={secureTextEntry && hidden}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={{ flex: 1, color: c.foreground, paddingVertical: 15, fontSize: 16 }}
      />
      {secureTextEntry ? (
        <Pressable
          onPress={() => setHidden((h) => !h)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Şifreyi göster" : "Şifreyi gizle"}
        >
          <Icon name={hidden ? "eye" : "eyeOff"} size={20} color={c.mutedForeground} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <T size={14} weight="600">
      {children}
    </T>
  );
}

export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "marker" | "primary" | "success" }) {
  const c = useColors();
  const bg = { muted: c.muted, marker: c.marker, primary: c.primarySoft, success: c.successSoft }[tone];
  const fg = { muted: c.mutedForeground, marker: c.markerForeground, primary: c.primaryText, success: c.success }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: "600" }}>{children}</Text>
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const c = useColors();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={{ height: 8, borderRadius: 4, backgroundColor: c.muted, overflow: "hidden" }}
    >
      <View style={{ width: `${pct}%`, height: "100%", backgroundColor: c.primary, borderRadius: 4 }} />
    </View>
  );
}

/** Placeholder cards while content loads: calmer than a spinner. */
export function Loading({ rows = 3 }: { rows?: number }) {
  const c = useColors();
  const pulse = useSharedValue(0.5);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const bar = (width: DimensionValue, height = 14) => (
    <View style={{ width, height, borderRadius: height / 2, backgroundColor: c.muted }} />
  );
  return (
    <Animated.View
      style={[{ gap: space.md }, style]}
      accessibilityRole="progressbar"
      accessibilityLabel="Yükleniyor"
    >
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={{
            backgroundColor: c.glassRegular[1],
            borderWidth: StyleSheet.hairlineWidth * 2,
            borderColor: c.glassRim,
            borderTopColor: c.glassRimTop,
            borderRadius: radius.xl,
            borderCurve: "continuous",
            padding: space.lg,
            flexDirection: "row",
            gap: space.md,
            alignItems: "center",
          }}
        >
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: c.muted }} />
          <View style={{ flex: 1, gap: 8 }}>
            {bar("60%", 16)}
            {bar("35%", 12)}
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

/** Right / wrong message after an answer. */
export function Feedback({ ok, title, text }: { ok: boolean; title: string; text?: string | null }) {
  const c = useColors();
  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      accessibilityRole="alert"
      style={{
        flexDirection: "row",
        gap: space.md,
        alignItems: "flex-start",
        backgroundColor: ok ? c.successSoft : c.destructiveSoft,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        padding: space.lg,
      }}
    >
      <Icon name={ok ? "check" : "close"} size={22} color={ok ? c.success : c.destructive} strokeWidth={2.4} />
      <View style={{ flex: 1, gap: 2 }}>
        <T weight="700" tone={ok ? "success" : "destructive"}>
          {title}
        </T>
        {text ? <T size={14}>{text}</T> : null}
      </View>
    </Animated.View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card>
      <T tone="destructive" accessibilityRole="alert">
        {message}
      </T>
      {onRetry && <Button title="Tekrar dene" variant="outline" onPress={onRetry} />}
    </Card>
  );
}

/** A tappable row with a title, a subtitle and something on the right. */
export function Row({
  title,
  subtitle,
  right,
  left,
  onPress,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  left?: ReactNode;
  onPress?: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [
        { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: 14, paddingHorizontal: space.lg },
        pressed && onPress ? { backgroundColor: c.muted } : null,
      ]}
    >
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <T weight="600">{title}</T>
        {subtitle ? (
          <T size={14} tone="muted">
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Divider() {
  const c = useColors();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginLeft: space.lg }} />;
}

/** Horizontal segmented picker (levels, tabs). */
export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  const shadow = useShadow();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ backgroundColor: c.muted, borderRadius: radius.pill, padding: 4, gap: 2 }}
    >
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              { paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.pill },
              active && { backgroundColor: c.card, ...shadow },
            ]}
          >
            <Text style={{ color: active ? c.foreground : c.mutedForeground, fontWeight: active ? "700" : "500" }}>
              {o}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg },
  padded: { padding: space.lg },
  button: {
    minHeight: 52,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
});
