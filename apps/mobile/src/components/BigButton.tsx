import { Pressable, StyleSheet } from "react-native";

import { feedback } from "@/platform/feedback";
import { colors, radius, space, touch, type } from "@/theme/tokens";

import { AppText } from "./AppText";

type Tone = "primary" | "secondary" | "danger";

interface Props {
  label: string;
  onPress: () => void;
  tone?: Tone;
  disabled?: boolean;
  /** Extra line under the label (e.g. why it is disabled). */
  hint?: string;
  /** Taller button for the main dock actions (RECEIVE / SHIP). */
  large?: boolean;
  testID?: string;
}

const toneColors: Record<Tone, { bg: keyof typeof colors; fg: keyof typeof colors }> = {
  primary: { bg: "primary", fg: "onPrimary" },
  secondary: { bg: "surface", fg: "text" },
  danger: { bg: "danger", fg: "onDanger" },
};

/** Full-width, glove-size button (Law C-3: primary ≥ 64 dp). */
export function BigButton({
  label,
  onPress,
  tone = "primary",
  disabled,
  hint,
  large,
  testID,
}: Props) {
  const { bg, fg } = disabled
    ? { bg: "disabled" as const, fg: "onDisabled" as const }
    : toneColors[tone];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={hint === undefined ? label : `${label}. ${hint}`}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      onPress={() => {
        feedback.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        large === true && styles.large,
        { backgroundColor: colors[bg], opacity: pressed ? 0.85 : 1 },
        tone === "secondary" && !disabled && styles.outlined,
      ]}
    >
      <AppText variant={large === true ? "display" : "label"} color={fg} style={styles.label}>
        {label}
      </AppText>
      {hint !== undefined && (
        <AppText color={fg} style={styles.hint}>
          {hint}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.primary,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  large: { minHeight: touch.primary * 2, borderRadius: radius.lg },
  outlined: { borderWidth: 2, borderColor: colors.border },
  label: { fontSize: type.button, textAlign: "center" },
  hint: { textAlign: "center", marginTop: space.xs },
});
