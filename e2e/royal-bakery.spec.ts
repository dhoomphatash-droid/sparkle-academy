import { readFile } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

interface Order { skill: number; a: number; b: number; rung: number }

/** Opens the Bakery from the sample save, which also holds Magic Garden progress. */
async function openAt(page: Page, order: Order | null, change = {}) {
  const save = JSON.parse(await readFile("tests/fixtures/save-v1-bakery.json", "utf8"));
  const bakery = save.games["royal-bakery"];
  if (order) {
    Object.assign(bakery.ladder, { skill: order.skill, rung: order.rung, again: [] });
    bakery.current = { order: { kind: "climb", ...order }, items: [1, 2, 6].includes(order.skill) ? [0, 3] : [0], customer: 0, missed: false, helped: false };
  }
  Object.assign(bakery, change);
  await page.addInitScript((text) => {
    if (!localStorage.getItem("sparkle-academy-save")) localStorage.setItem("sparkle-academy-save", text);
  }, JSON.stringify(save));
  await page.goto("/");
  await page.getByRole("button", { name: "Play" }).click();
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("sparkle-academy-save")!).games);
const status = (page: Page) => page.getByRole("status");
const help = (page: Page) => page.getByRole("button", { name: "Help me" });
const type = async (page: Page, n: number) => {
  for (const digit of String(n)) await page.locator(`.pad [data-key="${digit}"]`).click();
  await page.locator(".pad .ok").click();
};
const pay = async (page: Page, amount: number) => {
  for (const value of [10, 5, 1]) {
    for (; amount >= value; amount -= value) await page.locator(`[data-coin="${value}"]`).click();
  }
  await page.getByRole("button", { name: "Pay", exact: true }).click();
};

test("a new player starts by counting out coins", async ({ page }) => {
  await openAt(page, null, { ladder: { skill: 0, rung: 0, answered: 0, missesInARow: 0, again: [], last: null, stats: {} }, coins: 0, goods: 6, served: 0, today: 0, days: 0, open: false, current: null });
  await expect(page.getByRole("heading", { name: "Welcome to your shop!" })).toBeVisible();
  await page.getByRole("button", { name: "Open the shop" }).click();
  const price = Number(await page.locator(".price").textContent());
  await page.locator('[data-coin="1"]').click();
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(status(page)).toContainText(`We need ${price}. A few more!`);
  await page.getByRole("button", { name: "Take one back" }).click();
  await pay(page, price);
  await expect(status(page)).toContainText("You kept trying!");
  expect((await saved(page))["royal-bakery"].coins).toBe(price);
});

test("help with paying suggests one coin at a time", async ({ page }) => {
  await openAt(page, { skill: 0, a: 16, b: 0, rung: 2 });
  await help(page).click();
  await expect(status(page)).toContainText("a gold 10");
  await page.locator('[data-coin="10"]').click();
  await expect(status(page)).toContainText("6 more to go. Try a silver 5.");
  await page.locator('[data-coin="5"]').click();
  await page.locator('[data-coin="1"]').click();
  await expect(status(page)).toContainText("Now click Pay.");
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(status(page)).toContainText("Asking is clever!");
});

test("help with adding counts on through ten, and she finishes the sum herself", async ({ page }) => {
  await openAt(page, { skill: 2, a: 8, b: 5, rung: 1 });
  await expect(page.locator(".sum")).toHaveText("8 + 5 = ?");
  await expect(page.locator(".coin")).toHaveCount(0);
  await help(page).click();
  await expect(page.locator(".coin")).toHaveCount(13);
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(status(page)).toContainText("Start at 8.");
  const coins = page.locator(".coins");
  await coins.click();
  await coins.click();
  await expect(status(page)).toContainText("10! That’s a full row.");
  for (let i = 0; i < 3; i++) await coins.click();
  await expect(status(page)).toContainText("So how many altogether?");
  await page.locator('[data-answer="13"]').click();
  await expect(status(page)).toContainText("Asking is clever! 8 and 5 make 13.");
  const { ladder, coins: earned } = (await saved(page))["royal-bakery"];
  expect(earned).toBe(118 + 13);
  expect(ladder.again).toMatchObject([{ skill: 2, a: 8, b: 5 }]);
  expect(ladder.stats["add-20"].helped).toBe(1);
});

