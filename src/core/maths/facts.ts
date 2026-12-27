/** One multiplication fact. 3 × 4 is always 3 rows of 4. */
export interface Fact {
  rows: number;
  /** How many in each row. This is the times table the fact belongs to. */
  columns: number;
}

/** Returns a number from 0 up to, but not including, 1. Tests pass a predictable one. */
export type Random = () => number;

export const MAX_ROWS = 10;
/** Tables most children meet first. They start as quick questions, not lessons. */
export const WARM_UP_TABLES: readonly number[] = [2, 5, 10];
/** Every table, in teaching order. */
export const TABLES: readonly number[] = [...WARM_UP_TABLES, 3, 4, 6, 7, 8, 9];

/** Rows in the order they are introduced. Warm-up tables skip the baby steps; new tables build up. */
const WARM_UP_ROWS = [6, 7, 4, 8, 3, 9, 5, 10, 2, 1];
const NEW_TABLE_ROWS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
/** Every fact in teaching order. Warm-up tables are mixed together; the rest come one at a time. */
export const FACTS_IN_ORDER: readonly Fact[] = [
  ...WARM_UP_ROWS.flatMap((rows) => WARM_UP_TABLES.map((columns) => ({ rows, columns }))),
  ...TABLES.filter((table) => !WARM_UP_TABLES.includes(table)).flatMap((columns) =>
    NEW_TABLE_ROWS.map((rows) => ({ rows, columns })),
  ),
];

export function answerTo({ rows, columns }: Fact): number {
  return rows * columns;
}

/** The running total row by row: 3 rows of 4 is 4, 8, 12. */
export function skipCount({ rows, columns }: Fact): number[] {
  return Array.from({ length: rows }, (_, i) => (i + 1) * columns);
}

export function factsIn(table: number): Fact[] {
  return Array.from({ length: MAX_ROWS }, (_, i) => ({ rows: i + 1, columns: table }));
}

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
