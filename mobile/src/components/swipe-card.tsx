// A card you can swipe sideways: left = next, right = previous. Vertical drags
// are left to the page's scroll view, so long cards still scroll normally.

import type { ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** Drag this far (or flick this fast) to change the card. */
const DISTANCE = 0.28;
const VELOCITY = 800;

export function SwipeCard({
  children,
  onSwipe,
  canGoBack,
}: {
  children: ReactNode;
  onSwipe: (direction: "next" | "previous") => void;
  canGoBack: boolean;
}) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetX: [-15, 15],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      "worklet";
      // Resist dragging towards a previous card that doesn't exist.
      x.value = !canGoBack && e.translationX > 0 ? e.translationX * 0.2 : e.translationX;
    },
    onDeactivate: (e) => {
      "worklet";
      const far = Math.abs(e.translationX) > width * DISTANCE || Math.abs(e.velocityX) > VELOCITY;
      const direction = e.translationX < 0 ? "next" : "previous";
      if (!far || (direction === "previous" && !canGoBack)) {
        x.value = withSpring(0, { damping: 18, stiffness: 220 });
        return;
      }
      x.value = withTiming(direction === "next" ? -width : width, { duration: 180 }, () => {
        scheduleOnRN(onSwipe, direction);
      });
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { rotate: `${(x.value / width) * 6}deg` }],
    opacity: 1 - Math.min(Math.abs(x.value) / width, 1) * 0.4,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View entering={FadeIn.duration(200)} style={style}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
