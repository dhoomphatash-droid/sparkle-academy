import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readSave } from "../src/core/save";
import { games } from "../src/games/registry";
import { guideFor } from "../src/games/royal-bakery/guide";
import { FIRST_GOODS, GOODS } from "../src/games/royal-bakery/goods";
import { type Ladder, NUMBER_PAD, type Order, type Result, SKILLS, answerTo, choicesFor, newLadder, nextOrder, recordResult } from "../src/games/royal-bakery/ladder";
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

describe("saved progress", () => {
  const fixture = JSON.parse(readFileSync("tests/fixtures/save-v1-bakery.json", "utf8"));
  const saved = fixture.games["royal-bakery"];

  it("comes back exactly", () => {
    expect(readBakery(JSON.parse(JSON.stringify(newBakery())))).toEqual(newBakery());
    const loaded = readSave(JSON.stringify(fixture), games);
    expect(loaded).toMatchObject({ ok: true, save: { games: { "royal-bakery": { ...saved, special: false } } } });
    // Special orders came later, so this older file has none waiting.
    expect(readBakery(saved)).toEqual({ ...saved, special: false });
    const later = JSON.parse(readFileSync("tests/fixtures/save-v1-bakery-2.json", "utf8")).games["royal-bakery"];
    expect(readBakery(later)).toEqual(later);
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
