import { defineConfig, devices } from "@playwright/test";

const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  "postgresql://offerline:offerline@127.0.0.1:5432/offerline_e2e?sslmode=disable";
const API_PORT = 5510;
const WEB_PORT = 3100;

export const API_URL = `http://127.0.0.1:${API_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome" } }],
  webServer: [
    {
      command: "pnpm --filter @offerline/api exec tsx src/index.ts",
      cwd: "../..",
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        NODE_ENV: "test",
        PORT: String(API_PORT),
        DATABASE_URL: E2E_DATABASE_URL,
        DIRECT_URL: E2E_DATABASE_URL,
        JWT_SECRET: "e2e-jwt-secret-that-is-at-least-32-characters",
        JWT_EXPIRES_IN: "1h",
      },
    },
    {
      command: `pnpm build && pnpm exec next start -p ${WEB_PORT}`,
      url: `http://127.0.0.1:${WEB_PORT}/sign-in`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        OFFERLINE_API_BASE_URL: API_URL,
        WEB_PROXY_SECRET: "e2e-web-proxy-secret-at-least-32-characters",
      },
    },
  ],
});
