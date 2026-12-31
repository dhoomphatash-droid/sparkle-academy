import { type Order, kindOf } from "./ladder";

const LOOKS = {
  1: { size: 25, fill: "#c98350", edge: "#8a4f27" },
  5: { size: 30, fill: "#d9dfe8", edge: "#7f8a99" },
  10: { size: 35, fill: "#ffd36b", edge: "#b87f00" },
  50: { size: 36, fill: "#ff9db8", edge: "#a33d5c" },
  100: { size: 37, fill: "#bfe6ff", edge: "#2f7fae" },
} as const;
export type CoinValue = keyof typeof LOOKS;
/** The coins she pays with. Customers also bring bigger ones. */
export const COINS: readonly CoinValue[] = [1, 5, 10];
/** The cash drawer has a big coin too when a customer pays with a hundred. */
export const drawerFor = (paid: number): readonly CoinValue[] => (paid === 100 ? [...COINS, 50] : COINS);
/** The fewest coins that make an amount. */
export function fewestCoins(amount: number, coins: readonly CoinValue[]): number {
  let count = 0;
  for (const value of [...coins].reverse()) {
    count += Math.floor(amount / value);
    amount %= value;
  }
  return count;
}
/** Counting up to what was paid: the next round ten first, then the rest. */
export function nextStop(reached: number, paid: number): number {
  return reached % 10 === 0 ? paid : Math.min(paid, reached + 10 - (reached % 10));
}
export const COIN_NAMES: Record<CoinValue, string> = { 1: "bronze", 5: "silver", 10: "gold", 50: "ruby", 100: "diamond" };

/** What a customer hands over: one big coin, or gold ones. */
export const paidWith = (amount: number): CoinValue[] => (amount === 50 || amount === 100 ? [amount] : Array<CoinValue>(amount / 10).fill(10));

/** A royal coin: each value has its own number, size and colour. */
export function coin(value: CoinValue, x = 0, y = 0): string {
  const { size, fill, edge } = LOOKS[value];
  const text = value === 100 ? 28 : size;
  return `<g transform="translate(${x} ${y})"><circle r="${size - 2}" fill="${fill}" stroke="${edge}" stroke-width="4"/>
    <text y="${text * 0.36}" text-anchor="middle" font-size="${text}" font-weight="800" fill="#3a1d12">${value}</text></g>`;
}

export const coinPicture = (value: CoinValue) => `<svg viewBox="-38 -38 76 76" aria-hidden="true">${coin(value)}</svg>`;

const CELL = 58;
export const COINS_ACROSS = 10;
const ACROSS = COINS_ACROSS;

/**
 * Sums up to 20: bronze coins in rows of ten. The first group is what she starts from: the
 * first price, or the bill. The second is what gets counted. Null means just
 * looking; a number means she is counting along and has done that many.
 */
export function coinRows(order: Order, counted: number | null): string {
  const paidFor = kindOf(order.skill) === "change";
  const first = paidFor ? order.b : order.a;
  const all = paidFor ? order.a : order.a + order.b;
  const coins = Array.from({ length: all }, (_, i) => {
    const column = i % ACROSS;
    const x = column * CELL + (column >= 5 ? 16 : 0) + CELL / 2;
    const y = Math.floor(i / ACROSS) * CELL + CELL / 2;
    const second = i >= first;
    const done = counted !== null && second && i < first + counted;
    const fill = second ? (done ? "#ffd36b" : "#c98350") : paidFor ? "#d8cbbd" : "#e59aae";
    const edge = second ? (done ? "#b87f00" : "#8a4f27") : paidFor ? "#9c8b7a" : "#a33d5c";
    // Counting starts from the number on the last coin of the first group.
    const label = counted !== null && (done || i === first - 1) ? String(i + 1) : "";
    return `<g class="coin${second ? " second" : ""}${done ? " done" : ""}" transform="translate(${x} ${y})">
      <circle r="24" fill="${fill}" stroke="${edge}" stroke-width="4"${counted !== null && second && !done ? ` stroke-dasharray="7 5"` : ""}/>
      ${label ? `<text y="9" text-anchor="middle" font-size="25" font-weight="800" fill="#3a1d12">${label}</text>` : ""}
      ${!second && paidFor && !label ? `<path d="M-9 0 l6 7 l12 -14" fill="none" stroke="#7a6a59" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    </g>`;
  }).join("");
  const label = paidFor ? `${all} coins. ${first} are for the shop.` : `${first} coins and ${all - first} more`;
  return `<svg class="coins" viewBox="0 0 ${CELL * ACROSS + 16} ${CELL * Math.ceil(all / ACROSS)}" role="img" aria-label="${label}">${coins}</svg>`;
}
