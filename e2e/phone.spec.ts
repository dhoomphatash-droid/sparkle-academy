import { readFile } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

test.use({ hasTouch: true });

/** Opens a game partway through, on a phone. */
async function openAt(page: Page, game: string, change: object) {
  const save = JSON.parse(await readFile("tests/fixtures/save-v1-bakery-3.json", "utf8"));
  const garden = JSON.parse(await readFile("tests/fixtures/save-v1-garden.json", "utf8"));
  save.games["magic-garden"] = garden.games["magic-garden"];
  Object.assign(save.games[game], change);
  save.currentGame = game;
  await page.goto("/");
  await page.evaluate((text) => localStorage.setItem("sparkle-academy-save", text), JSON.stringify(save));
  await page.reload();
  await page.getByRole("button", { name: "Play" }).tap();
}

/** Everything matching is wholly on the screen, and buttons are big enough for a finger. */
async function fits(page: Page, selector: string) {
  const { width, height } = page.viewportSize()!;
  for (const item of await page.locator(selector).filter({ visible: true }).all()) {
    const box = (await item.boundingBox())!;
    const what = `${selector}: ${await item.textContent()}`;
    expect(box.x, what).toBeGreaterThanOrEqual(-1);
    expect(box.y, what).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, what).toBeLessThanOrEqual(width + 1);
    expect(box.y + box.height, what).toBeLessThanOrEqual(height + 1);
    if (await item.evaluate((e) => e.tagName === "BUTTON")) expect(Math.min(box.width, box.height), what).toBeGreaterThanOrEqual(43);
  }
}

const order = (skill: number, a: number, b: number, rung: number, items = [4]) => ({
  open: true,
  special: false,
  current: { order: { skill, a, b, rung, kind: "climb" }, items, customer: 5, missed: false, helped: false },
});
const fact = (level: number) => ({
  level: 1,
  done: 3,
  current: { rows: 7, columns: 4, missed: false },
  practice: { answered: 9, missesInARow: 0, last: null, facts: { "7x4": { level, due: 0 } } },
});

for (const [width, height] of [[390, 664], [360, 560], [844, 340]] as const) {
  test.describe(`on a ${width} by ${height} phone`, () => {
    test.use({ viewport: { width, height } });
    const all = "button, .speech, .sum, .price, .picture svg, .plot";

    test("the Bakery can be played", async ({ page }) => {
      await openAt(page, "royal-bakery", order(1, 2, 7, 1, [3, 0]));
      await fits(page, all);
      await page.locator('[data-answer="9"]').tap();
      await fits(page, all);
      await page.getByRole("button", { name: "Next", exact: true }).tap();
      await expect(page.locator(".answer")).not.toHaveText("9");

      for (const [skill, a, b, rung] of [[0, 14, 0, 0], [4, 20, 18, 0], [7, 100, 6, 0], [5, 9, 10, 0], [7, 100, 64, 2], [8, 50, 5, 0]] as const) {
        await openAt(page, "royal-bakery", order(skill, a, b, rung));
        await fits(page, all);
        await page.getByRole("button", { name: "Help me" }).tap();
        await fits(page, all);
      }

      // Every coin stays in reach, even with plenty of them on the counter.
      await openAt(page, "royal-bakery", order(7, 100, 6, 0));
      for (let i = 0; i < 14; i++) await page.locator(`[data-coin="${i < 9 ? 10 : 1}"]`).tap();
      await page.getByRole("button", { name: "Give change" }).tap();
      await expect(page.getByRole("status")).toContainText("too much");
      await fits(page, `${all}, .tray svg, .reached`);
    });

    test("a cake can be decorated and the shop too", async ({ page }) => {
      await openAt(page, "royal-bakery", { open: true, special: true, current: null });
      await fits(page, "button, .speech, .canvas");
      await page.locator(".canvas").tap();
      await page.getByRole("button", { name: "All done!" }).tap();
      await expect(page.getByRole("status")).toContainText("Wow!");
      await fits(page, "button, .speech");

      await openAt(page, "royal-bakery", { open: false, special: false, current: null, coins: 900 });
      await fits(page, ".front-actions button");
      await page.getByRole("button", { name: "Decorate my shop" }).tap();
      await page.locator(".offer").last().tap();
      await fits(page, "button, .speech, .preview, .earned");
    });

    test("Magic Garden can be played", async ({ page }) => {
      for (const level of [1, 2, 3, 4]) {
        await openAt(page, "magic-garden", fact(level));
        await fits(page, all);
      }
      for (const key of ["2", "8", "ok"]) await page.locator(`[data-key="${key}"]`).tap();
      await fits(page, all);
      await openAt(page, "magic-garden", fact(3));
      await page.locator('[data-answer="28"]').tap();
      await fits(page, all);
      await page.getByRole("button", { name: "Next", exact: true }).tap();
      await expect(page.locator(".buds")).toHaveAttribute("aria-label", "4 of 10 done");
    });

    test("the castle and setup are in reach", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: "Play" }).tap();
      await fits(page, ".row button");
      await page.getByRole("button", { name: "Let’s go!" }).tap();
      await fits(page, "button, h1");
    });
  });
}
