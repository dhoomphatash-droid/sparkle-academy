import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readSave } from "../src/core/save";
import { games } from "../src/games/registry";
import { FRIENDS } from "../src/games/magic-garden/friends";
import { LEVELS, earlierTables, isOpen, toOpen } from "../src/games/magic-garden/levels";
import { type Fact, TABLES, factsIn } from "../src/core/maths/facts";
import { newPractice, nextQuestion, recordAnswer } from "../src/core/maths/practice";
import { newGarden, readGarden } from "../src/games/magic-garden/progress";

test.each(["save-v1-garden.json", "save-v1-garden-levels.json", "save-v1-garden-history.json", "save-v1-garden-golden.json"])("%s still loads exactly", (file) => {
  const text = readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8");
  const saved = JSON.parse(text);
  expect(readSave(text, games)).toMatchObject({
    ok: true,
    damagedGames: [],
    save: { currentGame: "magic-garden", games: saved.games },
  });
});

test("damaged gardens are refused", () => {
  const garden = newGarden();
  expect(readGarden(garden)).toEqual(garden);
  for (const raw of [null, 3, {}, { ...garden, done: 11 }, { ...garden, flowers: "9" }, { ...garden, practice: {} }]) {
    expect(readGarden(raw)).toBeUndefined();
  }
});

test("a damaged question is replaced without losing the garden", () => {
  for (const current of ["x", { rows: 99, columns: 2 }, { rows: "2", columns: 2 }]) {
    expect(readGarden({ ...newGarden(), done: 4, current })).toMatchObject({ done: 4, current: null });
  }
});

test("a garden saved before levels existed carries on in the first one", () => {
  const { level: _, friends: __, visitor: ___, golden: ____, ...old } = newGarden();
  expect(readGarden({ ...old, done: 4 })).toMatchObject({ level: 0, done: 4, friends: [], visitor: false, golden: 0 });
  expect(readGarden(old)).toMatchObject({ level: null });
  // Unlike an old save, this one was closed while changing garden.
  expect(readGarden({ ...newGarden(), done: 4 })).toMatchObject({ level: null, done: 4 });
});

test("only real friends and gardens are read", () => {
  const saved = { ...newGarden(), level: 99, friends: ["clover", "dragon", "clover", 5, "starlight"] };
  expect(readGarden(saved)).toMatchObject({ level: null, friends: ["starlight", "clover"] });
  expect(new Set(FRIENDS.map((friend) => friend.id)).size).toBe(FRIENDS.length);
});

test("the gardens cover every table once", () => {
  expect(LEVELS.flatMap((level) => level.tables).sort()).toEqual([...TABLES].sort());
});

test("the first two gardens are always open, and later ones open when a quarter of the last is known", () => {
  let practice = newPractice();
  expect(LEVELS.map((_, i) => isOpen(practice, i))).toEqual([true, true, false, false]);
  const learn = (fact: Fact) => {
    for (let i = 0; i < 3; i++) practice = recordAnswer(practice, fact, true);
  };
  const threes = factsIn(3);
  threes.slice(0, 4).forEach(learn);
  expect(isOpen(practice, 2)).toBe(false);
  expect(toOpen(practice, 2)).toEqual({ done: 4, needed: 5 });
  learn(threes[4]!);
  expect(isOpen(practice, 2)).toBe(true);
  expect(isOpen(practice, 3)).toBe(false);
});

test("many missed easy facts don't crowd out a later garden", () => {
  let practice = newPractice();
  for (const fact of [2, 5, 10].flatMap(factsIn)) practice = recordAnswer(practice, fact, false);
  practice = { ...practice, missesInARow: 0 };
  let own = 0;
  for (let i = 0; i < 40; i++) {
    const question = nextQuestion(practice, Math.random, LEVELS[1]!.tables, earlierTables(1));
    if (LEVELS[1]!.tables.includes(question.columns)) own += 1;
    practice = recordAnswer(practice, question, true);
  }
  expect(own).toBeGreaterThanOrEqual(28);
});

test("a later garden reviews facts already met, but brings in no new ones from earlier", () => {
  let practice = newPractice();
  for (const fact of factsIn(2)) practice = recordAnswer(practice, fact, true);
  const asked = [];
  for (let i = 0; i < 80; i++) {
    const question = nextQuestion(practice, Math.random, LEVELS[1]!.tables, earlierTables(1));
    asked.push(question.columns);
    practice = recordAnswer(practice, question, true);
  }
  expect(new Set(asked)).toEqual(new Set([2, 3, 4]));
});
