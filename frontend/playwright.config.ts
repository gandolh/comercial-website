import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 2,
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: process.env.PIATARO_E2E_URL ?? "http://127.0.0.1:5173",
    ...devices["Desktop Chrome"],
  },
});
