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

/** Golden stars in a garden: one for each sum proven on the number pad. */
export function stars(practice: Practice, index: number): { won: number; total: number } {
  const tables = tableProgress(practice).filter(({ table }) => LEVELS[index]!.tables.includes(table));
  return {
    won: tables.reduce((sum, table) => sum + table.proven, 0),
    total: tables.reduce((sum, table) => sum + table.total, 0),
  };
}

/** The first two gardens are always open, so there is a real choice from the start. */
export const OPEN_AT_FIRST = 2;
/** Golden stars that open the next garden. */
export const STARS_TO_OPEN = 5;

/** How many gardens are open. Once open, a garden never closes, even if stars are lost. */
export function gardensOpen(practice: Practice, already: number): number {
  let open = already;
  while (open < LEVELS.length && stars(practice, open - 1).won >= STARS_TO_OPEN) open += 1;
  return open;
}
