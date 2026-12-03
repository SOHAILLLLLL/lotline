/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
  transformIgnorePatterns: [
    "node_modules/(?!(?:.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg|drizzle-orm|@lotline/.*|openapi-fetch|standard-navigation))",
  ],
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.web.ts", "!src/**/*.d.ts"],
  coverageThreshold: { global: { lines: 75, branches: 70 } },
};
