import { Stack } from "expo-router";
import { useColors } from "@/lib/theme";

export default function AuthLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.primary,
        headerTitleStyle: { color: c.foreground },
        headerShadowVisible: false,
        headerBackTitle: "Geri",
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false, animation: "fade_from_bottom" }} />
      <Stack.Screen name="forgot" options={{ headerShown: false, animation: "fade_from_bottom" }} />
    </Stack>
  );
}
