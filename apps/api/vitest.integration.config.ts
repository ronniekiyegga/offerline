import { defineConfig } from "vitest/config";

const databaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://offerline:offerline@127.0.0.1:5432/offerline_test?sslmode=disable";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.int.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    poolOptions: { threads: { singleThread: true } },
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
      JWT_SECRET: "integration-test-jwt-secret-min-32-characters",
      JWT_EXPIRES_IN: "1h",
    },
  },
});
