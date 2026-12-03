/** Law C-7 / NFR-I18N-01: every language has every key, with the same placeholders. */
import i18n, { resources, supportedLanguages } from "@/i18n";
import en from "@/i18n/locales/en.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    return typeof value === "string"
      ? { ...acc, [path]: value }
      : { ...acc, ...flatten(value, path) };
  }, {});
}

const placeholders = (text: string) =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();

describe("translations", () => {
  const reference = flatten(en);

  it("has no empty strings", () => {
    expect(Object.entries(reference).filter(([, v]) => v.trim() === "")).toEqual([]);
  });

  it.each(supportedLanguages)("%s matches the English keys and placeholders", (language) => {
    const strings = flatten(resources[language].translation);
    expect(Object.keys(strings).sort()).toEqual(Object.keys(reference).sort());
    for (const [key, text] of Object.entries(reference)) {
      expect(placeholders(strings[key] ?? "")).toEqual(placeholders(text));
    }
  });

  it("interpolates", () => {
    expect(i18n.t("home.greeting", { name: "Luis" })).toBe("Hi, Luis");
  });
});
