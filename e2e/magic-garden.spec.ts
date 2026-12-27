import { readFile } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

/** Opens the published game from a save, with one question on screen. */
async function openAt(page: Page, rows: number, columns: number, level?: number, change = {}, sum = `${rows} × ${columns} = ?`) {
  const save = JSON.parse(await readFile("tests/fixtures/save-v1-garden.json", "utf8"));
  const garden = save.games["magic-garden"];
  garden.practice.facts = level ? { [`${rows}x${columns}`]: { level, due: 0 } } : {};
  garden.current = { rows, columns, missed: false };
  Object.assign(garden, change);
  await page.addInitScript((text) => {
    if (!localStorage.getItem("sparkle-academy-save")) localStorage.setItem("sparkle-academy-save", text);
  }, JSON.stringify(save));
  await page.goto("/");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".sum")).toHaveText(sum);
}
const choice = (page: Page, n: number) => page.locator(`.choice[data-answer="${n}"]`);
const wrongChoice = (page: Page, answer: number) => page.locator(`.choice:enabled:not([data-answer="${answer}"])`).first();
/** Works out the sum on screen, whichever number is missing. */
async function solve(page: Page) {
  const text = (await page.locator(".sum").textContent())!;
  const [a, b] = text.match(/\d+/g)!.map(Number) as [number, number];
  return text.trim().startsWith("?") ? { answer: b / a, total: b } : { answer: a * b, total: a * b };
}
const type = async (page: Page, n: number) => {
  for (const digit of String(n)) await page.locator(`.pad [data-key="${digit}"]`).click();
  await page.locator(".pad .ok").click();
};
/** Answers the sum on screen, by choosing or on the number pad. */
async function answerIt(page: Page) {
  const { answer, total } = await solve(page);
  if (await page.locator(".pad").count()) await type(page, answer);
  else await choice(page, answer).click();
  return total;
}
const totals = (page: Page) => page.locator(".plot text").allTextContents();
const savedFact = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games["magic-garden"].practice.facts[k], key);

test("see it: a friend plants the rows she picks, and one hides a golden flower", async ({ page }) => {
  const golden = () => page.locator(".golden").count();
  await openAt(page, 3, 4, undefined, { friends: ["clover"] });
  await expect(page.getByRole("status")).toHaveText("Let’s plant 3 rows of 4! Where is the golden flower?");
  await expect(page.locator(".choice")).toHaveCount(0);
  expect(await golden()).toBe(0);
  // Any order: the last row first, then clicking it again does nothing.
  await page.locator('.bed[data-row="2"]').click();
  await page.locator('.bed[data-row="2"]').click();
  await expect(page.getByRole("img", { name: "1 of 3 rows planted" })).toBeVisible();
  await expect(page.locator('.bed[data-row="0"].empty')).toBeVisible();
  await page.getByRole("button", { name: "Go, Clover!" }).click();
  await page.getByRole("button", { name: "Go, Clover!" }).click();
  await expect(page.getByRole("status")).toContainText("How many flowers altogether?");
  await expect(page.locator(".planted")).toHaveCount(12);
  expect(await golden()).toBe(1);
  await choice(page, 12).click();
  await expect(page.getByRole("status")).toContainText("3 rows of 4 makes 12.");
  await expect(page.locator(".sum")).toHaveText("3 × 4 = 12");
  await expect(page.locator(".helper")).toHaveCount(0);
  expect(await savedFact(page, "3x4")).toMatchObject({ level: 2 });
  await page.getByRole("button", { name: "Change garden" }).click();
  await expect(page.locator(".friend-count")).toHaveText("Friends found: 1 of 16 · Golden flowers: 1");
});

test("count it: running totals stop before the answer", async ({ page }) => {
  await openAt(page, 3, 4, 2);
  expect(await totals(page)).toEqual(["4", "8", "?"]);
  await choice(page, 12).click();
  expect(await totals(page)).toEqual(["4", "8", "12"]);
});

