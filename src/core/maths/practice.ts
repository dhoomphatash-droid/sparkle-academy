import { choicesFor, rowChoicesFor } from "./choices";
import { FACTS_IN_ORDER, type Fact, type Random, TABLES, WARM_UP_TABLES, answerTo, factsIn } from "./facts";

/**
 * See it (build the rows), count it (skip count), then remember it (quick
 * recall with choices). "prove" is recall on a number pad with no choices, so
 * a guess can't pass. "missing" is a puzzle: ? × 5 = 35.
 */
export type Step = "see" | "count" | "remember" | "missing" | "prove";

/** How a question went. "helped" means she asked to be shown, which is never a miss. */
export type Result = "right" | "missed" | "helped";

export interface Question extends Fact {
  /** What to choose: the total, or the number of rows for "missing". */
  answer: number;
  total: number;
  step: Step;
  /** Empty for "prove". */
  choices: number[];
}

interface FactRecord {
  /** How well the fact is known, from 1 (just met or missed) to MAX_LEVEL. */
  level: number;
  /** Ask again once this many questions have been answered. */
  due: number;
  /** Answered right first time on the number pad, and not missed since. */
  proven?: true;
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
/** Recalled from choices at least once. That may have been luck, so it still has to be proven. */
const KNOWN_LEVEL = 4;
const PROVEN_LEVEL = 5;
const MAX_LEVEL = 6;
/** Questions to wait before asking again after a right answer, by level. */
const WAIT = [0, 3, 5, 10, 25, 60, 120] as const;
const WAIT_AFTER_MISS = 3;
/** Long enough that a proof isn't just remembering the last answer. */
const WAIT_TO_PROVE = 8;
/** New warm-up facts go straight to the number pad once this many facts are proven. */
const PROVEN_BEFORE_STRAIGHT_IN = 3;
/** New facts wait while this many are still being learned. */
const MAX_LEARNING = 4;
/** After this many misses running, the next question is one the player knows well. */
const MISSES_BEFORE_EASY = 3;
/** Each new table starts with this many facts to build. The rest start with counting. */
const SEE_FIRST = 2;
/** In a later garden, one question in this many looks back at easier tables. */
const REVIEW_EVERY = 4;
/** Missing-number puzzles start once this many facts are known, one turn in three. */
const KNOWN_BEFORE_PUZZLES = 8;
const PUZZLE_EVERY = 3;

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
  const step = stepFor(practice, fact);
  const total = answerTo(fact);
  if (step === "missing") return { ...fact, step, total, answer: fact.rows, choices: rowChoicesFor(fact, random) };
  if (step === "prove") return { ...fact, step, total, answer: total, choices: [] };
  // Recall gets a fourth choice, so guessing works less often.
  return { ...fact, step, total, answer: total, choices: choicesFor(fact, random, step === "remember" ? 4 : 3) };
}

/** Whether a fact is one this app teaches. Use it to check facts read from a save. */
export function isFact(fact: Fact): boolean {
  return FACTS.has(keyOf(fact));
}

/**
 * Records an answer. Pass whether the first try was right: getting there on a
 * second try, after seeing the picture, still means the fact needs practice.
 * One miss on a proven or new warm-up fact is treated as a slip: it returns
 * soon, but without the picture. Any other miss brings some help back.
 */
export function recordAnswer(practice: Practice, fact: Fact, result: Result): Practice {
  const key = keyOf(fact);
  const record = practice.facts[key];
  const was = record?.level ?? startingLevel(practice, fact);
  const warmUp = WARM_UP_TABLES.includes(fact.columns);
  const answered = practice.answered + 1;
  let next: FactRecord;

  if (result === "right") {
    const proven = record?.proven || stepFor(practice, fact) === "prove";
    let level = Math.min(MAX_LEVEL, was + 1);
    // Warm-up tables don't need every step again after a miss.
    if (warmUp) level = Math.max(level, REMEMBER_LEVEL);
    if (proven) next = { level: Math.max(level, PROVEN_LEVEL), due: 0, proven: true };
    // Choices alone never get past "known": a guess is right one time in four.
    else next = { level: Math.min(level, KNOWN_LEVEL), due: 0 };
    next.due = answered + (next.level === KNOWN_LEVEL ? WAIT_TO_PROVE : WAIT[next.level]!);
  } else {
    const slip = result === "missed" && (record ? record.proven === true : warmUp);
    next = { level: slip ? REMEMBER_LEVEL : was >= REMEMBER_LEVEL ? COUNT_LEVEL : 1, due: answered + WAIT_AFTER_MISS };
  }

  return {
    answered,
    missesInARow: result === "missed" ? practice.missesInARow + 1 : 0,
    last: key,
    facts: { ...practice.facts, [key]: next },
  };
}

export interface TableProgress {
  table: number;
  met: number;
  proven: number;
  total: number;
}

