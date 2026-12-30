import { download, localDate } from "../../core/download";
import { duration } from "../../core/maths/report";
import { NUMBER_PAD, SKILLS, written } from "./ladder";
import type { BakeryProgress } from "./progress";
import { type Sale, type SumStats, bySum, howAsked, salesCsv, usualSeconds } from "./sales";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** A pattern needs a few answers before it means anything. */
const ENOUGH = 10;
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

const ORDERS = {
  slowest: (x: SumStats, y: SumStats) => y.usual - x.usual,
  missed: (x: SumStats, y: SumStats) => y.asked - y.firstTime - (x.asked - x.firstTime) || y.usual - x.usual,
};
type View = keyof typeof ORDERS | "latest";
const VIEWS: Record<View, string> = { missed: "Most missed", slowest: "Slowest first", latest: "Latest answers" };
const MOST_ROWS = 30;

/** The parents' page: how each skill is going, and the time on each question. */
export function showBakeryReport(host: HTMLElement, { ladder, sales }: BakeryProgress): void {
  let week = true;
  let view: View = "missed";

  const draw = () => {
    const shown = week ? sales.filter(({ at }) => at >= Date.now() - WEEK_MS) : sales;
    host.innerHTML = `
      ${sales.length === 0 ? `<p class="empty">Times appear here after a few customers.</p>` : `
        <div class="chips" role="group" aria-label="Period">${chip("period", "week", "Last 7 days", week)}${chip("period", "all", "All answers", !week)}</div>
        ${shown.length === 0 ? `<p class="empty">No customers in the last 7 days.</p>` : `${tiles(shown)}
          <ul class="insights">${bakeryInsights(shown).map((text) => `<li>${text}</li>`).join("")}</ul>
          <div class="chips" role="group" aria-label="Order">${(Object.keys(VIEWS) as View[]).map((name) => chip("view", name, VIEWS[name], view === name)).join("")}</div>
          ${view === "latest" ? latest(shown) : sums(bySum(shown).sort(ORDERS[view]).slice(0, MOST_ROWS))}`}
        <button class="quiet-button" type="button" data-csv>Save all Bakery answers as a spreadsheet file</button>`}
      <h3>Skills</h3>
      <p class="small">Skills are learned from top to bottom, and these counts cover all her play. One is learned after three steps: with coins to count, in her head with choices, then on the number pad. Coins are counted out by hand.</p>
      <table>
        <thead><tr><th scope="col">Skill</th><th scope="col">Progress</th><th scope="col">Asked</th><th scope="col">Right first time</th><th scope="col">Asked for help</th><th scope="col">Usual time</th></tr></thead>
        <tbody>${SKILLS.map(({ id, name }, i) => {
          const stats = ladder.stats[id];
          const own = sales.filter(({ skill }) => skill === i);
          const state = i < ladder.skill ? "✓ Learned" : i === ladder.skill ? (stats ? "Learning now" : "Next") : "Not started";
          return `<tr><th scope="row">${name}</th><td>${state}</td><td>${stats?.asked ?? 0}</td><td>${stats ? percent(stats.firstTime, stats.asked) : "–"}</td><td>${stats?.helped ?? 0}</td><td>${own.length ? duration(usualSeconds(own)) : "–"}</td></tr>`;
        }).join("")}</tbody>
      </table>`;
  };

  draw();
  host.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button) return;
    if (button.hasAttribute("data-csv")) return download(`sparkle-academy-bakery-${localDate(new Date())}.csv`, salesCsv(sales), "text/csv");
    const { period, view: chosen } = button.dataset;
    if (period) week = period === "week";
    if (chosen) view = chosen as View;
    draw();
    // Drawing again replaced the button, so give keyboard users their place back.
    host.querySelector<HTMLElement>(period ? `[data-period=${period}]` : `[data-view=${chosen}]`)?.focus();
  });
}

/** A few plain sentences, so the tables are optional reading. */
export function bakeryInsights(sales: readonly Sale[]): string[] {
  if (sales.length < ENOUGH) return ["After about ten customers, patterns will be pointed out here."];
  const result: string[] = [];
  const skills = SKILLS.map(({ name }, i) => ({ name, own: sales.filter(({ skill }) => skill === i) })).filter(({ own }) => own.length >= 4);
  const right = ({ own }: { own: Sale[] }) => own.filter(({ firstTime }) => firstTime).length / own.length;
  const hardest = [...skills].sort((x, y) => right(x) - right(y))[0];
  if (hardest && right(hardest) < 0.75) result.push(`Finds “${hardest.name}” hardest: ${percent(right(hardest), 1)} right first time.`);
  const slowest = [...skills].sort((x, y) => usualSeconds(y.own) - usualSeconds(x.own))[0];
  if (slowest && skills.length > 1) result.push(`Takes longest on “${slowest.name}”: usually ${duration(usualSeconds(slowest.own))}.`);
  const helped = sales.filter((sale) => sale.helped).length;
  if (helped > 0) result.push(`Asked for help with ${helped} of ${sales.length} customers.`);
  const rushed = sales.filter((sale) => sale.rushed).length;
  if (rushed >= 3) result.push(`${rushed} misses were very quick, which often means a guess.`);
  const pad = sales.filter(({ skill, rung }) => skill > 0 && rung === NUMBER_PAD);
  if (pad.length >= 5) result.push(`On the number pad, with no choices: ${percent(pad.filter(({ firstTime }) => firstTime).length, pad.length)} right first time.`);
  return result.length ? result : ["Going well: nothing stands out as difficult."];
}

const chip = (kind: "period" | "view", value: string, label: string, on: boolean) =>
  `<button class="chip" type="button" data-${kind}="${value}" aria-pressed="${on}">${label}</button>`;

function tiles(sales: readonly Sale[]): string {
  const total = sales.reduce((sum, { seconds }) => sum + seconds, 0);
  const count = (test: (sale: Sale) => unknown) => sales.filter(test).length;
  return `<dl class="tiles">${[
    ["Customers", sales.length],
    ["Usual time", duration(usualSeconds(sales))],
    ["Right first time", percent(count(({ firstTime }) => firstTime), sales.length)],
    ["Asked for help", count(({ helped }) => helped)],
    ["Quick guesses", count(({ rushed }) => rushed)],
    ["Time answering", total < 60 ? duration(total) : `${Math.round(total / 60)} min`],
  ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

const sums = (stats: readonly SumStats[]) => `<table>
  <thead><tr><th scope="col">Question</th><th scope="col">Usual time</th><th scope="col">Asked</th><th scope="col">Right first time</th></tr></thead>
  <tbody>${stats.map(({ sum, usual, asked, firstTime }) => `<tr><th scope="row">${sum}</th><td>${duration(usual)}</td><td>${asked}</td><td>${firstTime} of ${asked}</td></tr>`).join("")}</tbody></table>`;

function latest(sales: readonly Sale[]): string {
  const when = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return `<table>
    <thead><tr><th scope="col">When</th><th scope="col">Question</th><th scope="col">How</th><th scope="col">Time</th><th scope="col">Right first time</th></tr></thead>
    <tbody>${sales.slice(-MOST_ROWS).reverse().map((sale) => `<tr><td>${when.format(sale.at)}</td><th scope="row">${written(sale)}</th><td>${howAsked(sale)}</td><td>${duration(sale.seconds)}</td><td>${sale.firstTime ? "✓ Yes" : sale.helped ? "Asked for help" : sale.rushed ? "No, quick guess" : "No"}</td></tr>`).join("")}</tbody></table>`;
}