test("remember it: a wrong answer shows the picture and allows another try", async ({ page }) => {
  await openAt(page, 3, 4, 3);
  await expect(page.locator(".plot")).toHaveCount(0);
  await wrongChoice(page, 12).click();
  expect(await totals(page)).toEqual(["4", "8", "?"]);
  await wrongChoice(page, 12).click();
  expect(await totals(page)).toEqual(["4", "8", "12"]);
  await choice(page, 12).click();
  await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
  // Reached on a later try, so it goes back for more practice.
  expect(await savedFact(page, "3x4")).toMatchObject({ level: 2 });
});

test("missing number: a wrong answer shows the rows to count, and the total is grown", async ({ page }) => {
  const facts = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map((rows) => [`${rows}x5`, { level: 5, due: 0, proven: true }]));
  const practice = { answered: 20, missesInARow: 0, last: null, facts };
  await openAt(page, 7, 5, 3, { practice }, "? × 5 = 35");
  await expect(page.getByRole("status")).toHaveText("How many rows of 5 make 35?");
  await expect(page.locator(".choice")).toHaveCount(4);
  await wrongChoice(page, 7).click();
  await expect(page.locator(".plot")).toBeVisible();
  await expect(page.locator(".sum")).toHaveText("? × 5 = 35");
  await choice(page, 7).click();
  await expect(page.locator(".sum")).toHaveText("7 × 5 = 35");
  await expect(page.getByRole("status")).toContainText("7 rows of 5 makes 35.");
  expect(await savedFact(page, "7x5")).toMatchObject({ level: 3 });
});

for (const [width, height, done] of [[1366, 650, 2], [800, 600, 2], [800, 600, 3]] as const) {
  test(`four ${done % 2 ? "balloons" : "choices"} and Next fit a ${width}x${height} window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAt(page, 10, 10, 3, { done });
    await choice(page, 100).click();
    const buttons = await page.locator(".choice, .onward button").all();
    expect(buttons).toHaveLength(5);
    for (const button of buttons) await expect(button).toBeInViewport({ ratio: 1 });
    const boxes = await Promise.all(buttons.map((button) => button.boundingBox()));
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.x).toBeGreaterThanOrEqual(boxes[i - 1]!.x + boxes[i - 1]!.width);
  });
}

test("closing after a miss returns to the same question and still counts the miss", async ({ page }) => {
  await openAt(page, 6, 7, 3);
  await wrongChoice(page, 42).click();
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".sum")).toHaveText("6 × 7 = ?");
  await choice(page, 42).click();
  expect(await savedFact(page, "6x7")).toMatchObject({ level: 2 });
});

test("quick extra clicks can't answer or skip a question", async ({ page }) => {
  await openAt(page, 2, 3);
  const plant = (await page.getByRole("button", { name: /^Go, / }).boundingBox())!;
  for (let i = 0; i < 6; i++) await page.mouse.click(plant.x + plant.width / 2, plant.y + plant.height / 2);
  await expect(page.locator(".choice:enabled")).toHaveCount(3);
  await choice(page, 6).dblclick();
  await expect(page.locator(".sum")).toHaveText("2 × 3 = 6");
});

test("a new player grows a whole garden, then starts another", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  await page.goto("/");
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Let’s go!" }).click();
  await page.getByRole("button", { name: "Magic Garden" }).click();
  await expect(page.getByRole("button", { name: /^Butterfly Meadow/ })).toBeEnabled();
  await expect(page.getByRole("button", { name: /^Unicorn Glade/ })).toBeDisabled();
  await page.getByRole("button", { name: "Rose Garden × 2" }).click();

  const shows = new Set<string>();
  let flowers = 0;
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("img", { name: `${i} of 10 done` })).toBeVisible();
    flowers += await answerIt(page);
    shows.add((await page.locator(".party").getAttribute("data-kind"))!);
    await page.getByRole("button", { name: "Next" }).click();
    if (i === 2 || i === 6) {
      await page.getByRole("button", { name: "Look in the flowers" }).click();
      await expect(page.getByRole("status")).toHaveText(i === 2 ? "You found Starlight the unicorn!" : "You found Clover the bunny!");
      await page.getByRole("button", { name: "Keep growing" }).click();
    }
  }
  expect(shows.size).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole("heading", { name: "Your garden is in bloom!" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(`You grew ${flowers} flowers.`);
  await page.getByRole("button", { name: "Grow another garden" }).click();
  await expect(page.getByRole("img", { name: "2 of 16 friends met" })).toBeVisible();
  expect(problems).toEqual([]);
});

for (const [width, height] of [[1920, 1080], [1366, 650], [1024, 768], [800, 600]] as const) {
  test(`the biggest garden fits a ${width}x${height} window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAt(page, 10, 10, 2);
    for (const part of [".speech", ".buds", ".sum", ".plot", ".choices"]) {
      await expect(page.locator(part)).toBeInViewport({ ratio: 0.99 });
    }
    // Flowers must stay big enough to count.
    const flower = await page.locator(".plot rect").first().boundingBox();
    expect(flower!.height).toBeGreaterThan(18);
    await choice(page, 100).click();
    await expect(page.getByRole("button", { name: "Next" })).toBeInViewport({ ratio: 1 });
  });
}

