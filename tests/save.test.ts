import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { type Save, cleanNickname, readSave, writeSave } from "../src/core/save";
import { games as published } from "../src/games/registry";
import { testGames } from "../src/games/test-games";

const fixture = readFileSync(new URL("./fixtures/save-v1.json", import.meta.url), "utf8");
const edited = (change: (save: any) => void) => {
  const save = JSON.parse(fixture);
  change(save);
  return JSON.stringify(save);
};

test("a version 1 save still loads exactly", () => {
  expect(readSave(fixture, testGames)).toEqual({
    ok: true,
    savedAt: new Date("2026-12-27T10:00:00Z"),
    damagedGames: [],
    save: {
      player: { nickname: "Bluebell", look: "luna" },
      currentGame: "test-one",
      games: { "test-one": { stars: 3 }, "test-two": { stars: 7 } },
    },
  });
});

test("writing then reading gives back the same save", () => {
  const save: Save = { player: { nickname: "Fern", look: "fern" }, currentGame: null, games: { "test-two": { stars: 1 } } };
  expect(readSave(writeSave(save, new Date()), testGames)).toMatchObject({ ok: true, save });
});

describe("files that cannot be used", () => {
  test.each([
    ["not JSON", "hello"],
    ["empty", ""],
    ["null", "null"],
    ["a list", "[]"],
    ["some other JSON", '{"name":"x"}'],
    ["cut short", fixture.slice(0, 120)],
    ["no player", edited((s) => delete s.player)],
    ["games is a list", edited((s) => (s.games = []))],
    ["bad version", edited((s) => (s.version = "1"))],
    ["too large", edited((s) => (s.extra = "x".repeat(1_000_001)))],
    ["absurdly nested", "[".repeat(500_000)],
    ["deeply nested progress for an unknown game", fixture.replace('"games": {', `"games": { "other": ${"[".repeat(200_000)}${"]".repeat(200_000)},`)],
  ])("%s", (_, text) => {
    expect(readSave(text, testGames)).toEqual({ ok: false, reason: "unreadable" });
  });

  test("a save from a newer version says so", () => {
    expect(readSave(edited((s) => (s.version = 2)), testGames)).toEqual({ ok: false, reason: "newer" });
  });
});

test("damaged progress in one game is reported and the other game is kept", () => {
  const result = readSave(edited((s) => (s.games["test-one"] = { stars: -5 })), testGames);
  expect(result).toMatchObject({ ok: true, damagedGames: ["test-one"], save: { games: { "test-two": { stars: 7 } } } });
});

test("progress for a game this version lacks is kept, but not opened", () => {
  const result = readSave(fixture, published);
  expect(result).toMatchObject({ ok: true, save: { currentGame: null, games: { "test-one": { stars: 3 } } } });
});

test("unknown fields and unsafe game names are dropped", () => {
  const text = fixture.replace('"games": {', '"extra": 1, "games": { "__proto__": { "stars": 9 }, "<b>": 1,');
  const result = readSave(text, testGames);
  if (!result.ok) throw new Error("should load");
  expect(Object.keys(result.save).sort()).toEqual(["currentGame", "games", "player"]);
  expect(Object.keys(result.save.games)).toEqual(["test-one", "test-two"]);
});

test("an unknown look falls back to the first princess", () => {
  expect(readSave(edited((s) => (s.player.look = "dragon")), testGames)).toMatchObject({ save: { player: { look: "rose" } } });
});

test("nicknames are tidied", () => {
  expect(cleanNickname("  Lu\n na\u0000 ")).toBe("Lu na");
  expect(cleanNickname("   ")).toBe("Princess");
  expect(cleanNickname("🦄".repeat(20))).toBe("🦄".repeat(12));
});
