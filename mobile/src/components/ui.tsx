// Small building blocks in the app's look (same palette as the web app).

import { useEffect, type ReactNode } from "react";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Icon } from "@/components/icons";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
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
import { radius, space, useColors, useShadow } from "@/lib/theme";

export function Screen({
  children,
  scroll = true,
  refreshControl,
  padded = true,
  top = false,
  footer,
  scrollKey,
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
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const content = <View style={[styles.content, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView edges={top ? ["top", "left", "right"] : ["left", "right"]} style={{ flex: 1, backgroundColor: c.background }}>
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

/** A floating capsule for bottom actions: system glass on iOS 26, a solid surface elsewhere. */
function FloatingBar({ children, bottom }: { children: ReactNode; bottom: number }) {
  const c = useColors();
  const shadow = useShadow();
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
    <View style={[style, { backgroundColor: c.card }, shadow]}>{children}</View>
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

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const dark = useColorScheme() === "dark";
  const shadow = useShadow();
  return (
    <View
      style={[
        { backgroundColor: c.card, borderRadius: radius.xl, borderCurve: "continuous", padding: space.lg, gap: space.md },
        // Dark mode has no shadows, so a hairline keeps cards apart from the page.
        dark ? { borderWidth: StyleSheet.hairlineWidth, borderColor: c.border } : shadow,
        style,
      ]}
    >
      {children}
    </View>
  );
}

type Variant = "primary" | "outline" | "ghost" | "danger" | "marker";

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
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: off ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
      {...rest}
    >
      {loading ? <ActivityIndicator color={palette.fg} /> : icon}
      <Text style={{ color: palette.fg, fontSize: 16, fontWeight: "600" }}>{title}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.mutedForeground}
      {...props}
      style={[
        {
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.card,
          color: c.foreground,
          borderRadius: radius.md,
          borderCurve: "continuous",
          paddingHorizontal: space.lg,
          paddingVertical: 14,
          fontSize: 16,
        },
        props.style,
      ]}
    />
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
            backgroundColor: c.card,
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