test("change is handed over from the cash drawer", async ({ page }) => {
  await openAt(page, { skill: 4, a: 20, b: 13, rung: 0 }, { coins: 50 });
  await expect(status(page)).toHaveText("The cupcake costs 13. Biscuit pays 20. Give the change!");
  const give = page.getByRole("button", { name: "Give change" });
  await give.click();
  await expect(status(page)).toContainText("from the drawer first");
  const coin = (value: number) => page.locator(`[data-coin="${value}"]`);
  await coin(5).click();
  // The total isn't given away until she needs it.
  await expect(page.locator(".reached")).toHaveCount(0);
  await give.click();
  await expect(status(page)).toHaveText("A bit more, please! 13 and 5 make 18, but Biscuit paid 20.");
  await expect(page.locator(".reached.now")).toHaveText("18");
  await coin(5).click();
  await give.click();
  await expect(status(page)).toContainText("Oh, that’s too much!");
  await page.getByRole("button", { name: "Take one back" }).click();
  await coin(1).click();
  await coin(1).click();
  await give.click();
  await expect(status(page)).toHaveText("You kept trying! 13 and 7 make 20.");
  await expect(page.locator(".sum")).toHaveText("20 − 13 = 7");
  expect((await saved(page))["royal-bakery"].coins).toBe(63);
});

test("any coins can make the change, and the fewest earn a little extra", async ({ page }) => {
  await openAt(page, { skill: 3, a: 10, b: 4, rung: 0 }, { coins: 50 });
  for (let i = 0; i < 6; i++) await page.locator('[data-coin="1"]').click();
  await page.getByRole("button", { name: "Give change" }).click();
  await expect(status(page)).toContainText("4 and 6 make 10.");
  expect((await saved(page))["royal-bakery"].coins).toBe(54);

  await page.evaluate(() => localStorage.clear());
  await openAt(page, { skill: 3, a: 10, b: 4, rung: 0 }, { coins: 50 });
  // Dragged over: each lands once.
  for (const value of [5, 1]) {
    await page.locator(`[data-coin="${value}"]`).hover();
    await page.mouse.down();
    await page.locator(".tray").hover();
    await page.mouse.up();
  }
  await expect(page.locator(".tray svg")).toHaveCount(2);
  await page.getByRole("button", { name: "Give change" }).click();
  await expect(status(page)).toContainText("2 extra for you.");
  expect((await saved(page))["royal-bakery"].coins).toBe(56);
});

test("help with the cash drawer counts up from the price", async ({ page }) => {
  await openAt(page, { skill: 7, a: 100, b: 48, rung: 0 });
  await help(page).click();
  await expect(status(page)).toHaveText("Start at 48. Count up to 50. Try a bronze 1.");
  await page.locator('[data-coin="1"]').click();
  await page.locator('[data-coin="1"]').click();
  await expect(status(page)).toHaveText("50 so far. Count up to 100. Try a ruby 50.");
  await page.locator('[data-coin="50"]').click();
  await expect(status(page)).toContainText("Now click Give change.");
  await page.getByRole("button", { name: "Give change" }).click();
  await expect(status(page)).toContainText("Asking is clever!");
});

test("help with change counts up from the bill", async ({ page }) => {
  await openAt(page, { skill: 3, a: 10, b: 7, rung: 2 });
  await expect(status(page)).toHaveText("The cupcake costs 7. Biscuit pays 10. How much change?");
  await help(page).click();
  await expect(status(page)).toContainText("Biscuit gave 10. The shop keeps 7.");
  await page.getByRole("button", { name: "Next step" }).click();
  for (let i = 0; i < 3; i++) await page.locator(".coins").click();
  await expect(status(page)).toContainText("How many coins did you count?");
  await type(page, 3);
  await expect(status(page)).toContainText("10 take away 7 leaves 3.");
});

/** Clicks through Help me to the end of the counting. */
async function countAll(page: Page, clicks: number) {
  await help(page).click();
  await page.getByRole("button", { name: "Next step" }).click();
  for (let i = 0; i < clicks; i++) await page.locator(".coins").click();
}

