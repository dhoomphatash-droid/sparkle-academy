import { choicesFor } from "./choices";
import { type Fact, type Random, TABLES, WARM_UP_TABLES, answerTo, factsIn } from "./facts";

/** See it (build the rows), count it (skip count), then remember it (quick recall). */
export type Step = "see" | "count" | "remember";

export interface Question extends Fact {
  answer: number;
  step: Step;
  choices: number[];
}

interface FactRecord {
  /** How well the fact is known, from 1 (just met or missed) to MAX_LEVEL. */
  level: number;
  /** Ask again once this many questions have been answered. */
  due: number;
}

/** What a game keeps in its progress. Plain data, so it can go straight into a save. */
export interface Practice {
  answered: number;
  missesInARow: number;
  /** The last fact asked, so it is never asked twice running. */
  last: string | null;
  facts: Record<string, FactRecord>;
}

const COUNT_LEVEL = 2;
const REMEMBER_LEVEL = 3;
/** A fact counts as known once it has been recalled correctly at least once. */
const KNOWN_LEVEL = 4;
const MAX_LEVEL = 6;
/** Questions to wait before asking again, by level. Missed facts return soonest. */
const WAIT = [0, 3, 5, 10, 25, 60, 120] as const;
/** New facts wait while this many are still being learned. */
const MAX_LEARNING = 4;
/** After this many misses running, the next question is one the player knows well. */
const MISSES_BEFORE_EASY = 2;

const keyOf = ({ rows, columns }: Fact) => `${rows}x${columns}`;
const FACTS = new Map(TABLES.flatMap(factsIn).map((fact) => [keyOf(fact), fact]));

export function newPractice(): Practice {
  return { answered: 0, missesInARow: 0, last: null, facts: {} };
}

/**
 * Chooses the next question. `tables` limits it, for a level about certain
 * tables. `review` adds tables whose facts may return if already met, but
 * never brings in new ones.
 */
export function nextQuestion(
  practice: Practice,
  random: Random = Math.random,
  tables: readonly number[] = TABLES,
  review: readonly number[] = [],
): Question {
  return questionFor(practice, chooseFact(practice, random, tables, review), random);
}

/** The question for one fact, such as the one that was open when the game closed. */
export function questionFor(practice: Practice, fact: Fact, random: Random = Math.random): Question {
  return { ...fact, answer: answerTo(fact), step: stepFor(practice, fact), choices: choicesFor(fact, random) };
}

/** Whether a fact is one this app teaches. Use it to check facts read from a save. */
export function isFact(fact: Fact): boolean {
  return FACTS.has(keyOf(fact));
}

/**
 * Records an answer. Pass whether the first try was right: getting there on a
 * second try, after seeing the picture, still means the fact needs practice.
 */
export function recordAnswer(practice: Practice, fact: Fact, rightFirstTime: boolean): Practice {
  const key = keyOf(fact);
  const before = practice.facts[key]?.level;
  const answered = practice.answered + 1;
  let level: number;
  if (rightFirstTime) level = Math.min(MAX_LEVEL, (before ?? startingLevel(fact)) + 1);
  // A fact that was once remembered goes back to skip counting, not to the start.
  else level = before !== undefined && before >= REMEMBER_LEVEL ? COUNT_LEVEL : 1;

  return {
    answered,
    missesInARow: rightFirstTime ? 0 : practice.missesInARow + 1,
    last: key,
    facts: { ...practice.facts, [key]: { level, due: answered + WAIT[level]! } },
  };
}

export interface TableProgress {
  table: number;
  met: number;
  known: number;
  total: number;
}

/** How each table is going, for rewards and the parents' page. */
export function tableProgress(practice: Practice): TableProgress[] {
  return TABLES.map((table) => {
    const facts = factsIn(table);
    const levels = facts.map((fact) => practice.facts[keyOf(fact)]?.level ?? 0);
    return {
      table,
      met: levels.filter((level) => level > 0).length,
      known: levels.filter((level) => level >= KNOWN_LEVEL).length,
      total: facts.length,
    };
  });
}

/** Checks practice read from a save. Returns undefined if it cannot be used. */
export function readPractice(raw: unknown): Practice | undefined {
  if (!isRecord(raw) || !isRecord(raw.facts)) return undefined;
  const { answered, missesInARow, last } = raw;
  if (!isCount(answered) || !isCount(missesInARow)) return undefined;

  const facts: Practice["facts"] = {};
  for (const key of FACTS.keys()) {
    if (!Object.hasOwn(raw.facts, key)) continue;
    const record = raw.facts[key];
    if (!isRecord(record) || !isCount(record.level) || !isCount(record.due)) return undefined;
    if (record.level < 1 || record.level > MAX_LEVEL) return undefined;
    // An edited file could otherwise postpone a fact for ever.
    facts[key] = { level: record.level, due: Math.min(record.due, answered + WAIT[record.level]!) };
  }
  return { answered, missesInARow, last: typeof last === "string" && FACTS.has(last) ? last : null, facts };
}

function chooseFact(
  practice: Practice,
  random: Random,
  tables: readonly number[],
  review: readonly number[],
): Fact {
  const available = TABLES.flatMap(factsIn).filter(
    (fact) => tables.includes(fact.columns) || (review.includes(fact.columns) && practice.facts[keyOf(fact)]),
  );
  if (!available.some((fact) => tables.includes(fact.columns))) throw new Error("No times tables to practise");
  const askable = available.filter((fact) => keyOf(fact) !== practice.last);

  const met: { fact: Fact; level: number; due: number }[] = [];
  const unmet: Fact[] = [];
  for (const fact of askable) {
    const record = practice.facts[keyOf(fact)];
    if (record) met.push({ fact, ...record });
    else unmet.push(fact);
  }

  if (practice.missesInARow >= MISSES_BEFORE_EASY) {
    const best = Math.max(0, ...met.map(({ level }) => level));
    if (best >= KNOWN_LEVEL) return pick(met.filter(({ level }) => level === best), random).fact;
  }

  // Least known first, then whichever has waited longest.
  const due = met
    .filter((entry) => entry.due <= practice.answered)
    .sort((a, b) => a.level - b.level || a.due - b.due);
  if (due[0]) return due[0].fact;

  const learning = available.filter((fact) => (practice.facts[keyOf(fact)]?.level ?? KNOWN_LEVEL) < REMEMBER_LEVEL);
  // The next few in teaching order, so questions don't march up the table.
  if (unmet.length > 0 && learning.length < MAX_LEARNING) return pick(unmet.slice(0, 3), random);

  if (met.length > 0) return met.reduce((a, b) => (b.due < a.due ? b : a)).fact;
  return unmet[0]!;
}

function stepFor(practice: Practice, fact: Fact): Step {
  const level = practice.facts[keyOf(fact)]?.level ?? startingLevel(fact);
  if (level >= REMEMBER_LEVEL) return "remember";
  return level === COUNT_LEVEL ? "count" : "see";
}

/** Warm-up tables begin with recall. A miss sends a fact back to "see it". */
function startingLevel(fact: Fact): number {
  return WARM_UP_TABLES.includes(fact.columns) ? REMEMBER_LEVEL : 1;
}

function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)]!;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
