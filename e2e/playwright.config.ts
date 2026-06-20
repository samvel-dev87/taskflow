import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const backendDir = path.join(__dirname, "../backend");
const frontendDir = path.join(__dirname, "../frontend");

const testEnv = {
  NODE_ENV: "test",
  PORT: "5001",
  CLIENT_URL: "http://127.0.0.1:3001",
  DATABASE_URL:
    process.env["DATABASE_URL"] ??
    "postgresql://taskflow_user:taskflow_password@127.0.0.1:5432/taskflow?schema=public",
  REDIS_HOST: "127.0.0.1",
  REDIS_PORT: "6379",
  JWT_ACCESS_SECRET: "test-access-secret-min-32-chars-long",
  JWT_REFRESH_SECRET: "test-refresh-secret-min-32-chars-long",
  COOKIE_SECRET: "test-cookie-secret-min-32-chars-long",
  JOBS_ENABLED: "false",
};

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 2 : 0,
  workers: 1,
  reporter: process.env["CI"] ? "github" : "html",
  use: {
    baseURL: "http://127.0.0.1:3001",
    trace: "on-first-retry",
    ...devices["Desktop Chrome"],
  },
  webServer: [
    {
      command: "npm run dev:ci",
      cwd: backendDir,
      url: "http://127.0.0.1:5001/api/v1/health/ping",
      reuseExistingServer: !process.env["CI"],
      timeout: 120_000,
      env: testEnv,
    },
    {
      command: process.env["CI"]
        ? "npm run preview -- --port 3001 --host 127.0.0.1"
        : "npm run dev -- --host 127.0.0.1",
      cwd: frontendDir,
      url: "http://127.0.0.1:3001",
      reuseExistingServer: !process.env["CI"],
      timeout: 120_000,
      env: {
        VITE_API_URL: "http://127.0.0.1:5001/api/v1",
        VITE_APP_NAME: "TaskFlow",
      },
    },
  ],
});
