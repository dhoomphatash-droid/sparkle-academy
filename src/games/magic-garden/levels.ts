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

/** How much of a garden's tables is known, from 0 to 1. */
export function known(practice: Practice, index: number): number {
  const tables = tableProgress(practice).filter(({ table }) => LEVELS[index]!.tables.includes(table));
  const sum = (key: "known" | "total") => tables.reduce((total, table) => total + table[key], 0);
  return sum("known") / sum("total");
}

/** A garden opens once half of the one before it is known. */
export function isOpen(practice: Practice, index: number): boolean {
  return index === 0 || known(practice, index - 1) >= 0.5;
}
