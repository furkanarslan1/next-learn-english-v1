// The frame of every first-impression screen (sign-in, sign-up, password reset,
// nickname): living warm light with English words drifting up, the app mark, a
// big headline and a frosted glass card holding the form.

import { router } from "expo-router";
import type { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Backdrop } from "@/components/backdrop";
import { Icon } from "@/components/icons";
import { Glass, T } from "@/components/ui";
import { radius, space, useColors, useFloatShadow } from "@/lib/theme";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  back = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  back?: boolean;
}) {
  const c = useColors();
  const shadow = useFloatShadow();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop variant="vivid" words />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, padding: space.xl, paddingTop: space.lg, gap: space.xl, justifyContent: "center", width: "100%", maxWidth: 520, alignSelf: "center" }}
          >
            {back ? (
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/login"))}
                accessibilityRole="button"
                accessibilityLabel="Geri"
                hitSlop={8}
                style={{ alignSelf: "flex-start" }}
              >
                <Glass level="thin" rounded={radius.pill} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="chevronLeft" size={22} color={c.foreground} strokeWidth={2.2} />
                </Glass>
              </Pressable>
            ) : null}

            <Animated.View entering={FadeInDown.duration(600)} style={{ gap: space.md }}>
              <View style={[{ alignSelf: "flex-start", borderRadius: 20 }, shadow]}>
                <Image
                  source={require("../../assets/images/icon.png")}
                  style={{ width: 68, height: 68, borderRadius: 20, borderCurve: "continuous" }}
                  accessibilityIgnoresInvertColors
                />
              </View>
              {eyebrow ? (
                <T size={13} weight="700" tone="primary" style={{ letterSpacing: 1.6, marginTop: space.sm }}>
                  {eyebrow.toLocaleUpperCase("tr-TR")}
                </T>
              ) : null}
              <T size={36} weight="800" style={{ letterSpacing: -1.2, lineHeight: 41 }} accessibilityRole="header">
                {title}
              </T>
              {subtitle ? (
                <T size={17} tone="muted" style={{ lineHeight: 24 }}>
                  {subtitle}
                </T>
              ) : null}
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(150).duration(600)}>
              <Glass level="thick" blur float rounded={radius.xxl} style={{ padding: space.xl, gap: space.lg }}>
                {children}
              </Glass>
            </Animated.View>

            {footer ? <Animated.View entering={FadeInUp.delay(300).duration(600)}>{footer}</Animated.View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/** "Hesabın yok mu? Kayıt ol" style link on a thin glass pill. */
export function AuthSwitch({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, alignSelf: "center" })}>
      <Glass level="thin" rounded={radius.pill} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: space.lg, paddingVertical: 12 }}>
        <T tone="muted">{text}</T>
        <T tone="primary" weight="700">
          {action}
        </T>
        <Icon name="arrowRight" size={16} color={c.primaryText} strokeWidth={2.2} />
      </Glass>
    </Pressable>
  );
}
