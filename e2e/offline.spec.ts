import { expect, test } from "@playwright/test";

test("the game still opens without internet after the first visit", async ({ page, context, browserName }) => {
  // Playwright can only simulate being offline for service workers in Chromium.
  test.skip(browserName !== "chromium");
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sparkle Academy" })).toBeVisible();
});
