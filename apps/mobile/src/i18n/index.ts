/**
 * All user-facing strings live in locales/*.json (Law C-7, NFR-I18N-01). English ships first;
 * add a language by adding a JSON file with the same keys (see i18n.test.ts).
 */
import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";

export const resources = { en: { translation: en } } as const;
export const supportedLanguages = Object.keys(resources) as (keyof typeof resources)[];

function deviceLanguage(): string {
  const code = getLocales()[0].languageCode ?? "en";
  return (supportedLanguages as string[]).includes(code) ? code : "en";
}

export function initI18n(language: string = deviceLanguage()): typeof i18n {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: "en",
      interpolation: { escapeValue: false }, // React already escapes.
      initAsync: false, // resources are bundled, so be ready before the first render
      returnNull: false,
    });
  }
  return i18n;
}

export default i18n;
