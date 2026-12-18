import { defineConfig, devices } from "@playwright/test";

// Browser tests for the built site. They run against `vite preview`, so build first
// (`npm run build`), or let the web server below build it for you.
//
//   npm run test:e2e                 smoke tests, no network needed
//   SAYSIX_LIVE=1 npm run test:e2e   also pays 5 XLM for real on Stellar testnet
//   E2E_BASE_URL=https://saysix.vercel.app npm run test:e2e   tests a deployed site instead
//
// Set PW_CHROMIUM_PATH to use a Chromium you already have instead of the one
// `npx playwright install chromium` downloads.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const remoteBaseURL = process.env.E2E_BASE_URL || undefined;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: remoteBaseURL ?? "http://localhost:4173",
    launchOptions: { executablePath },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] }, testIgnore: /live(-usdc|-passkey)?\.spec/ },
  ],
  webServer: remoteBaseURL
    ? undefined
    : {
        command: "npm run build && npx vite preview --port 4173 --strictPort",
        url: "http://localhost:4173",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
