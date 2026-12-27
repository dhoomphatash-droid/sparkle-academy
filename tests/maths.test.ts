import { describe, expect, test } from "vitest";
import { choicesFor, rowChoicesFor } from "../src/core/maths/choices";
import { type Fact, TABLES, factsIn, skipCount } from "../src/core/maths/facts";
import {
  type Practice,
  type Question,
  newPractice,
  nextQuestion,
  questionFor,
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
    practice = recordAnswer(practice, question, right ? "right" : "missed");
  }
  return { practice, asked };
}
const is = (rows: number, columns: number) => (q: Fact) => q.rows === rows && q.columns === columns;

test("3 rows of 4 counts 4, 8, 12", () => {
  expect(skipCount({ rows: 3, columns: 4 })).toEqual([4, 8, 12]);
});

describe("choices", () => {
  test.each([3, 4])("every fact always gets %i different answers above zero, exactly one right", (count) => {
    const random = seeded(7);
    for (const fact of ALL) {
      for (let i = 0; i < 50; i++) {
        const choices = choicesFor(fact, random, count);
        expect(new Set(choices).size).toBe(count);
        expect(choices).toHaveLength(count);
        expect(choices.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
        expect(choices.filter((n) => n === fact.rows * fact.columns)).toHaveLength(1);
      }
    }
  });

  test("fives and tens can't be answered from the last digit", () => {
    const random = seeded(4);
    for (const fact of [...factsIn(5), ...factsIn(10)].filter(({ rows }) => rows > 2)) {
      for (let i = 0; i < 50; i++) {
        const wrong = choicesFor(fact, random, 4).filter((n) => n !== fact.rows * fact.columns);
        expect(wrong.filter((n) => n % fact.columns === 0).length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test("missing-number choices are four different row counts, one right", () => {
    const random = seeded(6);
    for (const fact of ALL) {
      const choices = rowChoicesFor(fact, random);
      expect(new Set(choices).size).toBe(4);
      expect(choices.every((n) => n > 0)).toBe(true);
      expect(choices).toContain(fact.rows);
    }
  });

  test.each([3, 4])("with %i choices, the right answer gives nothing away by position or size", (count) => {
    const random = seeded(3);
    const place = Array(count).fill(0) as number[];
    const size = Array(count).fill(0) as number[];
    const total = 200 * ALL.length;
    for (let i = 0; i < 200; i++) {
      for (const fact of ALL) {
        const choices = choicesFor(fact, random, count);
        const answer = fact.rows * fact.columns;
        place[choices.indexOf(answer)]!++;
        size[choices.filter((n) => n < answer).length]!++;
      }
    }
    for (const n of place) expect(n / total).toBeCloseTo(1 / count, 1);
    for (const n of size) expect(n / total).toBeCloseTo(1 / count, 1);
  });
});

describe("practice", () => {
  test("warm-up tables come first, without the picture or the baby steps", () => {
    const { asked } = play(20, () => true);
    expect(asked.every((q) => [2, 5, 10].includes(q.columns) && ["remember", "missing", "prove"].includes(q.step))).toBe(true);
    expect(asked.slice(0, 10).every((q) => q.rows >= 3)).toBe(true);
  });

  test("a new table starts with two facts to build, then counting", () => {
    const { asked } = play(400, () => true);
    const fours = asked.filter((q) => q.columns === 4);
    const firsts = [...new Map([...fours].reverse().map((q) => [q.rows, q])).values()];
    expect(firsts.filter((q) => q.step === "see")).toHaveLength(2);
    expect(firsts.filter((q) => q.step === "count")).toHaveLength(8);
    const { rows } = fours[0]!;
    expect(asked.filter(is(rows, 4)).slice(0, 4).map((q) => q.step)).toEqual(["see", "count", "remember", "prove"]);
  });

  test("missing-number puzzles begin once some facts are known, and are the same if reopened", () => {
    expect(play(9, () => true).asked.slice(0, 8).every((q) => q.step !== "missing")).toBe(true);
    const { asked } = play(60, () => true);
    const puzzles = asked.filter((q) => q.step === "missing");
    expect(puzzles.length).toBeGreaterThanOrEqual(5);
    expect(puzzles.every((q) => q.answer === q.rows && q.total === q.rows * q.columns)).toBe(true);
    for (let n = 0; n < 60; n++) {
      const { practice } = play(n, () => true);
      const next = nextQuestion(practice, seeded(1));
      expect(questionFor(practice, next).step).toBe(next.step);
    }
  });

  test("a child who knows everything meets every fact, in teaching order", () => {
    const { asked, practice } = play(700, () => true);
    const order = [...new Set(asked.map((q) => q.columns))];
    // The warm-up tables are mixed together, so any of them may be first.
    expect(order.slice(0, 3).sort((a, b) => a - b)).toEqual([2, 5, 10]);
    expect(order.slice(3)).toEqual(TABLES.slice(3));
    expect(tableProgress(practice).every((t) => t.met === t.total)).toBe(true);
  });

  test("one miss on an easy fact brings it back soon without help; more misses bring help", () => {
    const { asked } = play(40, (q) => !is(6, 5)(q));
    const turns = asked.flatMap((q, i) => (is(6, 5)(q) ? [i] : []));
    expect(turns[1]! - turns[0]!).toBeLessThanOrEqual(4);
    expect(turns.slice(0, 4).map((i) => asked[i]!.step)).toEqual(["remember", "remember", "count", "see"]);
  });

  const at = (level: number, proven?: true): Practice => ({
    ...newPractice(),
    facts: { "6x7": { level, due: 0, ...(proven && { proven }) } },
  });
  const six = { rows: 6, columns: 7 };

  test("choices alone never prove a fact; the number pad does", () => {
    const recalled = recordAnswer(at(3), six, "right");
    expect(recalled.facts["6x7"]).toEqual({ level: 4, due: 9 });
    expect(questionFor(recalled, six)).toMatchObject({ step: "prove", choices: [], answer: 42 });
    expect(recordAnswer(recalled, six, "right").facts["6x7"]).toMatchObject({ level: 5, proven: true });
  });

  test("a slip on a proven fact keeps the challenge but must be proven again", () => {
    expect(recordAnswer(at(5, true), six, "missed").facts["6x7"]).toEqual({ level: 3, due: 4 });
  });

  test("failing the proof brings back some help", () => {
    expect(recordAnswer(at(4), six, "missed").facts["6x7"]).toEqual({ level: 2, due: 4 });
  });

  test("asking for help brings practice, and isn't counted as a miss", () => {
    const helped = recordAnswer({ ...at(5, true), missesInARow: 2 }, six, "helped");
    expect(helped).toMatchObject({ missesInARow: 0, facts: { "6x7": { level: 2, due: 4 } } });
  });

  test("someone who only guesses proves almost nothing, and someone who knows proves nearly everything", () => {
    const proven = (practice: Practice) => tableProgress(practice).reduce((sum, t) => sum + t.proven, 0);
    let guessed = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const guess = (q: Question, random: () => number) => random() < (q.choices.length ? 1 / q.choices.length : 0.02);
      guessed += proven(play(100, guess, seed).practice);
    }
    expect(guessed / 50).toBeLessThan(1);
    expect(proven(play(100, () => true).practice)).toBeGreaterThan(30);
  });

  test("facts recalled before the number pad existed are checked soon, mixed with new ones", () => {
    const facts = Object.fromEntries(factsIn(2).map(({ rows }) => [`${rows}x2`, { level: 5, due: 160 }]));
    const { asked } = play(24, () => true, 1, { answered: 100, missesInARow: 0, last: null, facts });
    expect(asked.filter((q) => q.columns === 2 && q.step === "prove").length).toBeGreaterThanOrEqual(7);
    expect(asked.filter((q) => q.columns !== 2).length).toBeGreaterThanOrEqual(8);
  });

  test("children who slip on 3 in 10 easy sums still get big sums and few pictures", () => {
    const children = 100;
    let pictures = 0;
    let big = 0;
    for (let seed = 1; seed <= children; seed++) {
      const random = seeded(seed);
      let practice = newPractice();
      for (let i = 0; i < 60; i++) {
        const question = nextQuestion(practice, random, [2, 5, 10]);
        if (question.step === "see" || question.step === "count") pictures += 1;
        if (question.total > 20) big += 1;
        practice = recordAnswer(practice, question, random() > 0.3 ? "right" : "missed");
      }
    }
    // The first version managed 39% pictures and 14% big sums, which a real child found too easy.
    expect(pictures / (children * 60)).toBeLessThan(0.2);
    expect(big / (children * 60)).toBeGreaterThan(0.4);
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
    expect(new Set(asked.map((q) => `${q.rows}x${q.columns}`)).size).toBeLessThanOrEqual(8);
  });

  test("after three misses running, the next question is one she knows", () => {
    let { practice } = play(10, () => true);
    const known = new Set(Object.keys(practice.facts));
    practice = recordAnswer(practice, { rows: 6, columns: 3 }, "missed");
    practice = recordAnswer(practice, { rows: 7, columns: 3 }, "missed");
    practice = recordAnswer(practice, { rows: 8, columns: 3 }, "missed");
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
      practice = recordAnswer(practice, q, i % 3 > 0 ? "right" : "missed");
    }
    expect(() => nextQuestion(practice, random, [])).toThrow();
  });

  test("recording an answer leaves the earlier practice unchanged", () => {
    const before = newPractice();
    recordAnswer(before, { rows: 1, columns: 2 }, "right");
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
