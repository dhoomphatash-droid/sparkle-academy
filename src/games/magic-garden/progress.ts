import type { Fact } from "../../core/maths/facts";
import { type Practice, isFact, newPractice, readPractice } from "../../core/maths/practice";

export const QUESTIONS_PER_GARDEN = 10;

export interface GardenProgress {
  practice: Practice;
  /** Questions finished in the garden being grown now. */
  done: number;
  /** Flowers in the garden being grown now, and in every garden so far. */
  flowers: number;
  allFlowers: number;
  gardensFinished: number;
  /** The question on screen, so closing the game doesn't skip it or forget a miss. */
  current: (Fact & { missed: boolean }) | null;
}

export function newGarden(): GardenProgress {
  return { practice: newPractice(), done: 0, flowers: 0, allFlowers: 0, gardensFinished: 0, current: null };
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
  return { practice, done, flowers, allFlowers, gardensFinished, current: readCurrent(saved.current) };
}

/** A damaged question is simply replaced by a new one. */
function readCurrent(raw: unknown): GardenProgress["current"] {
  if (typeof raw !== "object" || raw === null) return null;
  const { rows, columns, missed } = raw as Record<string, unknown>;
  if (typeof rows !== "number" || typeof columns !== "number" || !isFact({ rows, columns })) return null;
  return { rows, columns, missed: missed === true };
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
