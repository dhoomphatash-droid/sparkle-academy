import { readFile } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

async function start(page: Page, change: object) {
  const save = JSON.parse(await readFile("tests/fixtures/save-v1-garden.json", "utf8"));
  const garden = save.games["magic-garden"];
  garden.practice.facts = { "3x4": { level: 4, due: 0 } };
  garden.current = { rows: 3, columns: 4, missed: false };
  Object.assign(garden, change);
  await page.clock.install();
  await page.addInitScript((text) => {
    if (!localStorage.getItem("sparkle-academy-save")) localStorage.setItem("sparkle-academy-save", text);
  }, JSON.stringify(save));
  await page.goto("/");
}
const history = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games["magic-garden"].history);
async function openProgress(page: Page) {
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await page.getByRole("button", { name: "See progress" }).click();
}
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

test("time is recorded per question, without time away, and shown to parents", async ({ page }) => {
  await start(page, {});
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".choice")).toHaveCount(4);
  await page.clock.fastForward(10_000);
  await hide(page, true);
  await page.clock.fastForward(60_000);
  await hide(page, false);
  await page.clock.fastForward(5_000);
  await page.locator('.choice:not([data-answer="12"])').first().click();
  await page.clock.fastForward(5_000);
  await page.locator('.choice[data-answer="12"]').click();
  const [answer] = await history(page);
  expect(answer).toMatchObject({ rows: 3, columns: 4, step: "remember", firstTime: false });
  // Real time also passes between steps, so allow a little.
  expect(answer.seconds).toBeGreaterThanOrEqual(20);
  expect(answer.seconds).toBeLessThan(35);

  await page.getByRole("button", { name: "Back to the castle" }).click();
  await openProgress(page);
  const row = page.getByRole("row", { name: /^3 × 4/ });
  await expect(row).toContainText("0 of 1");
  await expect(row).toContainText(/[23]\d s/);
});

test("parents can sort, choose the period and save a spreadsheet", async ({ page }) => {
  const now = Date.now();
  const at = (rows: number, columns: number, seconds: number, firstTime: boolean, daysAgo: number) =>
    ({ rows, columns, step: "remember", seconds, firstTime, at: now - daysAgo * 86_400_000 });
  await start(page, { history: [at(2, 5, 40, true, 30), at(3, 4, 20, true, 1), at(2, 10, 4, false, 1)] });
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Back to the castle" }).click();
  await openProgress(page);
  const first = page.locator("table").first().locator("tbody tr").first();
  await expect(first).toContainText("3 × 4");
  await page.getByRole("button", { name: "All answers", exact: true }).click();
  await expect(first).toContainText("2 × 5");
  await page.getByRole("button", { name: "Most missed" }).click();
  await expect(first).toContainText("2 × 10");
  await expect(page.getByRole("button", { name: "Most missed" })).toBeFocused();
  await page.getByRole("button", { name: "Latest answers" }).click();
  await expect(first).toContainText("Remember it");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /spreadsheet/ }).click()]);
  expect(file.suggestedFilename()).toMatch(/^sparkle-academy-answers-.*\.csv$/);
  expect((await readFile((await file.path())!, "utf8")).trim().split("\r\n")).toHaveLength(4);
});

test("before any answers, the page says so and fits a small window", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await start(page, {});
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Back to the castle" }).click();
  await openProgress(page);
  await expect(page.getByText("Nothing to show yet.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(800);
});
