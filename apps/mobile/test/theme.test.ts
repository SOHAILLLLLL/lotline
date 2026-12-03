/** Laws C-3 and C-6, NFR-UX-01/02: sizes and contrast are tested, not just documented. */
import { contrastRatio, relativeLuminance } from "@/theme/contrast";
import { colors, textPairs, touch, type } from "@/theme/tokens";

describe("design tokens", () => {
  it.each(textPairs)("%s on %s meets WCAG AAA (7:1)", (fg, bg) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(7);
  });

  it("keeps glove-size touch targets", () => {
    expect(touch.min).toBeGreaterThanOrEqual(56);
    expect(touch.primary).toBeGreaterThanOrEqual(64);
    expect(touch.key).toBeGreaterThanOrEqual(touch.primary);
    expect(touch.gap).toBeGreaterThanOrEqual(8);
  });

  it("never uses body text smaller than 18", () => {
    expect(Math.min(...Object.values(type))).toBeGreaterThanOrEqual(18);
  });

  it("computes known contrast values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(() => relativeLuminance("blue")).toThrow();
  });
});
