import { useColorScheme } from "react-native";

// Same palette as the web app (app/globals.css).
const light = {
  background: "#f4f3fa",
  foreground: "#1b1640",
  card: "#ffffff",
  primary: "#3b2bd9",
  primaryForeground: "#ffffff",
  muted: "#ebe9f5",
  mutedForeground: "#615c80",
  ink: "#1b1640",
  inkForeground: "#f4f3fa",
  marker: "#ffe04a",
  markerForeground: "#1b1640",
  success: "#12a271",
  destructive: "#d93644",
  border: "#dcd9ec",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#15122e",
  foreground: "#eeecfa",
  card: "#1f1b42",
  primary: "#9d92ff",
  primaryForeground: "#15122e",
  muted: "#262150",
  mutedForeground: "#a7a2c8",
  ink: "#eeecfa",
  inkForeground: "#15122e",
  marker: "#ffe04a",
  markerForeground: "#15122e",
  success: "#3fd19c",
  destructive: "#ff6b75",
  border: "rgba(255,255,255,0.1)",
};

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 20 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
