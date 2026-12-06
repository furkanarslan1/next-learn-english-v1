import * as Speech from "expo-speech";

/** Reads English text aloud with the phone's own voice (offline, free). */
export function speak(text: string) {
  void Speech.stop().finally(() => Speech.speak(text, { language: "en-US", rate: 0.9 }));
}
