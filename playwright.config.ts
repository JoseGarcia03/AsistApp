import { defineConfig } from "@playwright/test";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, ".env.test") });

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  expect: { timeout: 10000 },
  webServer: {
    command: "pnpm dev",
    port: 3000,
    reuseExistingServer: true,
    env: {
      DATABASE_URL: process.env.DATABASE_URL!,
      REGISTRATION_CODE: process.env.REGISTRATION_CODE!,
      BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET!,
    },
  },
  use: {
    baseURL: "http://localhost:3000",
    headless: false,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "superadmin",
      dependencies: ["setup"],
      testMatch: "**/superadmin/**/*.spec.ts",
      use: { storageState: "e2e/.auth/superadmin.json" },
    },
    {
      name: "public",
      testMatch: "**/public/**/*.spec.ts",
      use: { storageState: undefined },
    },
  ],
});
