/**
 * Dock-floor design tokens (Laws C-3, C-6; NFR-UX-01..03).
 * Users wear gloves, in cold, wet, bright or dim places: big targets, big type, high contrast.
 * Every text/background pair below is tested to meet WCAG AAA (7:1) in theme.test.ts.
 */

export const colors = {
  background: "#FFFFFF",
  surface: "#F1F3F6",
  text: "#0B0B0B",
  textMuted: "#3A3F47",
  border: "#5A6270",
  primary: "#0B3D91",
  onPrimary: "#FFFFFF",
  success: "#0A5C2B",
  onSuccess: "#FFFFFF",
  danger: "#8B0000",
  onDanger: "#FFFFFF",
  warning: "#FFD23F",
  onWarning: "#0B0B0B",
  disabled: "#D9DCE1",
  onDisabled: "#2B2F36",
} as const;

/** Foreground/background pairs that must reach 7:1 (WCAG AAA). */
export const textPairs: readonly (readonly [keyof typeof colors, keyof typeof colors])[] = [
  ["text", "background"],
  ["text", "surface"],
  ["textMuted", "background"],
  ["textMuted", "surface"],
  ["onPrimary", "primary"],
  ["onSuccess", "success"],
  ["onDanger", "danger"],
  ["onWarning", "warning"],
  ["onDisabled", "disabled"],
];

/** Touch targets in density-independent pixels. */
export const touch = {
  /** Law C-3: every tappable thing. */
  min: 56,
  /** Law C-3: primary actions. */
  primary: 64,
  /** Number-pad keys: gloved thumbs. */
  key: 76,
  /** NFR-UX-01: spacing between targets. */
  gap: 8,
} as const;

/** Type scale in scale-independent pixels (body ≥ 18, Law C-6). */
export const type = {
  body: 18,
  label: 20,
  button: 22,
  title: 28,
  display: 36,
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { md: 10, lg: 16 } as const;
