import { expect, test } from "vitest";
import { games } from "../src/games/registry";

test("game ids are unique and safe to use in save files", () => {
  const ids = games.map((game) => game.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,40}$/);
});

test("test games are not published", () => {
  expect(games.filter((game) => game.id.startsWith("test-"))).toEqual([]);
});
