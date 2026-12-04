// Law D-1/D-2: strict TypeScript linting for every package and app.
import js from "@eslint/js";
import i18next from "eslint-plugin-i18next";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/coverage/**",
      "services/**",
      "**/*.d.ts",
      "apps/mobile/drizzle/**",
      "apps/mobile/.expo/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // `const { code: _code, ...rest } = values` is how we omit a field.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { ignoreRestSiblings: true, varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-expect-error": "allow-with-description" },
      ],
    },
  },
  {
    files: ["apps/mobile/**/*.{ts,tsx}", "apps/web/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks, i18next },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Law C-7: no hard-coded user-facing text in JSX; use t("key").
      // Checks JSX text and only the props that render text (not testID, roles, hrefs...).
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: ["label", "hint", "message", "title", "placeholder", "accessibilityLabel"],
          },
        },
      ],
    },
  },
  {
    files: ["apps/mobile/test/**", "apps/mobile/jest.setup.ts", "apps/web/test/**"],
    languageOptions: { globals: globals.jest },
    rules: {
      "i18next/no-literal-string": "off",
      // jest.fn() mocks and RNTL queries are loosely typed by design.
      "@typescript-eslint/unbound-method": "off",
    },
  },
  {
    files: ["eslint.config.js", "apps/mobile/*.config.js"],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ["apps/mobile/*.config.js"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
