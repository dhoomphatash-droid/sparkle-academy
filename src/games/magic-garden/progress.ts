import type { Fact } from "../../core/maths/facts";
import { type Answer, readHistory } from "../../core/maths/history";
import { type Practice, isFact, newPractice, readPractice } from "../../core/maths/practice";
import { FRIENDS } from "./friends";
import { LEVELS } from "./levels";

export const QUESTIONS_PER_GARDEN = 10;
/** A visitor hides in the garden after these questions, to break up the sums. */
export const VISITS: readonly number[] = [3, 7];

export interface GardenProgress {
  practice: Practice;
  /** Which garden is being grown. Null while choosing one. */
  level: number | null;
  /** Ids of the friends met so far. */
  friends: string[];
  /** Golden flowers found while planting. */
  golden: number;
  /** A visitor is waiting to be found. */
  visitor: boolean;
  /** Questions finished in the garden being grown now. */
  done: number;
  /** Flowers in the garden being grown now, and in every garden so far. */
  flowers: number;
  allFlowers: number;
  gardensFinished: number;
  /** The question on screen, so closing the game doesn't skip it or forget a miss. */
  current: (Fact & { missed: boolean; seconds: number }) | null;
  /** Recent answers with their times, for the parents' page. */
  history: Answer[];
}

export function newGarden(): GardenProgress {
  return { practice: newPractice(), level: null, friends: [], golden: 0, visitor: false, done: 0, flowers: 0, allFlowers: 0, gardensFinished: 0, current: null, history: [] };
}

export function readGarden(raw: unknown): GardenProgress | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const saved = raw as Partial<Record<keyof GardenProgress, unknown>>;
  const practice = readPractice(saved.practice);
  const { done, flowers, allFlowers, gardensFinished } = saved;
  if (!practice || !isCount(done) || !isCount(flowers) || !isCount(allFlowers) || !isCount(gardensFinished)) {
    return undefined;
  }
  if (done > QUESTIONS_PER_GARDEN) return undefined;
  const current = readCurrent(saved.current);
  return {
    practice,
    level: readLevel(saved.level, done > 0 || current !== null),
    friends: FRIENDS.map(({ id }) => id).filter((id) => Array.isArray(saved.friends) && saved.friends.includes(id)),
    golden: isCount(saved.golden) ? saved.golden : 0,
    visitor: saved.visitor === true,
    done,
    flowers,
    allFlowers,
    gardensFinished,
    current,
    history: readHistory(saved.history),
  };
}

/** Saves from before there were levels have none, but may be partway through a garden. */
function readLevel(raw: unknown, playing: boolean): number | null {
  if (raw === null) return null; // Choosing, perhaps partway through a garden
  if (isCount(raw) && raw < LEVELS.length) return raw;
  return playing ? 0 : null;
}

/** A damaged question is simply replaced by a new one. */
function readCurrent(raw: unknown): GardenProgress["current"] {
  if (typeof raw !== "object" || raw === null) return null;
  const { rows, columns, missed, seconds } = raw as Record<string, unknown>;
  if (typeof rows !== "number" || typeof columns !== "number" || !isFact({ rows, columns })) return null;
  return { rows, columns, missed: missed === true, seconds: typeof seconds === "number" && seconds > 0 ? seconds : 0 };
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
