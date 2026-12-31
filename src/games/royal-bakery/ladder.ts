import type { Random } from "../../core/maths/facts";

export interface Skill {
  /** Permanent: save files use it. */
  id: string;
  name: string;
  /** Makes a new sum. Easier numbers come on earlier rungs. */
  make(random: Random, rung: number): Sum;
  fits(sum: Sum): boolean;
}

/** Paying: a coins, b is 0. Adding: a + b. Change: a is paid, b is the bill. Times: a things at b each. Sharing: a things in b boxes. */
export interface Sum {
  a: number;
  b: number;
}

/** A whole number from low to high, both included. */
const between = (random: Random, low: number, high: number) => low + Math.floor(random() * (high - low + 1));

function adding(low: number, high: number, biggest: number) {
  return {
    make(random: Random): Sum {
      const total = between(random, low + 1, high);
      const a = between(random, Math.max(1, total - biggest), Math.min(biggest, total - 1));
      return { a, b: total - a };
    },
    fits: ({ a, b }: Sum) => a >= 1 && b >= 1 && a <= biggest && b <= biggest && a + b >= low && a + b <= high,
  };
}

function change(paid: number, low: number, high: number) {
  return {
    make: (random: Random): Sum => ({ a: paid, b: between(random, low, high) }),
    fits: ({ a, b }: Sum) => a === paid && b >= low && b <= high,
  };
}

const oneOf = <T>(random: Random, items: readonly T[]) => items[Math.floor(random() * items.length)]!;
const PRICES_EACH = [2, 3, 4, 5, 10];

/** In the order they are learned. Add new ones at the end only: progress is saved as a position in this list. */
export const SKILLS: readonly Skill[] = [
  {
    id: "pay",
    name: "Count out coins",
    make: (random, rung) => ({ a: rung === 0 ? between(random, 3, 5) : rung === 1 ? between(random, 6, 9) : between(random, 11, 19), b: 0 }),
    fits: ({ a, b }) => a >= 1 && a <= 19 && b === 0,
  },
  { id: "add-10", name: "Add up to 10", ...adding(4, 10, 9) },
  { id: "add-20", name: "Add up to 20", ...adding(11, 20, 10) },
  { id: "change-10", name: "Change from 10", ...change(10, 2, 9) },
  { id: "change-20", name: "Change from 20", ...change(20, 5, 18) },
  {
    id: "times",
    name: "Multiply",
    make: (random, rung) => ({ a: between(random, 2, rung === 0 ? 5 : 9), b: oneOf(random, PRICES_EACH) }),
    fits: ({ a, b }) => a >= 2 && a <= 9 && PRICES_EACH.includes(b),
  },
  {
    id: "add-100",
    name: "Add up to 100",
    // First adding whole tens, then any two numbers.
    make(random, rung) {
      if (rung === 0) return { a: between(random, 11, 59), b: between(random, 1, 4) * 10 };
      const a = between(random, 12, 65);
      return { a, b: between(random, 11, Math.min(35, 100 - a)) };
    },
    fits: ({ a, b }) => a >= 10 && b >= 10 && a + b > 20 && a + b <= 100,
  },
  {
    id: "change-100",
    name: "Change from 100",
    make(random, rung) {
      const a = oneOf(random, [50, 100]);
      return { a, b: rung === 0 ? between(random, 1, a / 10 - 1) * 10 : between(random, 6, a - 6) };
    },
    fits: ({ a, b }) => (a === 50 || a === 100) && b >= 1 && b < a,
  },
  {
    id: "share",
    name: "Share equally",
    make(random, rung) {
      const b = between(random, 2, rung === 0 ? 4 : 5);
      return { a: b * between(random, 2, rung === 0 ? 5 : 10), b };
    },
    fits: ({ a, b }) => b >= 2 && b <= 5 && a % b === 0 && a / b >= 2 && a / b <= 10,
  },
];

export type Kind = "pay" | "add" | "change" | "times" | "share";
/** What sort of sum a skill asks. */
export const kindOf = (skill: number) => SKILLS[skill]!.id.split("-")[0] as Kind;

