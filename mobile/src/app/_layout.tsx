import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SessionProvider, useSession } from "@/lib/session";
import { useColors } from "@/lib/theme";
import { useTourPending } from "@/lib/tour";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionProvider>
        <RootStack />
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const { ready, session, profile } = useSession();
  const c = useColors();
  const tour = useTourPending();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const signedIn = !!session;
  // Unknown (offline) counts as "has a nickname": better than a wrong onboarding.
  const named = profile === undefined || !!profile?.username;

  return (
    <>
      <StatusBar style="auto" />
      {/* Every screen file must be listed in one of these groups. An unlisted
          screen is never guarded, and Expo Router may pick it as the fallback
          (it takes the first open screen in file-name order). */}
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
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={signedIn && !named}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={signedIn && named && tour}>
          <Stack.Screen name="tour" options={{ headerShown: false, animation: "fade" }} />
        </Stack.Protected>

        <Stack.Protected guard={signedIn && named && !tour}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="deck/[id]" options={{ title: "" }} />
          <Stack.Screen name="quiz" options={{ title: "Pratik" }} />
          <Stack.Screen name="hard" options={{ title: "Zorlandıklarım" }} />
          <Stack.Screen name="plans" options={{ title: "Paketler" }} />
          <Stack.Screen name="topic/[slug]" options={{ title: "" }} />
          <Stack.Screen name="topic-test/[slug]" options={{ title: "Test" }} />
          <Stack.Screen name="duel/[id]" options={{ title: "Düello" }} />
          <Stack.Screen name="password" options={{ title: "Şifreyi değiştir" }} />
          <Stack.Screen name="support" options={{ title: "Bize yaz" }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
