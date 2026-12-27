import { type Fact, type Random, answerTo, shuffle } from "./facts";

/**
 * Answers to choose from, shuffled, with exactly one right. The wrong ones are
 * mistakes children really make. How many of them are smaller than the answer
 * is random too, so "never pick the smallest" doesn't work as a trick.
 */
export function choicesFor(fact: Fact, random: Random = Math.random, count = 3): number[] {
  const { rows, columns } = fact;
  const answer = answerTo(fact);
  const likely = shuffle(
    [
      answer - columns, // one row too few
      answer + columns, // one row too many
      answer - rows, // one too few in each row
      answer + rows, // one too many in each row
      rows + columns, // added instead of multiplied
    ],
    random,
  );
  const nearby = shuffle([-4, -3, -2, -1, 1, 2, 3, 4].map((gap) => answer + gap), random);
  const candidates = [...new Set([...likely, ...nearby])];
  const smaller = candidates.filter((n) => n > 0 && n < answer);
  const larger = candidates.filter((n) => n > answer);

  const below = Math.min(smaller.length, Math.floor(random() * count));
  return shuffle([answer, ...smaller.slice(0, below), ...larger.slice(0, count - 1 - below)], random);
}