/** Each skill has three rungs: with coins to count (or, for change, to hand over), in her head with choices, then on the number pad. */
export const RUNGS = 3;
export const WITH_COINS = 0;
export const NUMBER_PAD = 2;

export interface Order extends Sum {
  /** Position in SKILLS. */
  skill: number;
  rung: number;
  /** Only "climb" orders move her up. The others look back at something met before. */
  kind: "climb" | "review" | "again";
}

export type Result = "right" | "missed" | "helped";

export interface SkillStats {
  asked: number;
  firstTime: number;
  helped: number;
}

export interface Ladder {
  /** The skill being learned. SKILLS.length when every one is learned. */
  skill: number;
  rung: number;
  answered: number;
  missesInARow: number;
  /** Sums missed or helped with, to ask again without help. */
  again: (Sum & { skill: number; due: number })[];
  last: string | null;
  /** By skill id. */
  stats: Record<string, SkillStats>;
}

const ASK_AGAIN_AFTER = 3;
const MOST_TO_REPEAT = 12;
/** One order in this many looks back at an earlier skill. */
const REVIEW_EVERY = 4;
const MISSES_BEFORE_EASIER = 3;

export function newLadder(): Ladder {
  return { skill: 0, rung: 0, answered: 0, missesInARow: 0, again: [], last: null, stats: {} };
}

const keyOf = ({ skill, a, b }: Sum & { skill: number }) => `${skill}:${a}:${b}`;

export function answerTo({ skill, a, b }: Order): number {
  switch (kindOf(skill)) {
    case "change":
      return a - b;
    case "times":
      return a * b;
    case "share":
      return a / b;
    default:
      return a + b;
  }
}

/** A sum as it would be written down. */
export function written({ skill, a, b }: Pick<Order, "skill" | "a" | "b">): string {
  const signs = { add: "+", change: "−", times: "×", share: "÷" };
  const kind = kindOf(skill);
  return kind === "pay" ? `Pay ${a}` : `${a} ${signs[kind]} ${b}`;
}

export function isOrder({ skill, a, b, rung }: Order): boolean {
  return isCount(skill) && SKILLS[skill] !== undefined && [a, b].every(Number.isSafeInteger) && SKILLS[skill].fits({ a, b }) && [0, 1, 2].includes(rung);
}

export function nextOrder(ladder: Ladder, random: Random): Order {
  const due = ladder.again.find((sum) => sum.due <= ladder.answered && keyOf(sum) !== ladder.last);
  if (due) return { skill: due.skill, a: due.a, b: due.b, rung: Math.max(1, ladder.skill > due.skill ? NUMBER_PAD : ladder.rung), kind: "again" };

  const { skill, rung } = ladder;
  if (skill > 0 && ladder.missesInARow >= MISSES_BEFORE_EASIER) return fresh(ladder, random, skill - 1, 1, "review");
  if (skill >= SKILLS.length) {
    // Everything is learned: mostly the harder ones, on the number pad.
    return lookBack(ladder, random, 1 + Math.floor(random() * (SKILLS.length - 1)));
  }
  if (skill > 0 && ladder.answered % REVIEW_EVERY === REVIEW_EVERY - 1) {
    return lookBack(ladder, random, Math.floor(random() * skill));
  }
  return fresh(ladder, random, skill, rung, "climb");
}

/** A look back is on the number pad, but half of the change sums use the cash drawer. */
function lookBack(ladder: Ladder, random: Random, skill: number): Order {
  const order = fresh(ladder, random, skill, NUMBER_PAD, "review");
  return kindOf(skill) === "change" && random() < 0.5 ? { ...order, rung: WITH_COINS } : order;
}

function fresh(ladder: Ladder, random: Random, skill: number, rung: number, kind: Order["kind"]): Order {
  let order: Order;
  let tries = 0;
  do order = { skill, rung, kind, ...SKILLS[skill]!.make(random, rung) };
  while (keyOf(order) === ladder.last && ++tries < 20);
  return order;
}

