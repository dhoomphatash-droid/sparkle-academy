import { expect, test } from "@playwright/test";

test("title screen opens and Play responds, with no errors or outside requests", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("request", (r) => {
    if (!/^(http:\/\/localhost:4173|data:)/.test(r.url())) problems.push(`outside request: ${r.url()}`);
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sparkle Academy" })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("status")).toContainText("Come back soon");
  expect(problems).toEqual([]);
});

for (const [width, height] of [[1920, 1080], [1366, 768], [1024, 768], [800, 600]] as const) {
  test(`Play button fits in a ${width}x${height} window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Play" })).toBeInViewport({ ratio: 1 });
  });
}