test("a hidden visitor waits, even if the game closes first", async ({ page }) => {
  await openAt(page, 3, 4, 3, { done: 6, friends: ["starlight"] });
  await choice(page, 12).click();
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: "Look in the flowers" }).click();
  await expect(page.getByRole("status")).toHaveText("You found Clover the bunny!");
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("img", { name: "7 of 10 done" })).toBeVisible();
});

test("three right in a row earns big fireworks, and celebrations never block play", async ({ page }) => {
  await openAt(page, 3, 4, 3, { done: 3 });
  for (let i = 0; i < 3; i++) {
    await answerIt(page);
    if (i === 2) {
      await expect(page.getByRole("status")).toContainText("Wow, 3 in a row!");
      await expect(page.locator(".party")).toHaveAttribute("data-kind", "fireworks");
    }
    // Clicked straight away, while the celebration is still playing.
    await page.getByRole("button", { name: "Next" }).click();
  }
  await expect(page.locator(".party")).toHaveCount(0);
});

test("with reduced motion, celebrations stay still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAt(page, 3, 4, 3);
  await choice(page, 12).click();
  await expect(page.locator(".thumb.still")).toBeVisible();
  await expect(page.locator(".piece")).toHaveCount(0);
  await expect(page.locator(".party")).toHaveCount(0);
});

test("the speaker turns sound off and on, and the volume is remembered", async ({ page }) => {
  await openAt(page, 3, 4, 3);
  const speaker = page.getByRole("button", { name: "Sound" });
  const volume = page.getByRole("slider", { name: "Volume" });
  await expect(volume).toHaveValue("50");
  await volume.fill("80");
  await speaker.click();
  await expect(volume).toHaveValue("0");
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(speaker).toHaveAttribute("aria-pressed", "false");
  await speaker.click();
  await expect(speaker).toHaveAttribute("aria-pressed", "true");
  await expect(volume).toHaveValue("80");
  // Sliding to nothing is the same as off, and sliding back up turns sound on.
  await volume.fill("0");
  await expect(speaker).toHaveAttribute("aria-pressed", "false");
  await volume.fill("20");
  await expect(speaker).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(volume).toBeInViewport({ ratio: 1 });
});