export function recordResult(ladder: Ladder, order: Order, result: Result): Ladder {
  const answered = ladder.answered + 1;
  const missesInARow = result === "missed" ? ladder.missesInARow + 1 : 0;
  const key = keyOf(order);
  const again = ladder.again.filter((sum) => keyOf(sum) !== key);
  if (result !== "right") again.push({ skill: order.skill, a: order.a, b: order.b, due: answered + ASK_AGAIN_AFTER });

  let { skill, rung } = ladder;
  if (order.kind === "climb" && order.skill === skill) {
    if (result === "right") rung += 1;
    // One miss may be a slip. Another, or asking for help, brings some support back.
    else if (result === "helped" || missesInARow >= 2) rung = Math.max(0, rung - 1);
    if (rung === RUNGS) {
      skill += 1;
      rung = 0;
    }
  }

  const { id } = SKILLS[order.skill]!;
  const before = (Object.hasOwn(ladder.stats, id) && ladder.stats[id]) || { asked: 0, firstTime: 0, helped: 0 };
  const stats = {
    ...ladder.stats,
    [id]: {
      asked: before.asked + 1,
      firstTime: before.firstTime + (result === "right" ? 1 : 0),
      helped: before.helped + (result === "helped" ? 1 : 0),
    },
  };
  return { skill, rung, answered, missesInARow, again: again.slice(-MOST_TO_REPEAT), last: key, stats };
}

/**
 * Close answers to pick from. The right one is equally likely to be the
 * smallest, the biggest or in between, so its place gives nothing away.
 */
export function choicesFor(order: Order, random: Random): number[] {
  const answer = answerTo(order);
  const count = order.rung === WITH_COINS ? 3 : 4;
  const big = SKILLS[order.skill]!.id.endsWith("-100");
  // Mistakes children really make: one group too few or too many, or a ten forgotten.
  const gap = kindOf(order.skill) === "times" ? () => order.b : big ? () => oneOf(random, [1, 10, 10]) : () => between(random, 1, 2);
  const smallest = kindOf(order.skill) === "times" ? order.b : 1;
  const below = Math.min(Math.floor((answer - 1) / smallest), Math.floor(random() * count));
  const numbers = [answer];
  for (let i = 0, n = answer; i < below; i++) {
    const room = n - 1 - (below - i - 1);
    n -= Math.min(room, gap());
    numbers.push(n);
  }
  for (let i = below + 1, n = answer; i < count; i++) {
    n += gap();
    numbers.push(n);
  }
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j]!, numbers[i]!];
  }
  return numbers;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
export const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Checks a saved ladder. Returns undefined if it cannot be used. */
export function readLadder(raw: unknown): Ladder | undefined {
  if (!isRecord(raw)) return undefined;
  const { skill, rung, answered, missesInARow, last } = raw;
  if (!isCount(skill) || !isCount(rung) || !isCount(answered) || !isCount(missesInARow)) return undefined;
  if (skill > SKILLS.length || rung >= RUNGS) return undefined;

  const again = (Array.isArray(raw.again) ? raw.again : []).flatMap((entry: unknown) => {
    if (!isRecord(entry) || !isCount(entry.skill) || !isCount(entry.due)) return [];
    const sum = { skill: entry.skill, a: entry.a as number, b: entry.b as number };
    if (!isOrder({ ...sum, rung: 0, kind: "again" })) return [];
    return [{ ...sum, due: Math.min(entry.due, answered + ASK_AGAIN_AFTER) }];
  });
  const stats: Ladder["stats"] = {};
  for (const { id } of SKILLS) {
    const entry = isRecord(raw.stats) && Object.hasOwn(raw.stats, id) ? raw.stats[id] : undefined;
    if (!isRecord(entry) || !isCount(entry.asked) || !isCount(entry.firstTime) || !isCount(entry.helped)) continue;
    if (entry.asked === 0 || entry.firstTime + entry.helped > entry.asked) continue;
    stats[id] = { asked: entry.asked, firstTime: entry.firstTime, helped: entry.helped };
  }
  return { skill, rung, answered, missesInARow, again: again.slice(-MOST_TO_REPEAT), last: typeof last === "string" ? last : null, stats };
}
