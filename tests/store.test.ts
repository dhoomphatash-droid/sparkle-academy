import { beforeEach, expect, test } from "vitest";
import { RESCUE_KEY, SAVE_KEY, Store } from "../src/core/store";
import { testGames } from "../src/games/test-games";

const [one, two] = testGames as [(typeof testGames)[number], (typeof testGames)[number]];
const player = { nickname: "Luna", look: "luna" } as const;
const DAY = 24 * 60 * 60 * 1000;

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
    key: () => null,
    length: 0,
  };
}

let storage: Storage;
beforeEach(() => (storage = memoryStorage()));

test("each game keeps its own progress, and it survives reopening", () => {
  const store = new Store(storage, testGames);
  store.setPlayer(player);
  store.setProgress(one, { stars: 2 });
  store.setProgress(two, { stars: 5 });
  store.setProgress(one, { stars: 3 });

  const reopened = new Store(storage, testGames);
  expect(reopened.progressFor(one)).toEqual({ stars: 3 });
  expect(reopened.progressFor(two)).toEqual({ stars: 5 });
});

test("changing a game's copy without saving changes nothing", () => {
  const store = new Store(storage, testGames);
  store.setPlayer(player);
  store.setProgress(one, { stars: 2 });
  (store.progressFor(one) as { stars: number }).stars = 99;
  expect(store.progressFor(one)).toEqual({ stars: 2 });
});

test("changing the princess keeps progress", () => {
  const store = new Store(storage, testGames);
  store.setPlayer(player);
  store.setProgress(one, { stars: 2 });
  store.setPlayer({ nickname: "Rose", look: "rose" });
  expect(store.progressFor(one)).toEqual({ stars: 2 });
});

test("a stored save that cannot be read is set aside, not lost", () => {
  storage.setItem(SAVE_KEY, "broken");
  const store = new Store(storage, testGames);
  expect(store.save).toBeNull();
  store.setPlayer(player);
  expect(storage.getItem(RESCUE_KEY)).toBe("broken");
});

test("play continues when the browser refuses to store anything", () => {
  storage.setItem = () => {
    throw new Error("quota");
  };
  for (const broken of [storage, null]) {
    const store = new Store(broken, testGames);
    store.setPlayer(player);
    store.setProgress(one, { stars: 1 });
    expect(store.progressFor(one)).toEqual({ stars: 1 });
    expect(store.working).toBe(false);
    expect(store.backupDue(new Date())).toBe(true);
  }
});

test("the reminder appears a week after the last saved file", () => {
  const store = new Store(storage, testGames);
  store.setPlayer(player);
  const now = Date.now();
  expect(store.backupDue(new Date(now))).toBe(false);
  expect(store.backupDue(new Date(now + 8 * DAY))).toBe(true);
  store.markBackedUp(new Date(now + 8 * DAY));
  expect(store.backupDue(new Date(now + 9 * DAY))).toBe(false);
});

test("a tab that is behind never overwrites newer progress", () => {
  let told = 0;
  const behind = new Store(storage, testGames, () => told++);
  behind.setPlayer(player);
  const ahead = new Store(storage, testGames);
  ahead.setProgress(one, { stars: 5 });

  expect(behind.outdated).toBe(true);
  behind.setProgress(one, { stars: 1 });
  expect(told).toBe(1);
  expect(new Store(storage, testGames).progressFor(one)).toEqual({ stars: 5 });

  behind.refresh();
  expect(behind.outdated).toBe(false);
  behind.setProgress(one, { stars: 6 });
  expect(new Store(storage, testGames).progressFor(one)).toEqual({ stars: 6 });
  expect(told).toBe(1);
});

test("loading a file wins, even in a tab that is behind", () => {
  const behind = new Store(storage, testGames);
  behind.setPlayer(player);
  const file = structuredClone(behind.save!);
  new Store(storage, testGames).setProgress(one, { stars: 5 });
  behind.replace({ ...file, games: { [one.id]: { stars: 9 } } });
  expect(new Store(storage, testGames).progressFor(one)).toEqual({ stars: 9 });
});
