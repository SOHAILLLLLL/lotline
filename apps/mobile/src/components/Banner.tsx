import { StyleSheet, View } from "react-native";

import { colors, radius, space } from "@/theme/tokens";

import { AppText } from "./AppText";

type Tone = "danger" | "warning";

const tones: Record<Tone, { bg: keyof typeof colors; fg: keyof typeof colors; icon: string }> = {
  danger: { bg: "danger", fg: "onDanger", icon: "⚠" },
  warning: { bg: "warning", fg: "onWarning", icon: "ℹ" },
};

/** Message strip with icon + colour + text, never colour alone (Law C-6, NFR-UX-03). */
export function Banner({ message, tone = "danger" }: { message: string; tone?: Tone }) {
  const { bg, fg, icon } = tones[tone];
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.box, { backgroundColor: colors[bg] }]}
    >
      <AppText variant="label" color={fg}>
        {icon}
      </AppText>
      <AppText variant="label" color={fg} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", gap: space.sm, padding: space.md, borderRadius: radius.md },
  text: { flex: 1 },
});