test("help with multiplying counts in groups", async ({ page }) => {
  await openAt(page, { skill: 5, a: 4, b: 3, rung: 1 });
  await expect(status(page)).toHaveText("Biscuit wants 4 cupcakes. They cost 3 each. How much altogether?");
  await expect(page.locator(".sum")).toHaveText("4 × 3 = ?");
  await expect(page.locator(".bunch svg")).toHaveCount(4);
  for (const cake of await page.locator(".bunch svg").all()) expect((await cake.boundingBox())!.width).toBeGreaterThan(40);
  await countAll(page, 4);
  await expect(page.locator(".group.done text").last()).toHaveText("12");
  await page.locator('[data-answer="12"]').click();
  await expect(status(page)).toContainText("4 times 3 makes 12.");
});

test("help with big sums counts on in tens, then ones", async ({ page }) => {
  await openAt(page, { skill: 6, a: 36, b: 25, rung: 2 });
  await countAll(page, 2);
  await expect(status(page)).toContainText("56 Keep going!");
  for (let i = 0; i < 5; i++) await page.locator(".coins").click();
  await expect(status(page)).toContainText("61! So how many altogether?");
  await type(page, 61);
  await expect(status(page)).toContainText("36 and 25 make 61.");
});

test("help with change from 100 counts up to the next ten first", async ({ page }) => {
  await openAt(page, { skill: 7, a: 100, b: 64, rung: 2 });
  await countAll(page, 6);
  await expect(status(page)).toContainText("70 Keep going!");
  for (let i = 0; i < 3; i++) await page.locator(".coins").click();
  await expect(status(page)).toContainText("You counted 3 tens and 6 ones. How much is that?");
  await type(page, 36);
  await expect(status(page)).toContainText("100 take away 64 leaves 36.");
});

test("help with sharing puts one in every box each time", async ({ page }) => {
  await openAt(page, { skill: 8, a: 12, b: 3, rung: 1 });
  await help(page).click();
  await expect(page.locator(".shared")).toHaveCount(0);
  await page.getByRole("button", { name: "Next step" }).click();
  await page.locator(".coins").click();
  await expect(status(page)).toContainText("1 in each box. 9 left to share.");
  for (let i = 0; i < 3; i++) await page.locator(".coins").click();
  await expect(page.locator(".shared")).toHaveCount(12);
  await page.locator('[data-answer="4"]').click();
  await expect(status(page)).toContainText("12 shared between 3 is 4 each.");
});

test("decorations can be dragged onto a special order", async ({ page }) => {
  await openAt(page, null, { open: true, special: true });
  await page.getByRole("button", { name: "heart" }).or(page.getByRole("button", { name: "tulip" })).hover();
  await page.mouse.down();
  await page.locator(".canvas").hover();
  await page.mouse.up();
  await expect(page.locator(".added > g")).toHaveCount(1);
});

test("a special order can be made any way she likes, and waits if she leaves", async ({ page }) => {
  await openAt(page, { skill: 5, a: 4, b: 3, rung: 1 }, { served: 5, days: 1 });
  await page.locator('[data-answer="12"]').click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(status(page)).toContainText("bouquet");
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  // Finishing too soon explains what to do, and a faint flower shows where.
  const place = "Now choose a spot in the bouquet for it!";
  await page.getByRole("button", { name: "All done!" }).click();
  await expect(status(page)).toHaveText(place);
  await expect(page.locator(".ghost g")).not.toHaveCount(0);
  await page.getByRole("button", { name: "sunflower" }).click();
  await expect(status(page)).toHaveText(place);
  const canvas = page.locator(".canvas");
  await canvas.click();
  await expect(status(page)).toContainText("press All done!");
  await expect(page.locator(".ghost g")).toHaveCount(0);
  await canvas.click({ position: { x: 5, y: 5 } });
  await expect(page.locator(".added > g")).toHaveCount(2);
  await page.getByRole("button", { name: "Take one off" }).click();
  await expect(page.locator(".added > g")).toHaveCount(1);
  await page.getByRole("button", { name: "All done!" }).click();
  await expect(status(page)).toContainText("loves your bouquet!");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".counter")).toBeVisible();
  expect((await saved(page))["royal-bakery"]).toMatchObject({ served: 6, special: false });
});

test("a wrong answer shows the coins and pauses, and two offer help", async ({ page }) => {
  await openAt(page, { skill: 4, a: 20, b: 13, rung: 1 });
  const wrong = page.locator('.choice:enabled:not([data-answer="7"])').first();
  await wrong.click();
  await expect(status(page)).toContainText("Not quite.");
  await expect(page.locator(".coin")).toHaveCount(20);
  await expect(page.locator(".choice:enabled")).toHaveCount(0);
  await expect(page.locator(".choice:enabled")).toHaveCount(3);
  await wrong.click();
  await expect(status(page)).toContainText("Shall we do it together?");
  await page.locator('[data-answer="7"]').click();
  await expect(status(page)).toContainText("You kept trying!");
});

