import { COINS_ACROSS, type CoinValue, coin, coinRows } from "./coins";
import { type Order, answerTo, kindOf } from "./ladder";

type Words = readonly [headline: string, detail: string];

/** How Help me walks through a sum: look first, then one click at a time. */
export interface Guide {
  /** Clicks to finish. */
  steps: number;
  /** Null shows everything; a number shows that many steps done. */
  picture(done: number | null): string;
  /** What the first look shows. */
  first: number | null;
  look: Words;
  start: Words;
  step(done: number): Words;
  /** After a wrong answer. */
  hint: string;
}

interface Told {
  customer: string;
  /** One name for each thing on sale, then the plural of the first. */
  names: string[];
  plural: string;
  drawing: string;
}

const WIDTH = 596;
const HEIGHT = 116;
const frame = (label: string, inside: string) =>
  `<svg class="coins" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${label}">${inside}</svg>`;
const words = (x: number, y: number, size: number, text: string | number) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#3a1d12">${text}</text>`;

export function guideFor(order: Order, { customer, names, plural, drawing }: Told): Guide {
  const { a, b } = order;
  const answer = answerTo(order);
  const kind = kindOf(order.skill);

  if (kind === "times") {
    return {
      steps: a,
      first: null,
      picture: (done) => groups(a, b, done),
      look: ["Look at the coins!", `${a} ${plural}, and ${b} coins for each.`],
      start: [`Let’s count in ${b}s!`, "Click the coins to count each group."],
      step: (done) => [`${done * b}!`, done === a ? "So how many altogether?" : "Keep going!"],
      hint: `Count ${b} coins for each one!`,
    };
  }
  if (kind === "share") {
    return {
      steps: answer,
      first: 0,
      picture: (done) => boxes(b, answer, done ?? answer, drawing),
      look: [`${a} ${plural}, ${b} boxes.`, "Every box gets the same!"],
      start: ["Let’s share them out!", "Click to put one in every box."],
      step: (done) => [`${done} in each box.`, done === answer ? "None left! So how many in each?" : `${a - done * b} left to share.`],
      hint: "Count how many are in one box!",
    };
  }

  const change = kind === "change";
  const from = change ? b : a;
  const big = a > 20 || a + b > 20 && !change;
  const list: CoinValue[] = big ? (change ? upwards(b, a) : [...Array<CoinValue>(Math.floor(b / 10)).fill(10), ...Array<CoinValue>(b % 10).fill(1)]) : Array<CoinValue>(change ? a - b : b).fill(1);
  const totals = list.map((_, i) => list.slice(0, i + 1).reduce((sum: number, value) => sum + value, from));
  const tens = list.filter((value) => value === 10).length;
  const ones = list.length - tens;
  const lots = (count: number, name: string) => (count ? [`${count} ${name}${count === 1 ? "" : "s"}`] : []);
  const last = !change
    ? "So how many altogether?"
    : big
      ? `You counted ${[...lots(tens, "ten"), ...lots(ones, "one")].join(" and ")}. How much is that?`
      : "How many coins did you count?";
  return {
    steps: list.length,
    first: null,
    picture: (done) => (big ? countOn(from, list, totals, done, change) : coinRows(order, done)),
    look: change
      ? [`${customer} gave ${a}.`, `The shop keeps ${b}. We give back the rest!`]
      : ["Look at the coins!", `${a} for the ${names[0]}, and ${b} for the ${names[1]}.`],
    start: [`Start at ${from}.`, change ? `Click the coins to count up to ${a}!` : "Click the other coins to count on!"],
    step: (done) => {
      const reached = totals[done - 1]!;
      if (done === list.length) return [`${reached}!`, last];
      return !big && reached === COINS_ACROSS ? ["10! That’s a full row.", "Keep going!"] : [`${reached}`, "Keep going!"];
    },
    hint: change ? (big ? "Count up the coins to give back!" : "The coins with no tick are the change.") : "Count all the coins!",
  };
}

/** The coins that lead from the bill up to what was paid: ones to the next ten, then tens. */
function upwards(bill: number, paid: number): CoinValue[] {
  const ones = (10 - (bill % 10)) % 10;
  return [...Array<CoinValue>(ones).fill(1), ...Array<CoinValue>((paid - bill - ones) / 10).fill(10)];
}

