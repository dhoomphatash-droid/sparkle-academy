import { type Order, isOrder, SKILLS, written } from "./ladder";

/** One finished customer, kept for the parents' page. */
export interface Sale {
  skill: number;
  a: number;
  b: number;
  rung: number;
  /** From the question appearing to the right answer, without time away from the page. */
  seconds: number;
  firstTime: boolean;
  helped?: true;
  /** The first choice was wrong and very quick, which usually means a guess. */
  rushed?: true;
  /** When it was finished, in milliseconds since 1970. */
  at: number;
}

/** About sixty shop days. Older sales are dropped to keep saves small. */
export const SALES_LIMIT = 500;
/** Longer than this means a break, not thinking. */
export const LONGEST_SECONDS = 180;
export const RUSHED_SECONDS = 2.5;

export const addSale = (sales: readonly Sale[], sale: Sale): Sale[] => [...sales, sale].slice(-SALES_LIMIT);

/** Reads sales from a save. Entries that make no sense are left out. */
export function readSales(raw: unknown): Sale[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-SALES_LIMIT).flatMap((entry: Partial<Sale> | null) => {
    if (typeof entry !== "object" || entry === null) return [];
    const { skill, a, b, rung, seconds, firstTime, at } = entry as Sale;
    if (!isOrder({ skill, a, b, rung, kind: "climb" }) || typeof firstTime !== "boolean") return [];
    if (typeof seconds !== "number" || !(seconds >= 0 && seconds <= LONGEST_SECONDS)) return [];
    if (typeof at !== "number" || Number.isNaN(new Date(at).getTime())) return [];
    return [{ skill, a, b, rung, seconds, firstTime, at, ...(entry.helped === true && { helped: true as const }), ...(entry.rushed === true && { rushed: true as const }) }];
  });
}

/** The middle value, so one long pause doesn't distort the usual time. */
export function usualSeconds(sales: readonly Sale[]): number {
  const sorted = sales.map(({ seconds }) => seconds).sort((x, y) => x - y);
  const middle = sorted.length >> 1;
  if (sorted.length === 0) return 0;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

export interface SumStats {
  sum: string;
  asked: number;
  firstTime: number;
  usual: number;
}

export function bySum(sales: readonly Sale[]): SumStats[] {
  const groups = new Map<string, Sale[]>();
  for (const sale of sales) groups.set(written(sale), [...(groups.get(written(sale)) ?? []), sale]);
  return [...groups].map(([sum, own]) => ({ sum, asked: own.length, firstTime: own.filter((sale) => sale.firstTime).length, usual: usualSeconds(own) }));
}

export const HOW = ["With coins", "Choices", "Number pad"] as const;
export const howAsked = ({ skill, rung }: Pick<Order, "skill" | "rung">) => (skill === 0 ? "Counting out coins" : HOW[rung]!);

/** For opening in a spreadsheet. */
export function salesCsv(sales: readonly Sale[]): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const yes = (value: unknown) => (value ? "yes" : "no");
  const lines = sales.map((sale) => {
    const d = new Date(sale.at);
    return [
      `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
      `${two(d.getHours())}:${two(d.getMinutes())}`,
      // Plain signs, so every spreadsheet can show them.
      written(sale).replace("−", "-").replace("×", "x").replace("÷", "/"),
      SKILLS[sale.skill]!.name,
      howAsked(sale),
      sale.seconds.toFixed(1),
      yes(sale.firstTime),
      yes(sale.helped),
      yes(sale.rushed),
    ].join(",");
  });
  return ["Date,Time,Question,Skill,How,Seconds,Right first time,Asked for help,Quick guess", ...lines].join("\r\n") + "\r\n";
}
