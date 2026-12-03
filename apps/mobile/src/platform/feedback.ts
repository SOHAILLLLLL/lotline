/**
 * Physical feedback so a gloved worker knows what happened without reading the screen
 * (Law C-4). Sounds are added with scanning in M2. Haptics failures are never fatal.
 */
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const enabled = Platform.OS === "ios" || Platform.OS === "android";

function run(effect: () => Promise<void>): void {
  if (!enabled) return;
  effect().catch(() => undefined);
}

export const feedback = {
  tap: (): void => {
    run(() => Haptics.selectionAsync());
  },
  success: (): void => {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  error: (): void => {
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  },
};
