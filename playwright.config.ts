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
  // Tests run against production builds, so build first (see "check" in package.json).
  webServer: [
    { port: 4173, outDir: "dist" }, // The published game
    { port: 4174, outDir: "dist-e2e" }, // The same, plus two tiny test games
  ].map(({ port, outDir }) => ({
    // Two servers for one project is intended here, hence --bypass-lock.
    command: `npm run preview -- --port ${port} --strictPort --bypass-lock --outDir ${outDir}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  })),
});
