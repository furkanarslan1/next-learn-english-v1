import { Platform, useColorScheme, type ViewStyle } from "react-native";

// Calm, warm and minimal: a paper background lit by soft warm light, frosted
// glass surfaces, warm near-black text and a single terracotta accent. Butter
// yellow marks known words.
//
// Glass comes in three strengths (thin < regular < thick): the further a
// surface floats above the page, the clearer it is. Each is a top→bottom fill
// plus a bright top rim, so edges catch the light like real glass.
const light = {
  background: "#F6F1EA",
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
  glassThin: ["rgba(255,255,255,0.55)", "rgba(255,255,255,0.28)"] as [string, string],
  glassRegular: ["rgba(255,255,255,0.86)", "rgba(255,255,255,0.66)"] as [string, string],
  glassThick: ["rgba(255,255,255,0.97)", "rgba(255,255,255,0.88)"] as [string, string],
  glassRimTop: "rgba(255,255,255,0.95)",
  glassRim: "rgba(255,255,255,0.5)",
  /** Soft light behind everything: peach, terracotta, butter, rose. */
  glow: ["#FFC7A1", "#F4A27A", "#FBE1A0", "#F7CBBE"] as [string, string, string, string],
  /** The warm brand gradient (accent buttons, the icon). */
  brand: ["#F08A55", "#D9643A", "#B9471F"] as [string, string, string],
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
  glassThin: ["rgba(58,52,46,0.5)", "rgba(40,36,32,0.3)"],
  glassRegular: ["rgba(50,45,40,0.82)", "rgba(36,33,30,0.7)"],
  glassThick: ["rgba(46,42,38,0.96)", "rgba(36,33,30,0.92)"],
  glassRimTop: "rgba(255,255,255,0.16)",
  glassRim: "rgba(255,255,255,0.06)",
  glow: ["#9A4219", "#6B2C12", "#7A5716", "#5A2620"],
  brand: ["#F29A68", "#E07444", "#C2532A"],
};

/** Whether the dark palette is in use (the one place that reads the system setting). */
export function useIsDark() {
  return useColorScheme() === "dark";
}

export function useColors(): Colors {
  return useIsDark() ? dark : light;
}

/** Soft card shadow in light mode; dark mode separates cards by colour alone. */
export function useShadow(): ViewStyle {
  const dark = useIsDark();
  if (dark) return {};
  return Platform.select<ViewStyle>({
    ios: { shadowColor: "#3B2F20", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
    default: {},
  });
}

/** A deeper, warm-tinted shadow for floating glass (bars, auth card). */
export function useFloatShadow(): ViewStyle {
  const dark = useIsDark();
  return Platform.select<ViewStyle>({
    ios: { shadowColor: dark ? "#000000" : "#7A3A18", shadowOpacity: dark ? 0.4 : 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
    android: { elevation: dark ? 6 : 8, shadowColor: dark ? "#000000" : "#7A3A18" },
    default: { boxShadow: dark ? "0 10px 30px rgba(0,0,0,0.4)" : "0 10px 30px rgba(122,58,24,0.14)" } as ViewStyle,
  });
}

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, xxl: 32, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