test("the fairy offers help after a long pause, without a clock", async ({ page }) => {
  await page.clock.install();
  await openAt(page, { skill: 2, a: 8, b: 5, rung: 1 });
  await page.clock.runFor(20_000);
  await expect(status(page)).not.toContainText("Stuck?");
  await page.clock.runFor(6_000);
  await expect(status(page)).toContainText("How much altogether? Stuck? Click Help me!");
});

test("closing the game keeps the same customer, and Magic Garden is untouched", async ({ page }) => {
  await openAt(page, { skill: 2, a: 8, b: 5, rung: 1 });
  const garden = (await saved(page))["magic-garden"];
  await page.locator('.choice:not([data-answer="13"])').first().click();
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".sum")).toHaveText("8 + 5 = ?");
  await page.locator('[data-answer="13"]').click();
  await expect(status(page)).toContainText("You kept trying!");
  await page.getByRole("button", { name: "Back to the castle" }).click();
  await expect(page.locator(".game-card")).toHaveCount(2);
  await expect(page.locator(".game-card").first()).toContainText("Magic Garden");
  await expect(page.locator(".game-card").nth(1)).toContainText("Royal Bakery");
  expect((await saved(page))["magic-garden"]).toEqual(garden);
  await page.getByRole("button", { name: "Magic Garden" }).click();
  await expect(page.locator(".garden")).toBeVisible();
});

test("the last sum of a skill, a gift, and the end of the day", async ({ page }) => {
  await openAt(page, { skill: 2, a: 8, b: 5, rung: 2 }, { served: 7 });
  await type(page, 13);
  await expect(status(page)).toContainText("New skill! You can add up to 20!");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Open the present" }).click();
  await expect(status(page)).toHaveText("Now you can sell a bluebell!");
  await page.getByRole("button", { name: "Close the shop" }).click();
  await expect(status(page)).toHaveText("What a day! You earned 30 royal coins.");
  await page.getByRole("button", { name: "Finish the day" }).click();
  await expect(page.locator(".skills .now")).toContainText("Change from 10");
  expect((await saved(page))["royal-bakery"]).toMatchObject({ served: 0, days: 2, goods: 10, open: false });
});

test("coins buy decorations, which can be tried first and stay in the shop", async ({ page }) => {
  await openAt(page, null, { open: false, current: null, coins: 100 });
  await page.getByRole("button", { name: "Decorate my shop" }).click();
  // Too expensive: she can look, but not buy, and it doesn't stay.
  await page.getByRole("button", { name: /Rose garland/ }).click();
  await expect(status(page)).toHaveText("It costs 220. You need 120 more. Serve some customers and come back!");
  await expect(page.getByRole("button", { name: "Buy it!" })).toBeHidden();
  await page.getByRole("button", { name: /Fairy lights/ }).click();
  await page.getByRole("button", { name: "Buy it!" }).click();
  await expect(status(page)).toHaveText("Fairy lights! 100 take away 80 leaves 20.");
  await expect(page.getByRole("button", { name: /Fairy lights ✓ Yours/ })).toBeVisible();
  // Trying something and leaving keeps the coins and the shop as they were.
  await page.getByRole("button", { name: "Left side" }).click();
  await page.getByRole("button", { name: /Shop cat/ }).click();
  await expect(page.locator(".preview .left")).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  expect((await saved(page))["royal-bakery"]).toMatchObject({ coins: 20, owned: ["hang-lights"], decor: { hanging: "hang-lights" } });
  await page.getByRole("button", { name: "Open the shop" }).click();
  await expect(page.locator("#hang-lights")).toHaveCount(1);
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator("#hang-lights")).toHaveCount(1);
  await expect(page.locator(".room .left")).toHaveCount(0);
});

