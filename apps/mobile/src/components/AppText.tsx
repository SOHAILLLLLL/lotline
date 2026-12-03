import type { ReactNode } from "react";
import { StyleSheet, Text, type TextProps } from "react-native";

import { colors, type } from "@/theme/tokens";

type Variant = "body" | "label" | "title" | "display";

interface Props extends TextProps {
  variant?: Variant;
  color?: keyof typeof colors;
  children: ReactNode;
}

export function AppText({ variant = "body", color = "text", style, children, ...rest }: Props) {
  return (
    <Text style={[styles[variant], { color: colors[color] }, style]} {...rest}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: type.body, lineHeight: type.body * 1.35 },
  label: { fontSize: type.label, fontWeight: "600" },
  title: { fontSize: type.title, fontWeight: "700" },
  display: { fontSize: type.display, fontWeight: "800", letterSpacing: 1 },
});
