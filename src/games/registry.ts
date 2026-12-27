import type { Game } from "../core/game";
import { magicGarden } from "./magic-garden";
import { sleepingTestGame, testGames } from "./test-games";

/** Every game in the kingdom, in home screen order. To add a game, add it here. */
export const games: readonly Game[] = [
  magicGarden,
  // Only in the build that browser tests use. Left out of the published game.
  ...(import.meta.env.MODE === "e2e" ? [...testGames, sleepingTestGame] : []),
];
