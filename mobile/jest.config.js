/**
 * Unit tests for pure app logic (prayer maths, Qibla, Mushaf index, Khatma, content
 * mapping). Native modules are replaced by small stubs in __mocks__test/.
 */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/__tests__"],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        diagnostics: { warnOnly: false },
        tsconfig: {
          jsx: "react",
          module: "commonjs",
          target: "es2020",
          esModuleInterop: true,
          resolveJsonModule: true,
          strict: true,
          skipLibCheck: true,
          baseUrl: ".",
          paths: { "@/*": ["./*"] },
        },
      },
    ],
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^react-native$": "<rootDir>/__mocks__test/react-native.ts",
    "^@react-native-async-storage/async-storage$": "<rootDir>/__mocks__test/async-storage.ts",
    "^expo-notifications$": "<rootDir>/__mocks__test/expo-notifications.ts",
    "^expo-constants$": "<rootDir>/__mocks__test/expo-constants.ts",
    "^axios$": "<rootDir>/__mocks__test/empty.ts",
  },
};
