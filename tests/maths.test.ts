import { describe, expect, test } from "vitest";
import { choicesFor } from "../src/core/maths/choices";
import { type Fact, TABLES, factsIn, skipCount } from "../src/core/maths/facts";
import {
  type Practice,
  type Question,
  newPractice,
  nextQuestion,
  readPractice,
  recordAnswer,
  tableProgress,
} from "../src/core/maths/practice";

const ALL = TABLES.flatMap(factsIn);

/** A repeatable stand-in for Math.random (mulberry32). */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays `count` questions with a pretend child. */
function play(count: number, knows: (q: Question, random: () => number) => boolean, seed = 1, start = newPractice()) {
  const random = seeded(seed);
  let practice: Practice = start;
  const asked: (Question & { right: boolean })[] = [];
  for (let i = 0; i < count; i++) {
    const question = nextQuestion(practice, random);
    const right = knows(question, random);
    asked.push({ ...question, right });
    practice = recordAnswer(practice, question, right);
  }
  return { practice, asked };
}
const is = (rows: number, columns: number) => (q: Fact) => q.rows === rows && q.columns === columns;

test("3 rows of 4 counts 4, 8, 12", () => {
  expect(skipCount({ rows: 3, columns: 4 })).toEqual([4, 8, 12]);
});

describe("choices", () => {
  test("every fact always gets three different answers above zero, exactly one right", () => {
    const random = seeded(7);
    for (const fact of ALL) {
      for (let i = 0; i < 50; i++) {
        const choices = choicesFor(fact, random);
        expect(choices).toHaveLength(3);
        expect(new Set(choices).size).toBe(3);
        expect(choices.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
        expect(choices.filter((n) => n === fact.rows * fact.columns)).toHaveLength(1);
      }
    }
  });

  test("the right answer gives nothing away by position or size", () => {
    const random = seeded(3);
    const place = [0, 0, 0];
    const size = [0, 0, 0];
    const total = 200 * ALL.length;
    for (let i = 0; i < 200; i++) {
      for (const fact of ALL) {
        const choices = choicesFor(fact, random);
        const answer = fact.rows * fact.columns;
        place[choices.indexOf(answer)]!++;
        size[choices.filter((n) => n < answer).length]!++;
      }
    }
    for (const n of place) expect(n / total).toBeCloseTo(1 / 3, 1);
    for (const n of size) expect(n / total).toBeCloseTo(1 / 3, 1);
  });
});

describe("practice", () => {
  test("warm-up tables come first, as quick recall", () => {
    const { asked } = play(20, () => true);
    expect(asked.every((q) => [2, 5, 10].includes(q.columns) && q.step === "remember")).toBe(true);
  });

  test("a new table is seen, then counted, then remembered", () => {
    const { asked } = play(400, () => true);
    const first = asked.filter(is(3, 4)).slice(0, 3);
    expect(first.map((q) => q.step)).toEqual(["see", "count", "remember"]);
  });

  test("a child who knows everything meets every fact, in teaching order", () => {
    const { asked, practice } = play(700, () => true);
    const order = [...new Set(asked.map((q) => q.columns))];
    expect(order).toEqual([...TABLES]);
    expect(tableProgress(practice).every((t) => t.met === t.total)).toBe(true);
  });

  test("a missed fact comes back within a few questions, with the picture", () => {
    const { asked } = play(12, (q) => !is(2, 2)(q));
    const [first, second] = asked.flatMap((q, i) => (is(2, 2)(q) ? [i] : []));
    expect(second! - first!).toBeLessThanOrEqual(4);
    expect(asked[second!]!.step).toBe("see");
  });

  test("a fact that is always missed is asked far more than the others", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { asked } = play(150, (q) => !is(7, 5)(q), seed);
      const hard = asked.filter(is(7, 5)).length;
      const others = asked.filter((q) => !is(7, 5)(q));
      const average = others.length / new Set(others.map((q) => `${q.rows}x${q.columns}`)).size;
      expect(hard).toBeGreaterThan(average * 3);
    }
  });

  test("the same question is never asked twice running, however it goes", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { asked } = play(200, (_, random) => random() < (seed % 11) / 10, seed);
      for (let i = 1; i < asked.length; i++) expect(is(asked[i]!.rows, asked[i]!.columns)(asked[i - 1]!)).toBe(false);
    }
  });

  test("new facts wait while several are still being learned", () => {
    const { asked } = play(60, () => false);
    expect(new Set(asked.map((q) => `${q.rows}x${q.columns}`)).size).toBeLessThanOrEqual(4);
  });

  test("after two misses running, the next question is one she knows", () => {
    let { practice } = play(10, () => true);
    const known = new Set(Object.keys(practice.facts));
    practice = recordAnswer(practice, { rows: 6, columns: 3 }, false);
    practice = recordAnswer(practice, { rows: 7, columns: 3 }, false);
    for (let seed = 0; seed < 20; seed++) {
      const q = nextQuestion(practice, seeded(seed));
      expect(known.has(`${q.rows}x${q.columns}`)).toBe(true);
    }
  });

  test("a child who learns gradually gets most questions right and moves on", () => {
    for (let seed = 1; seed <= 20; seed++) {
      // Knows the warm-up tables fairly well. Learns others a little each time.
      const seen = new Map<string, number>();
      const { asked, practice } = play(300, (q, random) => {
        const key = `${q.rows}x${q.columns}`;
        const times = (seen.get(key) ?? 0) + 1;
        seen.set(key, times);
        const warmUp = [2, 5, 10].includes(q.columns);
        return random() < Math.min(0.95, (warmUp ? 0.8 : 0.5) + times * 0.08 + (q.step === "remember" ? 0 : 0.15));
      }, seed);
      expect(asked.filter((q) => q.right).length / asked.length).toBeGreaterThan(0.7);
      expect(tableProgress(practice).find((t) => t.table === 3)!.met).toBeGreaterThan(5);
    }
  });

  test("a level can be limited to chosen tables", () => {
    let practice = newPractice();
    const random = seeded(5);
    for (let i = 0; i < 100; i++) {
      const q = nextQuestion(practice, random, [3]);
      expect(q.columns).toBe(3);
      practice = recordAnswer(practice, q, i % 3 > 0);
    }
    expect(() => nextQuestion(practice, random, [])).toThrow();
  });

  test("recording an answer leaves the earlier practice unchanged", () => {
    const before = newPractice();
    recordAnswer(before, { rows: 1, columns: 2 }, true);
    expect(before).toEqual(newPractice());
  });
});

