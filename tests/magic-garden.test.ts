import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readSave } from "../src/core/save";
import { games } from "../src/games/registry";
import { newGarden, readGarden } from "../src/games/magic-garden/progress";

test("a version 1 garden still loads exactly", () => {
  const text = readFileSync(new URL("./fixtures/save-v1-garden.json", import.meta.url), "utf8");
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
