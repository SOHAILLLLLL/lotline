import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { feedback } from "@/platform/feedback";
import { colors, radius, touch, type } from "@/theme/tokens";

import { AppText } from "./AppText";

const ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "⌫"],
] as const;

interface Props {
  onDigit: (digit: string) => void;
  onDelete: () => void;
}

/** Big 3×4 keypad for phone numbers and PINs: no OS keyboard with gloves (Law C-2). */
export function NumberPad({ onDigit, onDelete }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.grid}>
      {ROWS.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((key, c) => {
            if (key === "") return <View key={c} style={styles.key} />;
            const isDelete = key === "⌫";
            return (
              <Pressable
                key={c}
                testID={isDelete ? "key-delete" : `key-${key}`}
                accessibilityRole="button"
                accessibilityLabel={
                  isDelete ? t("keypad.delete") : t("keypad.digit", { digit: key })
                }
                onPress={() => {
                  feedback.tap();
                  if (isDelete) onDelete();
                  else onDigit(key);
                }}
                style={({ pressed }) => [styles.key, styles.pressable, pressed && styles.pressed]}
              >
                <AppText style={styles.keyLabel}>{key}</AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: touch.gap },
  row: { flexDirection: "row", gap: touch.gap },
  key: { flex: 1, minHeight: touch.key },
  pressable: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  pressed: { backgroundColor: colors.disabled },
  keyLabel: { fontSize: type.display, fontWeight: "700" },
});
