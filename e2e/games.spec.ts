import { readFile } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

// The build with two test games in the menu. They stand in for real ones.
test.use({ baseURL: "http://localhost:4174" });

async function begin(page: Page, name = "Luna") {
  await page.goto("/");
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: "Let’s go!" }).click();
}
const open = (page: Page, game: string) => page.getByRole("button", { name: game }).click();
const castle = (page: Page) => page.getByRole("button", { name: "Back to the castle" }).click();
const stars = (page: Page) => expect(page.getByTestId("stars"));
async function addStars(page: Page, count: number) {
  for (let i = 0; i < count; i++) await page.getByRole("button", { name: "Add a star" }).click();
}
async function saveFile(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Grown-ups" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save to a file" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^sparkle-academy-\d{4}-\d{2}-\d{2}\.json$/);
  return readFile(await download.path(), "utf8");
}
const chooseFile = (page: Page, text: string) =>
  page.getByLabel("Save file").setInputFiles({ name: "save.json", mimeType: "application/json", buffer: Buffer.from(text) });

test("switching games keeps each one's progress separate", async ({ page }) => {
  await begin(page);
  await open(page, "Test Game One");
  await addStars(page, 2);
  await castle(page);
  await open(page, "Test Game Two");
  await stars(page).toHaveText("Stars: 0");
  await addStars(page, 1);
  await castle(page);
  await open(page, "Test Game One");
  await stars(page).toHaveText("Stars: 2");
  await castle(page);
  await open(page, "Test Game Two");
  await stars(page).toHaveText("Stars: 1");
});

test("reopening the page returns to the same game and progress", async ({ page }) => {
  await begin(page);
  await open(page, "Test Game Two");
  await addStars(page, 3);
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("heading", { name: "Test Game Two" })).toBeVisible();
  await stars(page).toHaveText("Stars: 3");
});

test("a save file restores everything in a different browser", async ({ page, browser }) => {
  await begin(page);
  await open(page, "Test Game One");
  await addStars(page, 2);
  await castle(page);
  const text = await saveFile(page);

  const elsewhere = await (await browser.newContext({ baseURL: "http://localhost:4174" })).newPage();
  await elsewhere.goto("/");
  await elsewhere.getByRole("button", { name: "Play" }).click();
  await elsewhere.getByRole("button", { name: "I have a save file" }).click();
  await chooseFile(elsewhere, text);
  await expect(elsewhere.getByRole("heading", { name: "Hello, Luna!" })).toBeVisible();
  await open(elsewhere, "Test Game One");
  await stars(elsewhere).toHaveText("Stars: 2");
  await elsewhere.context().close();
});

test("loading over existing progress asks first", async ({ page }) => {
  const fixture = await readFile("tests/fixtures/save-v1.json", "utf8");
  await begin(page, "Fern");
  await page.getByRole("button", { name: "Grown-ups" }).click();

  await chooseFile(page, fixture);
  await expect(page.getByRole("dialog")).toContainText("Fern’s progress here will be replaced by Bluebell’s");
  await page.getByRole("button", { name: "Keep what’s here" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Fern!" })).toBeVisible();

  await page.getByRole("button", { name: "Grown-ups" }).click();
  await chooseFile(page, fixture);
  await page.getByRole("button", { name: "Load the file" }).click();
  // The file was saved during Test Game One, so play continues there.
  await expect(page.getByRole("heading", { name: "Test Game One" })).toBeVisible();
  await stars(page).toHaveText("Stars: 3");
});

test("bad files change nothing, and names from files stay plain text", async ({ page }) => {
  await begin(page);
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await chooseFile(page, "not a save");
  await expect(page.getByRole("status")).toContainText("nothing was changed");

  const save = JSON.parse(await readFile("tests/fixtures/save-v1.json", "utf8"));
  await chooseFile(page, JSON.stringify({ ...save, version: 99 }));
  await expect(page.getByRole("status")).toContainText("newer version");

  save.player.nickname = "<b>x</b>";
  save.currentGame = null;
  await chooseFile(page, JSON.stringify(save));
  await page.getByRole("button", { name: "Load the file" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello, <b>x</b>!");
});

test("a second tab cannot overwrite newer progress", async ({ page, context }) => {
  await begin(page);
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Play" }).click();
  await open(other, "Test Game One");
  await addStars(other, 2);
  // The first tab may restart more than once, so press Play whenever it is back at the title.
  await expect(async () => {
    const play = page.getByRole("button", { name: "Play" });
    if (await play.isVisible()) await play.click({ timeout: 1000 });
    await stars(page).toHaveText("Stars: 2", { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
});

for (const [when, act] of [
  ["when she comes back to it", (page: Page) => page.evaluate(() => void window.dispatchEvent(new Event("focus")))],
  ["before it saves", (page: Page) => addStars(page, 1)],
] as const) {
  test(`a tab that missed the news from another tab finds out ${when}`, async ({ page, context }) => {
    // Loses the browser's message that another tab saved.
    await page.addInitScript(() => window.addEventListener("storage", (event) => event.stopImmediatePropagation()));
    await begin(page);
    await open(page, "Test Game One");
    await addStars(page, 1);
    const other = await context.newPage();
    await other.goto("/");
    await other.getByRole("button", { name: "Play" }).click();
    await addStars(other, 2);
    await stars(other).toHaveText("Stars: 3");
    await stars(page).toHaveText("Stars: 1");

    await act(page);
    await page.getByRole("button", { name: "Play" }).click();
    await stars(page).toHaveText("Stars: 3");
    await stars(other).toHaveText("Stars: 3");
  });
}

test("changing the princess keeps progress", async ({ page }) => {
  await begin(page);
  await open(page, "Test Game One");
  await addStars(page, 1);
  await castle(page);
  await page.getByRole("button", { name: "Change my princess" }).click();
  await page.getByRole("textbox").fill("Ivy");
  await page.getByRole("button", { name: "Let’s go!" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Ivy!" })).toBeVisible();
  await open(page, "Test Game One");
  await stars(page).toHaveText("Stars: 1");
});

test("a game that isn't ready says so and doesn't open", async ({ page }) => {
  await begin(page);
  await open(page, "Sleeping Test Game");
  await expect(page.getByRole("status")).toContainText("still sleeping");
  await expect(page.getByRole("heading", { name: "Hello, Luna!" })).toBeVisible();
});

test("the example from the guide plays, remembers its question and has a parents' page", async ({ page }) => {
  await begin(page);
  await open(page, "Example Game");
  const sum = page.getByTestId("sum");
  for (let i = 0; i < 12; i++) {
    const first = await sum.textContent();
    if (i === 1) {
      await page.reload();
      await page.getByRole("button", { name: "Play" }).click();
      await expect(sum).toHaveText(first!);
    }
    const [left, columns, total] = first!.match(/\d+|\?/g)!;
    const answer = left === "?" ? Number(total) / Number(columns) : Number(left) * Number(columns);
    if (await page.locator(".pad").count()) {
      for (const digit of String(answer)) await page.locator(`.pad [data-key="${digit}"]`).click();
      await page.locator(".pad .ok").click();
    } else {
      await page.getByRole("button", { name: String(answer), exact: true }).click();
    }
    await expect(page.getByRole("status")).toContainText("makes");
    await page.getByRole("button", { name: "Next" }).click();
  }
  await castle(page);
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await page.getByRole("button", { name: "See progress and times" }).click();
  await expect(page.getByRole("heading", { name: "Example Game" })).toBeVisible();
  await expect(page.getByText("Right first time").first()).toBeVisible();
});
