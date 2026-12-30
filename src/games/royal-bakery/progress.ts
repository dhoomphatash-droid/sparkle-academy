import { CUSTOMERS } from "./customers";
import { type Decor, readDecor, readOwned } from "./decor";
import { FIRST_GOODS, GOODS } from "./goods";
import { type Ladder, type Order, isCount, isOrder, kindOf, newLadder, readLadder } from "./ladder";
import { LONGEST_SECONDS, type Sale, readSales } from "./sales";

export const CUSTOMERS_PER_DAY = 8;
/** A gift arrives after these many customers, to break up the sums. */
export const GIFTS: readonly number[] = [4, 8];

/** After these many customers, someone asks for something to decorate. */
export const SPECIAL_AFTER = 6;

export interface Current {
  order: Order;
  /** Positions in GOODS and CUSTOMERS. */
  items: number[];
  customer: number;
  missed: boolean;
  helped: boolean;
  /** Time spent on it before the game was closed. */
  seconds?: number;
  rushed?: true;
}

export interface BakeryProgress {
  ladder: Ladder;
  /** Royal coins to spend on the shop. */
  coins: number;
  /** How many of GOODS the shop sells. */
  goods: number;
  /** Customers served today, and the coins they paid. */
  served: number;
  today: number;
  days: number;
  /** A gift is waiting to be opened. */
  gift: boolean;
  /** A special order is waiting to be made. */
  special: boolean;
  open: boolean;
  /** The customer at the counter, so closing the game can't be used to skip one. */
  current: Current | null;
  /** Decorations bought, and the ones on show. */
  owned: string[];
  decor: Decor;
  /** Finished customers, for the parents' page. */
  sales: Sale[];
}

export function newBakery(): BakeryProgress {
  return { ladder: newLadder(), coins: 0, goods: FIRST_GOODS, served: 0, today: 0, days: 0, gift: false, special: false, open: false, current: null, owned: [], decor: {}, sales: [] };
}

export function readBakery(raw: unknown): BakeryProgress | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const saved = raw as Partial<Record<keyof BakeryProgress, unknown>>;
  const ladder = readLadder(saved.ladder);
  const { coins, goods, served, today, days } = saved;
  if (!ladder || !isCount(coins) || !isCount(goods) || !isCount(served) || !isCount(today) || !isCount(days)) return undefined;
  if (served > CUSTOMERS_PER_DAY || goods < FIRST_GOODS || goods > GOODS.length) return undefined;
  const owned = readOwned(saved.owned);
  return {
    ladder,
    coins,
    goods,
    served,
    today,
    days,
    gift: saved.gift === true,
    special: saved.special === true,
    open: saved.open === true,
    current: readCurrent(saved.current),
    owned,
    decor: readDecor(saved.decor, owned),
    sales: readSales(saved.sales),
  };
}

/** A damaged order is simply replaced by a new one. */
function readCurrent(raw: unknown): Current | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { order, items, customer, missed, helped, seconds, rushed } = raw as Record<string, unknown>;
  if (typeof order !== "object" || order === null) return null;
  const { skill, a, b, rung, kind } = order as Order;
  if (!["climb", "review", "again"].includes(kind) || !isOrder({ skill, a, b, rung, kind })) return null;
  if (!Array.isArray(items) || items.length !== itemsNeeded(skill) || !items.every((i) => isCount(i) && i < GOODS.length)) return null;
  if (!isCount(customer) || customer >= CUSTOMERS.length) return null;
  return { order: { skill, a, b, rung, kind }, items: [...items], customer, missed: missed === true, helped: helped === true, ...(typeof seconds === "number" && seconds >= 0 && seconds <= LONGEST_SECONDS && { seconds }), ...(rushed === true && { rushed: true as const }) };
}

/** Adding needs two things to buy. */
export function itemsNeeded(skill: number): number {
  return kindOf(skill) === "add" ? 2 : 1;
}
