// Small building blocks in the app's look (same palette as the web app).

import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type RefreshControlProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { radius, space, useColors } from "@/lib/theme";

export function Screen({
  children,
  scroll = true,
  refreshControl,
  padded = true,
  top = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  padded?: boolean;
  /** Tab screens have no header, so they pad for the status bar themselves. */
  top?: boolean;
}) {
  const c = useColors();
  const content = <View style={[styles.content, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView edges={top ? ["top", "left", "right"] : ["left", "right"]} style={{ flex: 1, backgroundColor: c.background }}>
      {scroll ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          contentContainerStyle={{ paddingBottom: 48 }}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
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
    primary: c.primary,
    success: c.success,
    destructive: c.destructive,
  }[tone];
  return (
    <Text {...rest} style={[{ color, fontSize: size, fontWeight: weight, lineHeight: size * 1.35 }, style]}>
      {children}
    </Text>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <T size={28} weight="800" style={{ letterSpacing: -0.5 }} accessibilityRole="header">
      {children}
    </T>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View
      style={[
        { backgroundColor: c.card, borderRadius: radius.xl, borderWidth: 1, borderColor: c.border, padding: space.lg, gap: space.md },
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
    primary: { bg: c.primary, fg: c.primaryForeground, border: c.primary },
    outline: { bg: "transparent", fg: c.foreground, border: c.border },
    ghost: { bg: "transparent", fg: c.primary, border: "transparent" },
    danger: { bg: "transparent", fg: c.destructive, border: c.destructive },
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
      <Text style={{ color: palette.fg, fontSize: 16, fontWeight: "700" }}>{title}</Text>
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
          paddingHorizontal: space.md,
          paddingVertical: 12,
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
  const bg = { muted: c.muted, marker: c.marker, primary: c.primary, success: c.success }[tone];
  const fg = { muted: c.mutedForeground, marker: c.markerForeground, primary: c.primaryForeground, success: "#fff" }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: "700" }}>{children}</Text>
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
      style={{ height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: "hidden" }}
    >
      <View style={{ width: `${pct}%`, height: "100%", backgroundColor: c.primary, borderRadius: 3 }} />
    </View>
  );
}

export function Loading() {
  const c = useColors();
  return (
    <View style={{ padding: space.xl, alignItems: "center" }}>
      <ActivityIndicator color={c.primary} />
    </View>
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
  onPress,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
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
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: active ? c.ink : c.muted,
            }}
          >
            <Text style={{ color: active ? c.inkForeground : c.foreground, fontWeight: "700" }}>{o}</Text>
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
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
});
