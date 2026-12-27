import { type Practice, tableProgress } from "../../core/maths/practice";

export interface Level {
  name: string;
  tables: readonly number[];
  flower: string;
}

/** The gardens, easiest first. Saves store a garden's position, so only add at the end. */
export const LEVELS: readonly Level[] = [
  { name: "Rose Garden", tables: [2, 5, 10], flower: "#ff8fa8" },
  { name: "Butterfly Meadow", tables: [3, 4], flower: "#ffb35c" },
  { name: "Unicorn Glade", tables: [6, 7], flower: "#b48cf0" },
  { name: "Rainbow Hill", tables: [8, 9], flower: "#8fd8ff" },
];

/** Tables from easier gardens. Facts already met there still come back for practice. */
export function earlierTables(index: number): number[] {
  return LEVELS.slice(0, index).flatMap((level) => level.tables);
}

/** How many of a garden's sums are known, and how many it has. */
function count(practice: Practice, index: number): { known: number; total: number } {
  const tables = tableProgress(practice).filter(({ table }) => LEVELS[index]!.tables.includes(table));
  const sum = (key: "known" | "total") => tables.reduce((total, table) => total + table[key], 0);
  return { known: sum("known"), total: sum("total") };
}

/** How much of a garden's tables is known, from 0 to 1. */
export function known(practice: Practice, index: number): number {
  const { known, total } = count(practice, index);
  return known / total;
}

/** How much of a garden must be known to open the next one. */
const OPENS_NEXT = 0.25;

/** Sums to remember in the garden before this one, to open it. The first two gardens need none. */
export function toOpen(practice: Practice, index: number): { done: number; needed: number } {
  if (index < 2) return { done: 0, needed: 0 };
  const { known, total } = count(practice, index - 1);
  const needed = Math.ceil(total * OPENS_NEXT);
  return { done: Math.min(known, needed), needed };
}

/** The first two gardens are always open, so there is a real choice from the start. */
export function isOpen(practice: Practice, index: number): boolean {
  const { done, needed } = toOpen(practice, index);
  return done >= needed;
}
