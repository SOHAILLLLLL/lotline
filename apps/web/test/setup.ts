import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import { session } from "@/auth/session";
import { initI18n } from "@/i18n";

initI18n("en");

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  session.resetForTests();
});
