import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));

test("first visit reaches the castle, with no errors or outside requests", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("request", (r) => {
    if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(r.url())) problems.push(`outside request: ${r.url()}`);
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sparkle Academy" })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("radio", { name: "Curly hair" }).check({ force: true });
  await page.getByRole("button", { name: "Luna" }).click();
  await page.getByRole("button", { name: "Let’s go!" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Luna!" })).toBeVisible();

  // The published game lists real games only.
  await expect(page.getByRole("navigation", { name: "Games" }).getByRole("button")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Magic Garden" })).toBeVisible();
  expect(problems).toEqual([]);
});

for (const [width, height] of [[1920, 1080], [1366, 768], [1366, 650], [1024, 768], [800, 600]] as const) {
  test(`every screen fits a ${width}x${height} window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const fits = (name: string) => expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
    await fits("Play");
    await page.getByRole("button", { name: "Play" }).click();
    await fits("Let’s go!");
    await page.getByRole("button", { name: "Let’s go!" }).click();
    await fits("Magic Garden");
    await page.getByRole("button", { name: "Grown-ups" }).click();
    await fits("Save to a file");
    await fits("Back");
    await fits("See progress and times");
    await expect(page.getByText(`Version ${version}`)).toBeVisible();
  });
}