/** Bigger sums: a number to start from, then tens and ones to count on. */
function countOn(from: number, list: CoinValue[], totals: number[], done: number | null, change: boolean): string {
  const coins = list
    .map((value, i) => {
      const x = 152 + (i % 9) * 50;
      const y = list.length > 9 ? 29 + Math.floor(i / 9) * 58 : HEIGHT / 2;
      const counted = done !== null && i < done;
      const look = counted ? `<circle r="22.5" fill="#fff3c4" stroke="#b87f00" stroke-width="4"/>${words(0, 8, 22, totals[i]!)}` : `<g transform="scale(${value === 10 ? 0.75 : 0.85})">${coin(value)}</g>`;
      return `<g class="coin${counted ? " done" : ""}" transform="translate(${x} ${y})">${look}</g>`;
    })
    .join("");
  const start = `<rect x="6" y="18" width="104" height="80" rx="24" fill="${change ? "#d8cbbd" : "#e59aae"}" stroke="${change ? "#9c8b7a" : "#a33d5c"}" stroke-width="5"/>${words(58, 74, 46, from)}`;
  return frame(`${from}, then coins worth ${totals.at(-1)! - from}`, start + coins);
}

/** One group of coins for each thing bought. */
function groups(count: number, price: number, done: number | null): string {
  const width = Math.min(120, WIDTH / count);
  const left = (WIDTH - width * count) / 2;
  const coins: CoinValue[] = price === 10 || price === 5 ? [price] : Array<CoinValue>(price).fill(1);
  const inside = Array.from({ length: count }, (_, i) => {
    const counted = done !== null && i < done;
    const middle = left + width * (i + 0.5);
    const placed = coins
      .map((value, c) => {
        const alone = coins.length === 1;
        const x = alone ? 0 : c % 2 ? 14 : coins.length === 3 && c === 2 ? 0 : -14;
        const y = alone ? 40 : coins.length === 2 ? 40 : 25 + Math.floor(c / 2) * 29;
        return `<g transform="translate(${x} ${y}) scale(${alone ? 0.75 : 0.54})">${coin(value)}</g>`;
      })
      .join("");
    return `<g class="group${counted ? " done" : ""}" transform="translate(${middle} 0)">
      <rect x="${3 - width / 2}" y="2" width="${width - 6}" height="112" rx="14" fill="${counted ? "#fff3c4" : "#f3e4d6"}" stroke="${counted ? "#b87f00" : "#d9b795"}" stroke-width="3"/>
      ${placed}${counted ? words(0, 105, 27, (i + 1) * price) : ""}</g>`;
  }).join("");
  return frame(`${count} groups of ${price} coins`, inside);
}

/** Boxes that fill up equally. */
function boxes(count: number, most: number, each: number, drawing: string): string {
  const width = WIDTH / count;
  // As many across as makes them biggest.
  const sizeWith = (n: number) => Math.min((width - 24) / n, 98 / Math.ceil(most / n));
  let across = 1;
  for (let n = 2; n <= most; n++) if (sizeWith(n) > sizeWith(across)) across = n;
  const size = sizeWith(across);
  const inside = Array.from({ length: count }, (_, i) => {
    const things = Array.from({ length: each }, (_, n) => {
      const rows = Math.ceil(most / across);
      const x = ((n % across) - (across - 1) / 2) * size;
      const y = 52 + (Math.floor(n / across) - (rows - 1) / 2) * size;
      return `<g class="shared" transform="translate(${x} ${y}) scale(${size / 112})">${drawing}</g>`;
    }).join("");
    return `<g transform="translate(${width * (i + 0.5)} 0)">
      <path d="M${8 - width / 2} 6 V104 q0 8 8 8 H${width / 2 - 16} q8 0 8 -8 V6" fill="#ffe3ec" stroke="#c2477f" stroke-width="5" stroke-linecap="round"/>${things}</g>`;
  }).join("");
  return frame(`${count} boxes with ${each} in each`, inside);
}