for (const [width, height] of [[1920, 1080], [1366, 650], [800, 600]] as const) {
  test(`choosing, visiting and finishing fit a ${width}x${height} window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = (selector: string) => expect(page.locator(selector).last()).toBeInViewport({ ratio: 0.99 });
    const friends = ["starlight", "clover", "ruby", "dewdrop"];
    await openAt(page, 3, 4, 3, { done: 6, friends });
    await choice(page, 12).click();
    await page.getByRole("button", { name: "Next" }).click();
    await fits("h2");
    await page.locator(".hiding").click();
    await fits(".revealed");
    await fits(".onward button");
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem("sparkle-academy-save")!);
      Object.assign(save.games["magic-garden"], { done: 10, current: null });
      localStorage.setItem("sparkle-academy-save", JSON.stringify(save));
    });
    await page.reload();
    await page.getByRole("button", { name: "Play" }).click();
    await fits(".guests");
    await fits(".finished h2");
    await fits(".finished .big-button");
    await page.getByRole("button", { name: "Grow another garden" }).click();
    await fits(".map h2");
    await fits(".level");
    await fits(".friend-count");
  });
}

test("a garden chosen by mistake can be changed without losing flowers", async ({ page }) => {
  await openAt(page, 3, 4, 3, { done: 4, flowers: 50, level: 1 });
  await wrongChoice(page, 12).click();
  await page.getByRole("button", { name: "Change garden" }).click();
  await expect(page.getByRole("heading", { name: "Pick a garden. You keep your flowers!" })).toBeVisible();
  expect(await savedFact(page, "3x4")).toMatchObject({ level: 2 });
  // Closing the game here comes back to the choice.
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await page.getByRole("button", { name: /^Rose Garden/ }).click();
  await expect(page.getByRole("img", { name: "4 of 10 done" })).toBeVisible();
  await expect(page.locator(".garden.level-0")).toBeVisible();
  await answerIt(page);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games["magic-garden"]),
  ).toMatchObject({ done: 5, level: 0 });
});

for (const [width, height] of [[1366, 650], [800, 600]] as const) {
  for (const level of [2, 4]) {
    test(`Change garden stays clear of the sum at ${width}x${height}, ${level === 2 ? "with" : "without"} the picture`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openAt(page, 10, 10, level);
      const change = (await page.getByRole("button", { name: "Change garden" }).boundingBox())!;
      const [sum, speech, plot] = await Promise.all(
        [".sum", ".speech", ".plot"].map(async (s) => ((await page.locator(s).count()) ? page.locator(s).boundingBox() : null)),
      );
      // Measure the digits: the box is wider than the text, and the font has empty space above them.
      const text = await page.locator(".sum").evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const { x, y, height } = range.getBoundingClientRect();
        return { x, y: y + height / 2 - parseFloat(getComputedStyle(el).fontSize) * 0.45 };
      });
      expect(sum).not.toBeNull();
      expect(change.x + change.width < text.x || change.y + change.height <= text.y).toBe(true);
      expect(change.y + change.height).toBeLessThanOrEqual(speech!.y);
      if (plot) expect(change.y + change.height).toBeLessThanOrEqual(plot.y);
    });
  }
}

test("a closed garden says what opens it, and so does the finish screen", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  const star = { level: 5, due: 90, proven: true };
  const facts = { "3x4": { level: 4, due: 0 }, "2x3": star, "3x3": star };
  const practice = { answered: 30, missesInARow: 0, last: null, facts };
  await openAt(page, 3, 4, 4, { practice, level: 1, done: 9 });
  await type(page, 12);
  await expect(page.getByRole("status")).toContainText("You won a golden star!");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Win 2 more golden stars to open Unicorn Glade!")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".finished .big-button")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Grow another garden" }).click();
  await expect(page.locator(".level").nth(1)).toContainText("3 of 20");
  await expect(page.locator(".level").nth(2)).toContainText(/Win 5 golden stars in Butterfly Meadow\s+3 of 5/);
  await expect(page.locator(".level").nth(3)).toContainText("Open Unicorn Glade first");
  await expect(page.locator(".friend-count")).toBeInViewport({ ratio: 1 });
});

test("number pad: rub out, keys, a wrong answer, then the right one", async ({ page }) => {
  await openAt(page, 3, 4, 4);
  await expect(page.getByRole("status")).toHaveText("For a golden star: how much is 3 rows of 4?");
  await expect(page.locator(".choice")).toHaveCount(0);
  await page.locator('.pad [data-key="1"]').click();
  await page.locator('.pad [data-key="5"]').click();
  await expect(page.locator(".sum")).toHaveText("3 × 4 = 15");
  await page.getByRole("button", { name: "Rub out" }).click();
  await page.keyboard.press("4");
  await expect(page.locator(".sum")).toHaveText("3 × 4 = 14");
  await page.keyboard.press("Enter");
  await expect(page.locator(".sum")).toHaveText("3 × 4 = ?");
  expect(await totals(page)).toEqual(["4", "8", "?"]);
  // Everything waits while she looks at the rows.
  await expect(page.locator(".pad .ok")).toBeDisabled();
  await page.keyboard.press("9");
  await expect(page.locator(".sum")).toHaveText("3 × 4 = ?");
  await type(page, 12);
  await expect(page.getByRole("status")).toContainText("You kept trying!");
  await expect(page.locator(".pad button")).toHaveCount(0);
  expect(await savedFact(page, "3x4")).toEqual({ level: 2, due: expect.any(Number) });
});

test("a double click on OK doesn't skip the celebration", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openAt(page, 3, 4, 4);
  await page.locator('.pad [data-key="1"]').click();
  await page.locator('.pad [data-key="2"]').click();
  await page.locator(".pad .ok").dblclick();
  await expect(page.locator(".sum")).toHaveText("3 × 4 = 12");
  await expect(page.getByRole("button", { name: "Next" })).toBeEnabled();
});

test("Show me gives the rows, keeps the flower and isn't a miss, even after closing", async ({ page }) => {
  await openAt(page, 3, 4, 3, { done: 2 });
  await page.getByRole("button", { name: "Show me" }).click();
  expect(await totals(page)).toEqual(["4", "8", "12"]);
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await choice(page, 12).click();
  await expect(page.getByRole("status")).toContainText("Asking is clever!");
  await expect(page.getByRole("button", { name: "Show me" })).toHaveCount(0);
  const garden = await page.evaluate(() => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games["magic-garden"]);
  expect(garden).toMatchObject({ done: 3, practice: { missesInARow: 0, facts: { "3x4": { level: 2 } } } });
  expect(garden.history.at(-1)).toMatchObject({ firstTime: false, helped: true });
});

test("after a wrong choice, the others wait, and a very quick one is noted for parents", async ({ page }) => {
  await openAt(page, 3, 4, 3);
  await wrongChoice(page, 12).click();
  await expect(page.locator(".choice:enabled")).toHaveCount(0);
  await expect(page.locator(".choice:enabled")).toHaveCount(3);
  await choice(page, 12).click();
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games["magic-garden"].history);
  expect(history.at(-1)).toMatchObject({ rushed: true });
});

for (const [width, height] of [[1920, 1080], [1366, 650], [800, 600]] as const) {
  test(`the number pad fits a ${width}x${height} window, with and without the picture`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAt(page, 10, 10, 4);
    const fits = async () => {
      for (const part of await page.locator(".pad button, .change, .sum, .speech").all()) {
        await expect(part).toBeInViewport({ ratio: 0.99 });
      }
    };
    await fits();
    await expect(page.locator(".help")).toBeInViewport({ ratio: 1 });
    await type(page, 90);
    await expect(page.locator(".plot")).toBeInViewport({ ratio: 0.99 });
    await fits();
  });
}

for (const [width, height] of [[1366, 650], [800, 600]] as const) {
  test(`news about an answer pops up just above the buttons at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAt(page, 10, 10, 3);
    const speech = page.locator(".speech");
    const nearButtons = async () => {
      await expect(speech).toBeInViewport({ ratio: 0.99 });
      const [box, actions, plot] = await Promise.all([".speech", ".actions", ".plot"].map((s) => page.locator(s).boundingBox()));
      const gap = actions!.y - (box!.y + box!.height);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThan(40);
      expect(plot!.y + plot!.height).toBeLessThanOrEqual(box!.y);
      expect(Math.abs(box!.x + box!.width / 2 - width / 2)).toBeLessThan(70);
    };
    await wrongChoice(page, 100).click();
    await expect(speech).toHaveClass(/hint/);
    await page.waitForTimeout(600); // The pop has finished
    await nearButtons();
    await choice(page, 100).click();
    await expect(speech).toHaveClass(/good/);
    await expect(speech).toHaveText("You kept trying! 10 rows of 10 makes 100.");
    await page.waitForTimeout(600);
    await nearButtons();
  });
}
