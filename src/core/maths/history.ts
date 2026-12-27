import type { Fact } from "./facts";
import { type Step, isFact } from "./practice";

/** One finished question, kept for the parents' page. */
export interface Answer extends Fact {
  step: Step;
  /** From the answers appearing to the right one being chosen. */
  seconds: number;
  /** Right first time, without asking to be shown. */
  firstTime: boolean;
  /** Asked to be shown the rows. */
  helped?: true;
  /** The first choice was wrong and very quick, which usually means a guess. */
  rushed?: true;
  /** When it was finished, in milliseconds since 1970. */
  at: number;
}

/** About fifty gardens. Older answers are dropped to keep saves small. */
export const HISTORY_LIMIT = 500;
/** Longer than this means a break, not thinking. */
export const LONGEST_SECONDS = 120;

/** A wrong choice faster than this is unlikely to have been worked out. */
export const RUSHED_SECONDS = 2.5;

const STEPS: readonly Step[] = ["see", "count", "remember", "missing", "prove"];

export function addAnswer(history: readonly Answer[], answer: Answer): Answer[] {
  return [...history, answer].slice(-HISTORY_LIMIT);
}

/** Reads history from a save. Entries that make no sense are left out. */
export function readHistory(raw: unknown): Answer[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-HISTORY_LIMIT).flatMap((entry: Partial<Record<keyof Answer, unknown>> | null) => {
    if (typeof entry !== "object" || entry === null) return [];
    const { rows, columns, seconds, firstTime, at } = entry;
    const step = STEPS.find((s) => s === entry.step);
    if (typeof rows !== "number" || typeof columns !== "number" || !isFact({ rows, columns }) || !step) return [];
    if (typeof seconds !== "number" || !(seconds >= 0 && seconds <= LONGEST_SECONDS)) return [];
    if (typeof at !== "number" || Number.isNaN(new Date(at).getTime()) || typeof firstTime !== "boolean") return [];
    const extras = { ...(entry.helped === true && { helped: true as const }), ...(entry.rushed === true && { rushed: true as const }) };
    return [{ rows, columns, step, seconds, firstTime, at, ...extras }];
  });
}

/** The middle value, so one long pause doesn't distort the usual time. */
export function typicalSeconds(answers: readonly Answer[]): number {
  if (answers.length === 0) return 0;
  const sorted = answers.map((a) => a.seconds).sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

export interface QuestionStats extends Fact {
  asked: number;
  firstTimeRight: number;
  typical: number;
}

export function byQuestion(answers: readonly Answer[]): QuestionStats[] {
  const groups = new Map<string, Answer[]>();
  for (const answer of answers) {
    const key = `${answer.rows}x${answer.columns}`;
    groups.set(key, [...(groups.get(key) ?? []), answer]);
  }
  return [...groups.values()].map((group) => ({
    rows: group[0]!.rows,
    columns: group[0]!.columns,
    asked: group.length,
    firstTimeRight: group.filter((a) => a.firstTime).length,
    typical: typicalSeconds(group),
  }));
}

/** For opening in a spreadsheet. */
export function toCsv(answers: readonly Answer[]): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const lines = answers.map((a) => {
    const d = new Date(a.at);
    const date = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    const time = `${two(d.getHours())}:${two(d.getMinutes())}`;
    return [date, time, `${a.rows} x ${a.columns}`, a.step, a.seconds.toFixed(1), a.firstTime ? "yes" : "no", a.helped ? "yes" : "no", a.rushed ? "yes" : "no"].join(",");
  });
  return ["Date,Time,Question,Step,Seconds,Right first time,Asked for help,Quick guess", ...lines].join("\r\n") + "\r\n";
}