test("time on each question reaches the parents' page and a spreadsheet", async ({ page }) => {
  await openAt(page, { skill: 2, a: 8, b: 5, rung: 1 });
  await page.locator('.choice:not([data-answer="13"])').first().click();
  await page.reload();
  await page.getByRole("button", { name: "Play" }).click();
  await page.locator('[data-answer="13"]').click();
  const [sale] = (await saved(page))["royal-bakery"].sales;
  expect(sale).toMatchObject({ skill: 2, a: 8, b: 5, rung: 1, firstTime: false });
  expect(sale.seconds).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Back to the castle" }).click();
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await page.getByRole("button", { name: "See progress and times" }).click();
  const report = page.getByRole("region", { name: "Royal Bakery" });
  await expect(report.getByRole("row", { name: /^8 \+ 5/ })).toContainText("0 of 1");
  await report.getByRole("button", { name: "Latest answers" }).click();
  await expect(report.getByRole("row", { name: /8 \+ 5/ })).toContainText("Choices");
  const [download] = await Promise.all([page.waitForEvent("download"), report.getByRole("button", { name: /spreadsheet/ }).click()]);
  expect(await readFile(await download.path(), "utf8")).toContain("8 + 5,Add up to 20,Choices");
});

test("parents see each skill and the help asked for", async ({ page }) => {
  await openAt(page, null);
  await page.getByRole("button", { name: "Back to the castle" }).click();
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await page.getByRole("button", { name: "See progress and times" }).click();
  await expect(page.getByRole("row", { name: /Add up to 10 / })).toHaveText(/✓ Learned.*7.*71%.*1/);
});

for (const [width, height] of [[1920, 1080], [1366, 650], [800, 600]] as const) {
  test(`everything fits at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = async (selectors: string[]) => {
      for (const selector of selectors) {
        for (const box of await page.locator(selector).all()) {
          const { x, y, width: w, height: h } = (await box.boundingBox())!;
          expect(Math.min(x, y), selector).toBeGreaterThanOrEqual(0);
          expect(x + w, selector).toBeLessThanOrEqual(width);
          expect(y + h, selector).toBeLessThanOrEqual(height);
        }
      }
    };
    await openAt(page, { skill: 4, a: 20, b: 13, rung: 2 });
    await help(page).click();
    await fits([".help-me", ".speech", ".pad button", ".coins", ".price", ".paid"]);
    await page.getByRole("button", { name: "Next step" }).click();
    await type(page, 7);
    await fits([".speech", ".onward button"]);
    const reopen = async (change: object) => {
      await page.evaluate((c) => {
        const save = JSON.parse(localStorage.getItem("sparkle-academy-save")!);
        Object.assign(save.games["royal-bakery"], c);
        localStorage.setItem("sparkle-academy-save", JSON.stringify(save));
      }, change);
      await page.reload();
      await page.getByRole("button", { name: "Play" }).click();
    };
    for (const order of [{ skill: 5, a: 9, b: 10 }, { skill: 6, a: 65, b: 29 }, { skill: 7, a: 100, b: 11 }, { skill: 8, a: 50, b: 5 }]) {
      await reopen({ current: { order: { ...order, rung: 2, kind: "climb" }, items: order.skill === 6 ? [10, 9] : [10], customer: 3, missed: false, helped: false } });
      await fits([".help-me", ".speech", ".pad button", ".price", ".wares svg"]);
      await help(page).click();
      await fits([".help-me", ".speech", ".pad button", ".coins", ".sum"]);
    }
    await reopen({ current: null, special: true });
    await fits([".canvas", ".palette button", ".give", ".speech"]);
    await reopen({ special: false });
    await reopen({ open: false, coins: 90, decor: {}, owned: [] });
    await page.getByRole("button", { name: "Decorate my shop" }).click();
    for (const place of ["Walls", "Counter", "Right side"]) {
      await page.getByRole("button", { name: place, exact: true }).click();
      await page.locator(".offer").nth(1).click();
      await fits([".slots button", ".earned", ".preview", ".offer", ".cost", ".speech", ".shop-bottom button:not([hidden])"]);
    }
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem("sparkle-academy-save")!);
      Object.assign(save.games["royal-bakery"], { open: false, current: null });
      localStorage.setItem("sparkle-academy-save", JSON.stringify(save));
    });
    await page.reload();
    await page.getByRole("button", { name: "Play" }).click();
    await fits([".bakery h2", ".skills li", ".shelf", ".bakery .big-button"]);
    expect((await page.locator(".bakery h2").boundingBox())!.y).toBeGreaterThan((await page.locator(".game header").boundingBox())!.height - 1);
  });
}
