import { type Fact, type Random, answerTo, shuffle } from "./facts";

/**
 * Answers to choose from, shuffled, with exactly one right. The wrong ones are
 * mistakes children really make. How many of them are smaller than the answer
 * is random too, so "never pick the smallest" doesn't work as a trick.
 */
export function choicesFor(fact: Fact, random: Random = Math.random, count = 3): number[] {
  const { rows, columns } = fact;
  const answer = answerTo(fact);
  // One or two rows too few or too many.
  const sameTable = [-2, -1, 1, 2].map((gap) => answer + gap * columns);
  const others = [answer - rows, answer + rows]; // one too few or too many in each row
  if (answer <= 20) others.push(rows + columns); // added instead of multiplied; too easy to rule out when larger
  // Fives and tens end in 5 or 0, so anything else would give the answer away.
  const likely =
    columns % 5 === 0 ? [...shuffle(sameTable, random), ...shuffle(others, random)] : shuffle([...sameTable, ...others], random);
  return mix(answer, [...likely, ...nearby(answer, random)], random, count);
}

/** Choices for "? × 5 = 35": how many rows there are. */
export function rowChoicesFor({ rows }: Fact, random: Random = Math.random, count = 4): number[] {
  return mix(rows, nearby(rows, random), random, count);
}

function nearby(answer: number, random: Random): number[] {
  return shuffle([-4, -3, -2, -1, 1, 2, 3, 4].map((gap) => answer + gap), random);
}

function mix(answer: number, wrong: readonly number[], random: Random, count: number): number[] {
  const candidates = [...new Set(wrong)];
  const smaller = candidates.filter((n) => n > 0 && n < answer);
  const larger = candidates.filter((n) => n > answer);
  const below = Math.min(smaller.length, Math.floor(random() * count));
  return shuffle([answer, ...smaller.slice(0, below), ...larger.slice(0, count - 1 - below)], random);
}
