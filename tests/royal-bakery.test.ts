import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readSave } from "../src/core/save";
import { games } from "../src/games/registry";
import { drawerFor, fewestCoins, nextStop } from "../src/games/royal-bakery/coins";
import { DECORATIONS, SLOTS, readDecor, readOwned } from "../src/games/royal-bakery/decor";
import { bakeryInsights } from "../src/games/royal-bakery/report";
import { SALES_LIMIT, bySum, readSales, salesCsv } from "../src/games/royal-bakery/sales";
import { guideFor } from "../src/games/royal-bakery/guide";
import { FIRST_GOODS, GOODS } from "../src/games/royal-bakery/goods";
import { type Ladder, NUMBER_PAD, type Order, type Result, SKILLS, answerTo, choicesFor, isOrder, kindOf, newLadder, nextOrder, recordResult } from "../src/games/royal-bakery/ladder";
import { newBakery, readBakery } from "../src/games/royal-bakery/progress";

/** Repeatable random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function play(ladder: Ladder, count: number, random: () => number, result: (order: Order) => Result) {
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    const order = nextOrder(ladder, random);
    orders.push(order);
    ladder = recordResult(ladder, order, result(order));
  }
  return { ladder, orders };
}

describe("the challenge ladder", () => {
  it("starts everyone at the bottom and climbs after three right first time", () => {
    const { ladder, orders } = play(newLadder(), 3, seeded(1), () => "right");
    expect(orders.map(({ skill, rung }) => [skill, rung])).toEqual([[0, 0], [0, 1], [0, 2]]);
    expect(ladder).toMatchObject({ skill: 1, rung: 0 });
  });

  it("teaches every skill, keeps old ones fresh, and only makes sums that suit the skill", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { ladder, orders } = play(newLadder(), 60, seeded(seed), () => "right");
      expect(ladder.skill).toBe(SKILLS.length);
      expect(orders.findIndex(({ skill }) => skill === SKILLS.length - 1)).toBeLessThan(40);
      expect(orders.some(({ kind }) => kind === "review")).toBe(true);
      for (const order of orders) {
        expect(SKILLS[order.skill]!.fits(order)).toBe(true);
        expect(answerTo(order)).toBeGreaterThan(0);
      }
      orders.slice(1).forEach((order, i) => expect({ ...order, rung: 0, kind: "" }).not.toEqual({ ...orders[i], rung: 0, kind: "" }));
    }
  });

  it("forgives one slip, and brings support back after two", () => {
    const learning: Ladder = { ...newLadder(), skill: 2, rung: 2 };
    const order: Order = { skill: 2, a: 8, b: 5, rung: 2, kind: "climb" };
    const once = recordResult(learning, order, "missed");
    expect(once).toMatchObject({ skill: 2, rung: 2 });
    expect(recordResult(once, { ...order, b: 6 }, "missed")).toMatchObject({ skill: 2, rung: 1 });
    expect(recordResult(learning, order, "helped")).toMatchObject({ skill: 2, rung: 1, missesInARow: 0 });
  });

  it("asks a missed or helped sum again soon, without the coins", () => {
    for (const result of ["missed", "helped"] as const) {
      const order: Order = { skill: 1, a: 3, b: 4, rung: 0, kind: "climb" };
      const ladder = recordResult({ ...newLadder(), skill: 1 }, order, result);
      const { orders } = play(ladder, 4, seeded(3), () => "right");
      expect(orders.find(({ kind }) => kind === "again")).toMatchObject({ skill: 1, a: 3, b: 4 });
      expect(orders.find(({ kind }) => kind === "again")!.rung).toBeGreaterThan(0);
    }
  });

  it("gives something easier after three misses in a row", () => {
    const stuck: Ladder = { ...newLadder(), skill: 3, missesInARow: 3 };
    expect(nextOrder(stuck, seeded(1))).toMatchObject({ skill: 2, kind: "review" });
  });

  it("cannot be climbed by guessing", () => {
    let climbed = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const random = seeded(seed);
      const { ladder } = play({ ...newLadder(), skill: 1 }, 100, random, (order) =>
        random() < (order.rung === NUMBER_PAD ? 1 / 20 : order.rung === 1 ? 1 / 4 : 1 / 3) ? "right" : "missed",
      );
      climbed += ladder.skill - 1;
    }
    expect(climbed / 50).toBeLessThan(1);
  });
});

describe("answers to choose from", () => {
  it("are different, positive, close, and give nothing away by size", () => {
    const random = seeded(7);
    const places = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) {
      const order: Order = { skill: 2, a: 8, b: 5, rung: 1, kind: "climb" };
      const choices = choicesFor(order, random);
      expect(new Set(choices).size).toBe(4);
      places[[...choices].sort((x, y) => x - y).indexOf(13)]! += 1;
    }
    for (const count of places) expect(count).toBeGreaterThan(850);
    for (let bill = 2; bill <= 9; bill++) {
      const order: Order = { skill: 3, a: 10, b: bill, rung: 1, kind: "climb" };
      for (let i = 0; i < 50; i++) {
        const choices = choicesFor(order, random);
        expect(choices).toContain(10 - bill);
        expect(new Set(choices).size).toBe(4);
        expect(Math.min(...choices)).toBeGreaterThan(0);
      }
    }
  });
});

describe("the bigger skills", () => {
  const at = (id: string) => SKILLS.findIndex((skill) => skill.id === id);

  it("keep their places, so older saves mean the same", () => {
    expect(SKILLS.map(({ id }) => id)).toEqual(["pay", "add-10", "add-20", "change-10", "change-20", "times", "add-100", "change-100", "share"]);
  });

  it("carry on for a player who had finished part 1", () => {
    expect(nextOrder({ ...newLadder(), skill: 5, answered: 40 }, seeded(1))).toMatchObject({ skill: 5, rung: 0, kind: "climb" });
  });

  it("have the right answers", () => {
    const answer = (id: string, a: number, b: number) => answerTo({ skill: at(id), a, b, rung: 1, kind: "climb" });
    expect([answer("times", 4, 3), answer("add-100", 36, 25), answer("change-100", 100, 64), answer("share", 12, 3)]).toEqual([12, 61, 36, 4]);
  });

  it("offer fair choices, and help that ends on the answer", () => {
    const random = seeded(11);
    for (const id of ["times", "add-100", "change-100", "share"]) {
      const skill = at(id);
      for (let i = 0; i < 1500; i++) {
        const order: Order = { skill, rung: i % 3, kind: "climb", ...SKILLS[skill]!.make(random, i % 3) };
        expect(SKILLS[skill]!.fits(order)).toBe(true);
        const answer = answerTo(order);
        const choices = choicesFor(order, random);
        expect(choices).toContain(answer);
        expect(new Set(choices).size).toBe(order.rung === 0 ? 3 : 4);
        expect(choices.every((n) => Number.isInteger(n) && n > 0)).toBe(true);

        const guide = guideFor(order, { customer: "Poppy", names: ["rose", "tart"], plural: "roses", drawing: "" });
        expect(guide.steps).toBeGreaterThan(0);
        expect(guide.steps).toBeLessThanOrEqual(18);
        const [reached] = guide.step(guide.steps);
        expect(Number.parseInt(reached)).toBe(id === "change-100" ? order.a : answer);
        for (let done = 0; done <= guide.steps; done++) expect(guide.picture(done)).not.toMatch(/NaN|undefined/);
      }
    }
  });
});

describe("the cash drawer", () => {
  it("counts up through the next ten, and knows the fewest coins", () => {
    expect([nextStop(13, 20), nextStop(64, 100), nextStop(70, 100), nextStop(7, 10)]).toEqual([20, 70, 100, 10]);
    expect([fewestCoins(7, drawerFor(20)), fewestCoins(94, drawerFor(100)), fewestCoins(40, drawerFor(50))]).toEqual([3, 9, 4]);
  });

  it("comes back in reviews once change is learned", () => {
    const random = seeded(3);
    const ladder: Ladder = { ...newLadder(), skill: SKILLS.length, answered: 90 };
    const change = Array.from({ length: 600 }, () => nextOrder(ladder, random)).filter(({ skill }) => kindOf(skill) === "change");
    const drawer = change.filter(({ rung }) => rung === 0).length / change.length;
    expect(drawer).toBeGreaterThan(0.35);
    expect(drawer).toBeLessThan(0.65);
    expect(change.every(isOrder)).toBe(true);
  });
});

describe("decorations and sales", () => {
  it("have ids that never change, and something cheap in every place", () => {
    expect(new Set(DECORATIONS.map(({ id }) => id)).size).toBe(DECORATIONS.length);
    for (const slot of SLOTS) expect(Math.min(...DECORATIONS.filter((item) => item.slot === slot).map(({ price }) => price))).toBeLessThanOrEqual(45);
  });

  it("ignore anything unknown, unowned or in the wrong place", () => {
    const owned = readOwned(["hang-lights", "left-cat", "<img src=x>", 5]);
    expect(owned).toEqual(["hang-lights", "left-cat"]);
    expect(readDecor({ hanging: "hang-lights", left: "right-cakes", right: "left-cat", wall: "wall-stars", counter: 7 }, owned)).toEqual({ hanging: "hang-lights" });
    expect(readDecor(null, owned)).toEqual({});
    const sale = { skill: 2, a: 8, b: 5, rung: 1, seconds: 4, firstTime: true, at: 1798600000000 };
    expect(readSales([sale, { ...sale, a: "<b>" }, { ...sale, skill: 99 }, { ...sale, seconds: -1 }, { ...sale, rung: 7 }, null, 3])).toEqual([sale]);
    expect(readSales(Array(900).fill(sale))).toHaveLength(SALES_LIMIT);
  });

  it("summarise for parents, and open in a spreadsheet", () => {
    const sale = (skill: number, a: number, b: number, seconds: number, extra = {}) => ({ skill, a, b, rung: 2, seconds, firstTime: true, at: new Date(2026, 11, 30, 9, 5).getTime(), ...extra });
    const sales = [...Array.from({ length: 6 }, () => sale(2, 8, 5, 4)), ...[10, 60, 20, 30].map((seconds) => sale(5, 4, 3, seconds, { firstTime: false, helped: true }))];
    expect(bySum(sales)).toEqual([{ sum: "8 + 5", asked: 6, firstTime: 6, usual: 4 }, { sum: "4 × 3", asked: 4, firstTime: 0, usual: 25 }]);
    expect(bakeryInsights(sales)).toEqual(["Finds “Multiply” hardest: 0% right first time.", "Takes longest on “Multiply”: usually 25 s.", "Asked for help with 4 of 10 customers.", "On the number pad, with no choices: 60% right first time."]);
    expect(salesCsv(sales).split("\r\n")[7]).toBe("2026-12-30,09:05,4 x 3,Multiply,Number pad,10.0,no,yes,no");
  });
});

describe("saved progress", () => {
  const fixture = JSON.parse(readFileSync("tests/fixtures/save-v1-bakery.json", "utf8"));
  const saved = fixture.games["royal-bakery"];
  const none = { owned: [], decor: {}, sales: [] };

  it("comes back exactly", () => {
    expect(readBakery(JSON.parse(JSON.stringify(newBakery())))).toEqual(newBakery());
    const loaded = readSave(JSON.stringify(fixture), games);
    expect(loaded).toMatchObject({ ok: true, save: { games: { "royal-bakery": { ...saved, special: false, ...none } } } });
    // Special orders and decorations came later, so older files have none.
    const file = (n: number) => JSON.parse(readFileSync(`tests/fixtures/save-v1-bakery-${n}.json`, "utf8")).games["royal-bakery"];
    expect(readBakery(saved)).toEqual({ ...saved, special: false, ...none });
    expect(readBakery(file(2))).toEqual({ ...file(2), ...none });
    expect(readBakery(file(3))).toEqual(file(3));
  });

  it("refuses what it cannot use, and replaces a damaged order", () => {
    for (const bad of [null, 5, {}, { ...saved, coins: -1 }, { ...saved, goods: GOODS.length + 1 }, { ...saved, goods: FIRST_GOODS - 1 }, { ...saved, served: 99 }, { ...saved, ladder: { ...saved.ladder, skill: 99 } }]) {
      expect(readBakery(bad)).toBeUndefined();
    }
    const { current } = saved;
    for (const bad of [{ ...current, items: ["<img>"] }, { ...current, customer: 99 }, { ...current, order: { ...current.order, a: 500 } }, { ...current, order: { ...current.order, skill: "__proto__" } }]) {
      expect(readBakery({ ...saved, current: bad })!.current).toBeNull();
    }
  });
});
