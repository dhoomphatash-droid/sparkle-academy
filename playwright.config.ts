import { defineConfig, devices } from "@playwright/test";

const chromium = { name: "chromium", use: devices["Desktop Chrome"] };

export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4173" },
  // Claude's cloud sessions only have Chromium. GitHub also runs Safari's and Firefox's engines.
  projects: process.env.CI
    ? [
        chromium,
        { name: "webkit", use: devices["Desktop Safari"] },
        { name: "firefox", use: devices["Desktop Firefox"] },
      ]
    : [chromium],
  webServer: {
    // Tests run against the production build, so build first.
    command: "npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
