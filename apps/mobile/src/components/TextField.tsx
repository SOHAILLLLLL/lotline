import { StyleSheet, TextInput, type TextInputProps, View } from "react-native";

import { colors, radius, space, touch, type } from "@/theme/tokens";

import { AppText } from "./AppText";

interface Props extends Omit<TextInputProps, "style"> {
  label: string;
}

/** Labelled text input for owner/manager setup only. Dock flows use pads and lists (Law C-2). */
export function TextField({ label, ...input }: Props) {
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: {
    minHeight: touch.min,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: type.label,
    color: colors.text,
    backgroundColor: colors.background,
  },
});
