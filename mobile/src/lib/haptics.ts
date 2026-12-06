// Small vibrations: a clear buzz for a wrong answer, a light tap for a right
// one and for toggles. Nothing on the web.

import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const on = Platform.OS !== "web";

export const haptic = {
  wrong() {
    if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
  right() {
    if (on) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  select() {
    if (on) void Haptics.selectionAsync().catch(() => {});
  },
};
