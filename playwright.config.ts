import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  workers: 6,
  timeout: 60_000,
  outputDir: "node_modules/.cache/playwright",
  use: { baseURL: "http://localhost:4188", channel: "chrome", trace: "off", serviceWorkers: "block", actionTimeout: 8_000, launchOptions: { timeout: 15_000 } },
  webServer: { command: "npx vite preview --port 4188 --strictPort", url: "http://localhost:4188", reuseExistingServer: false },
  projects: [
    { name: "laptop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
});