/** How each table is going, for rewards and the parents' page. */
export function tableProgress(practice: Practice): TableProgress[] {
  return TABLES.map((table) => {
    const facts = factsIn(table);
    const records = facts.flatMap((fact) => practice.facts[keyOf(fact)] ?? []);
    return {
      table,
      met: records.length,
      proven: records.filter((record) => record.proven).length,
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
    const due = Math.min(record.due, answered + WAIT[record.level]!);
    facts[key] = { level: record.level, due, ...(record.proven === true && record.level >= PROVEN_LEVEL && { proven: true }) };
  }
  return { answered, missesInARow, last: typeof last === "string" && FACTS.has(last) ? last : null, facts };
}

function chooseFact(
  practice: Practice,
  random: Random,
  tables: readonly number[],
  review: readonly number[],
): Fact {
  const own = FACTS_IN_ORDER.filter((fact) => tables.includes(fact.columns));
  if (own.length === 0) throw new Error("No times tables to practise");
  const askable = own.filter((fact) => keyOf(fact) !== practice.last);
  const met = metAmong(practice, askable);
  const unmet = askable.filter((fact) => !practice.facts[keyOf(fact)]);
  const reviewable = metAmong(
    practice,
    FACTS_IN_ORDER.filter((fact) => review.includes(fact.columns) && keyOf(fact) !== practice.last),
  );

  if (practice.missesInARow >= MISSES_BEFORE_EASY) {
    const all = [...met, ...reviewable];
    const best = Math.max(0, ...all.map(({ level }) => level));
    if (best >= KNOWN_LEVEL) return pick(all.filter(({ level }) => level === best), random).fact;
  }

  // Easier tables only get an occasional turn, or old slips would crowd out this garden's own facts.
  const lookBack = practice.answered % REVIEW_EVERY === REVIEW_EVERY - 1 ? mostDue(practice, reviewable) : undefined;
  const due = lookBack ?? mostDue(practice, met);
  if (due) return due;

  // Saves from before the number pad hold facts put off for a long time after a possible guess.
  // Every other turn proves one of those, mixed in with new facts.
  const unchecked = met.filter((entry) => !entry.proven && entry.due > practice.answered + WAIT_TO_PROVE);
  if (unchecked.length > 0 && practice.answered % 2 === 0) return pick(unchecked, random).fact;

  const learning = own.filter((fact) => (practice.facts[keyOf(fact)]?.level ?? KNOWN_LEVEL) < REMEMBER_LEVEL);
  // The next few in teaching order, so questions don't march up the table.
  if (unmet.length > 0 && learning.length < MAX_LEARNING) return pick(unmet.slice(0, 3), random);

  if (met.length > 0) return met.reduce((a, b) => (b.due < a.due ? b : a)).fact;
  return unmet[0]!;
}

interface Met extends FactRecord {
  fact: Fact;
}

function metAmong(practice: Practice, facts: readonly Fact[]): Met[] {
  return facts.flatMap((fact) => {
    const record = practice.facts[keyOf(fact)];
    return record ? [{ fact, ...record }] : [];
  });
}

/** Least known first, then whichever has waited longest. */
function mostDue(practice: Practice, met: readonly Met[]): Fact | undefined {
  return met
    .filter((entry) => entry.due <= practice.answered)
    .sort((a, b) => a.level - b.level || a.due - b.due)[0]?.fact;
}

/** Depends only on the saved practice, so a question reopened later is the same kind. */
function stepFor(practice: Practice, fact: Fact): Step {
  const record = practice.facts[keyOf(fact)];
  const level = record?.level ?? startingLevel(practice, fact);
  if (level === 1) return "see";
  if (level === COUNT_LEVEL) return "count";

  const records = Object.values(practice.facts);
  const knownFacts = records.filter((other) => other.level >= KNOWN_LEVEL).length;
  const puzzleTurn = practice.answered % PUZZLE_EVERY === PUZZLE_EVERY - 1 && knownFacts >= KNOWN_BEFORE_PUZZLES;
  // Puzzles have choices, so they never stand in for a proof that is due.
  if (puzzleTurn && fact.rows > 1 && (!record || record.proven)) return "missing";
  if (level >= KNOWN_LEVEL) return "prove";
  return !record && records.filter((other) => other.proven).length >= PROVEN_BEFORE_STRAIGHT_IN ? "prove" : "remember";
}

/** Warm-up tables begin with recall. Other tables build a couple of facts, then count. */
function startingLevel(practice: Practice, fact: Fact): number {
  if (WARM_UP_TABLES.includes(fact.columns)) return REMEMBER_LEVEL;
  const met = factsIn(fact.columns).filter((other) => practice.facts[keyOf(other)]).length;
  return met < SEE_FIRST ? 1 : COUNT_LEVEL;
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
