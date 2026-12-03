import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { colors, space } from "@/theme/tokens";

const SLOTS = 6;

/** Shows how many PIN digits are entered, never the digits themselves. */
export function PinDots({ length }: { length: number }) {
  const { t } = useTranslation();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={t("login.pinProgress", { count: length, total: SLOTS })}
    >
      {Array.from({ length: SLOTS }, (_, i) => (
        <View key={i} style={[styles.dot, i < length && styles.filled]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: space.md, paddingVertical: space.sm },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: colors.text },
  filled: { backgroundColor: colors.text },
});
