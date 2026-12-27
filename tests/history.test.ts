import { expect, test } from "vitest";
import { type Answer, HISTORY_LIMIT, addAnswer, byQuestion, readHistory, toCsv, typicalSeconds } from "../src/core/maths/history";
import { duration, insights } from "../src/core/maths/report";

const answer = (rows: number, columns: number, seconds: number, firstTime = true): Answer => ({
  rows,
  columns,
  step: "remember",
  seconds,
  firstTime,
  at: new Date(2026, 11, 27, 9, 5).getTime(),
});

test("one long pause doesn't change the usual time", () => {
  expect(typicalSeconds([answer(2, 5, 3), answer(2, 5, 4), answer(2, 5, 120)])).toBe(4);
  expect(typicalSeconds([answer(2, 5, 3), answer(2, 5, 5)])).toBe(4);
  expect(typicalSeconds([])).toBe(0);
});

test("answers are grouped by question, keeping 3 × 4 apart from 4 × 3", () => {
  expect(byQuestion([answer(3, 4, 6), answer(4, 3, 9), answer(3, 4, 10, false)])).toEqual([
    { rows: 3, columns: 4, asked: 2, firstTimeRight: 1, typical: 8 },
    { rows: 4, columns: 3, asked: 1, firstTimeRight: 1, typical: 9 },
  ]);
});

test("only the most recent answers are kept", () => {
  let history: Answer[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) history = addAnswer(history, answer(2, 5, i % 100));
  expect(history).toHaveLength(HISTORY_LIMIT);
  expect(history[0]!.seconds).toBe(5);
});

test("damaged entries are left out and good ones kept", () => {
  const good = answer(2, 5, 3);
  const bad = [null, 3, "<b>", { ...good, rows: 99 }, { ...good, step: "<img>" }, { ...good, seconds: -1 }, { ...good, seconds: 1e9 },
    { ...good, seconds: "3" }, { ...good, at: 1e20 }, { ...good, firstTime: "yes" }];
  expect(readHistory([...bad, { ...good, extra: 1 }])).toEqual([good]);
  expect(readHistory("x")).toEqual([]);
  expect(readHistory(undefined)).toEqual([]);
});

test("the spreadsheet has one line per answer", () => {
  expect(toCsv([{ ...answer(3, 4, 6.25, false), rushed: true }])).toBe(
    "Date,Time,Question,Step,Seconds,Right first time,Asked for help,Quick guess\r\n2026-12-27,09:05,3 x 4,remember,6.3,no,no,yes\r\n",
  );
});

test("patterns are pointed out only once there are enough answers", () => {
  const few = [answer(2, 5, 3), answer(3, 4, 20, false)];
  expect(insights(few)).toEqual(["After about ten questions, patterns will be pointed out here."]);
  const many = [1, 2, 3, 4, 5].flatMap(() => [answer(2, 5, 3), answer(3, 4, 20, false)]);
  expect(insights(many)).toEqual([
    "Takes longest on 3 × 4: usually 20 s.",
    "Most missed: 3 × 4, not right first time on 5 of 5 tries.",
    "Quickest table: the 5 times table, usually 3 s.",
  ]);
});

test("times read naturally", () => {
  expect([4.4, 59.7, 60, 95].map(duration)).toEqual(["4 s", "1 min", "1 min", "1 min 35 s"]);
});

test("quick guesses and number pad results are pointed out", () => {
  const guesses = [1, 2, 3, 4].map((): Answer => ({ ...answer(2, 5, 4, false), rushed: true }));
  const pad = [1, 2, 3, 4, 5, 6].map((n): Answer => ({ ...answer(3, 5, 6, n > 3), step: "prove" }));
  const text = insights([...guesses, ...pad]);
  expect(text).toContain("4 of 7 misses were within 2.5 seconds, which often means a guess.");
  expect(text).toContain("On the number pad, with no choices: 50% right first time.");
});

test("help and quick guesses survive a save, and nonsense there is ignored", () => {
  const helped: Answer = { ...answer(2, 5, 3, false), helped: true };
  expect(readHistory([helped, { ...answer(2, 5, 3), rushed: "yes" }])).toEqual([helped, answer(2, 5, 3)]);
});
