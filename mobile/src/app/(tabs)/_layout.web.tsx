// Web only: a plain bottom tab bar. Phones use the native tab bar (_layout.tsx);
// on the web that one renders as a strip at the top.
import { Tabs } from "expo-router/js-tabs";
import { useColors, useShadow } from "@/lib/theme";
import { Icon } from "@/components/icons";

const TABS = [
  { name: "index", title: "Bugün", icon: "home" },
  { name: "words", title: "Kelime", icon: "cards" },
  { name: "grammar", title: "Gramer", icon: "book" },
  { name: "duels", title: "Düello", icon: "bolt" },
  { name: "profile", title: "Profil", icon: "user" },
] as const;

export default function WebTabsLayout() {
  const c = useColors();
  const shadow = useShadow();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.mutedForeground,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border, height: 64, ...shadow },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        sceneStyle: { backgroundColor: c.background },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => (
              <Icon name={t.icon} size={24} color={String(color)} strokeWidth={focused ? 2.2 : 1.8} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
