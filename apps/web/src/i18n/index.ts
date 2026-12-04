/** All user-facing strings live in locales/*.json (Law C-7). */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";

export const resources = { en: { translation: en } } as const;

export function initI18n(language = "en"): typeof i18n {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: "en",
      interpolation: { escapeValue: false }, // React already escapes.
      initAsync: false,
    });
  }
  return i18n;
}

export default i18n;