describe("reading saved practice", () => {
  const { practice } = play(120, (_, random) => random() < 0.8);

  test("practice survives a save exactly, and carries on the same", () => {
    const loaded = readPractice(JSON.parse(JSON.stringify(practice)))!;
    expect(loaded).toEqual(practice);
    expect(nextQuestion(loaded, seeded(9))).toEqual(nextQuestion(practice, seeded(9)));
  });

  test.each([
    ["nothing", null],
    ["a list", []],
    ["no facts", { answered: 1, missesInARow: 0, last: null }],
    ["a negative count", { ...practice, answered: -1 }],
    ["a level too high", { ...practice, facts: { "1x2": { level: 99, due: 0 } } }],
    ["a level that is text", { ...practice, facts: { "1x2": { level: "3", due: 0 } } }],
    ["a fractional level", { ...practice, facts: { "1x2": { level: 1.5, due: 0 } } }],
  ])("%s is refused", (_, raw) => {
    expect(readPractice(raw)).toBeUndefined();
  });

  test("unknown facts are dropped and a far-off due date is pulled in", () => {
    const raw = { answered: 10, missesInARow: 0, last: "99x99", facts: { "99x99": 1, "1x2": { level: 4, due: 1e12 } } };
    expect(readPractice(raw)).toEqual({ answered: 10, missesInARow: 0, last: null, facts: { "1x2": { level: 4, due: 35 } } });
  });
});
