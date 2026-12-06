import { Platform, useColorScheme, type ViewStyle } from "react-native";

// Calm, warm and minimal: paper background, white cards without borders, warm
// near-black text and a single terracotta accent. Butter yellow marks known words.
const light = {
  background: "#F5F3EE",
  foreground: "#1D1C1A",
  card: "#FFFFFF",
  /** The accent: progress, links, highlights. */
  primary: "#D9643A",
  primaryForeground: "#FFFFFF",
  /** Accent at low strength, for soft badges and selected rows. */
  primarySoft: "#FAE6DC",
  /** Terracotta dark enough for small text. */
  primaryText: "#B84E27",
  muted: "#ECE9E2",
  mutedForeground: "#6B665E",
  /** Main buttons and selected segments. */
  ink: "#1D1C1A",
  inkForeground: "#F5F3EE",
  marker: "#F6D776",
  markerForeground: "#1D1C1A",
  success: "#2E7650",
  successSoft: "#E0EFE5",
  destructive: "#CC4637",
  destructiveSoft: "#F8E1DD",
  border: "#E4E0D8",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#141311",
  foreground: "#F3F0EA",
  card: "#211F1C",
  primary: "#EE8452",
  primaryForeground: "#1A1206",
  primarySoft: "#3A2418",
  primaryText: "#EE8452",
  muted: "#2A2825",
  mutedForeground: "#9C968D",
  ink: "#F3F0EA",
  inkForeground: "#141311",
  marker: "#F2CF62",
  markerForeground: "#141311",
  success: "#5DBB88",
  successSoft: "#1D3327",
  destructive: "#EF6A5F",
  destructiveSoft: "#3A1F1C",
  border: "rgba(255,255,255,0.08)",
};

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

/** Soft card shadow in light mode; dark mode separates cards by colour alone. */
export function useShadow(): ViewStyle {
  const dark = useColorScheme() === "dark";
  if (dark) return {};
  return Platform.select<ViewStyle>({
    ios: { shadowColor: "#3B2F20", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
    default: {},
  });
}

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
