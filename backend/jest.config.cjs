/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: "src",
  setupFiles: ["<rootDir>/test/setup.ts"],
  testMatch: ["**/*.spec.ts", "**/*.test.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@config/(.*)$": "<rootDir>/config/$1",
    "^@common/(.*)$": "<rootDir>/common/$1",
    "^@modules/(.*)$": "<rootDir>/modules/$1",
    "^@routes/(.*)$": "<rootDir>/routes/$1",
    "^@sockets/(.*)$": "<rootDir>/sockets/$1",
    "^@jobs/(.*)$": "<rootDir>/jobs/$1",
  },
  collectCoverageFrom: [
    "**/*.ts",
    "!**/*.d.ts",
    "!**/index.ts",
    "!**/*.spec.ts",
    "!**/*.test.ts",
  ],
  coverageDirectory: "../coverage",
  coverageReporters: ["text", "lcov", "clover"],
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: {
          strict: false,
        },
      },
    ],
  },
  clearMocks: true,
  restoreMocks: true,
};
