import { download, localDate } from "../download";
import { type Answer, type QuestionStats, RUSHED_SECONDS, byQuestion, toCsv, typicalSeconds } from "./history";
import { type Practice, tableProgress } from "./practice";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STEP_NAMES = { see: "See it", count: "Count it", remember: "Remember it", missing: "Missing number", prove: "Number pad" } as const;
/** A pattern needs a few answers before it means anything. */
const ENOUGH = 10;

const ORDERS = {
  slowest: { label: "Slowest first", sort: (a: QuestionStats, b: QuestionStats) => b.typical - a.typical },
  missed: {
    label: "Most missed",
    sort: (a: QuestionStats, b: QuestionStats) =>
      b.asked - b.firstTimeRight - (a.asked - a.firstTimeRight) || b.typical - a.typical,
  },
} as const;
type View = keyof typeof ORDERS | "latest";

/** For parents: how long each question takes, what is missed, and which tables are known. */
export function showMathsReport(host: HTMLElement, practice: Practice, history: readonly Answer[]): void {
  let week = true;
  let view: View = "slowest";

  const draw = () => {
    const answers = week ? history.filter((a) => a.at >= Date.now() - WEEK_MS) : history;
    host.innerHTML = `
      <div class="chips" role="group" aria-label="Period">
        ${chip("period", "week", "Last 7 days", week)}${chip("period", "all", "All answers", !week)}
      </div>
      ${
        answers.length === 0
          ? `<p class="empty">${week && history.length > 0 ? "No questions in the last 7 days." : "Nothing to show yet. Times appear here after a few questions."}</p>`
          : `${tiles(answers)}
             <ul class="insights">${insights(answers).map((text) => `<li>${text}</li>`).join("")}</ul>
             <h3>Time on each question</h3>
             <p class="small">Timing starts when the answers appear and stops at the right one. Planting flowers and time away from the page aren’t counted. “Usual time” is the middle one, so a single long pause doesn’t change it.</p>
             <div class="chips" role="group" aria-label="Order">
               ${chip("view", "slowest", ORDERS.slowest.label, view === "slowest")}
               ${chip("view", "missed", ORDERS.missed.label, view === "missed")}
               ${chip("view", "latest", "Latest answers", view === "latest")}
             </div>
             ${view === "latest" ? latestTable(answers) : questionTable(byQuestion(answers).sort(ORDERS[view].sort))}
             <button class="quiet-button" type="button" data-csv>Save all answers as a spreadsheet file</button>`
      }
      <h3>Times tables</h3>
      <p class="small">A question is proven once she answers it on the number pad, with no choices to pick from. Missing it later takes that away until she proves it again.</p>
      ${tablesTable(practice, answers)}`;
  };

  draw();
  host.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button) return;
    if (button.hasAttribute("data-csv")) {
      return download(`sparkle-academy-answers-${localDate(new Date())}.csv`, toCsv(history), "text/csv");
    }
    if (button.dataset.period) week = button.dataset.period === "week";
    if (button.dataset.view) view = button.dataset.view as View;
    const { period, view: chosen } = button.dataset;
    draw();
    // Drawing again replaced the button, so give keyboard users their place back.
    host.querySelector<HTMLElement>(period ? `[data-period=${period}]` : `[data-view=${chosen}]`)?.focus();
  });
}

export function duration(seconds: number): string {
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole} s`;
  return `${Math.floor(whole / 60)} min${whole % 60 ? ` ${whole % 60} s` : ""}`;
}

/** A few plain sentences, so the tables are optional reading. */
export function insights(answers: readonly Answer[]): string[] {
  if (answers.length < ENOUGH) return ["After about ten questions, patterns will be pointed out here."];
  const questions = byQuestion(answers).filter((q) => q.asked >= 2);
  const result: string[] = [];

  const slowest = [...questions].sort(ORDERS.slowest.sort)[0];
  if (slowest) result.push(`Takes longest on ${name(slowest)}: usually ${duration(slowest.typical)}.`);
  const missed = [...questions].sort(ORDERS.missed.sort)[0];
  if (missed && missed.firstTimeRight < missed.asked) {
    result.push(`Most missed: ${name(missed)}, not right first time on ${missed.asked - missed.firstTimeRight} of ${missed.asked} tries.`);
  }
  const misses = answers.filter((a) => !a.firstTime && !a.helped).length;
  const rushed = answers.filter((a) => a.rushed).length;
  if (rushed >= 3) result.push(`${rushed} of ${misses} misses were within ${RUSHED_SECONDS} seconds, which often means a guess.`);
  const pad = answers.filter((a) => a.step === "prove");
  if (pad.length >= 5) result.push(`On the number pad, with no choices: ${Math.round((pad.filter((a) => a.firstTime).length / pad.length) * 100)}% right first time.`);
  const tables = [...new Set(answers.map((a) => a.columns))]
    .map((table) => ({ table, own: answers.filter((a) => a.columns === table) }))
    .filter(({ own }) => own.length >= 5)
    .sort((a, b) => typicalSeconds(a.own) - typicalSeconds(b.own));
  if (tables.length > 1) result.push(`Quickest table: the ${tables[0]!.table} times table, usually ${duration(typicalSeconds(tables[0]!.own))}.`);
  return result;
}

const name = ({ rows, columns }: { rows: number; columns: number }) => `${rows} × ${columns}`;

function chip(kind: "period" | "view", value: string, label: string, on: boolean): string {
  return `<button class="chip" type="button" data-${kind}="${value}" aria-pressed="${on}">${label}</button>`;
}

function tiles(answers: readonly Answer[]): string {
  const right = answers.filter((a) => a.firstTime).length;
  const total = answers.reduce((sum, a) => sum + a.seconds, 0);
  const tile = (label: string, value: string) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<dl class="tiles">
    ${tile("Questions", String(answers.length))}
    ${tile("Usual time", duration(typicalSeconds(answers)))}
    ${tile("Right first time", `${Math.round((right / answers.length) * 100)}%`)}
    ${tile("Asked for help", String(answers.filter((a) => a.helped).length))}
    ${tile("Quick guesses", String(answers.filter((a) => a.rushed).length))}
    ${tile("Time answering", total < 60 ? duration(total) : `${Math.round(total / 60)} min`)}
  </dl>`;
}

function bar(share: number): string {
  return `<svg class="bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="${(share * 100).toFixed(1)}" height="10"/></svg>`;
}

function questionTable(questions: readonly QuestionStats[]): string {
  const longest = Math.max(...questions.map((q) => q.typical), 1);
  return `<table>
    <thead><tr><th>Question</th><th colspan="2">Usual time</th><th>Asked</th><th>Right first time</th></tr></thead>
    <tbody>${questions
      .map(
        (q) => `<tr><th scope="row">${name(q)}</th><td class="bar-cell">${bar(q.typical / longest)}</td><td>${duration(q.typical)}</td><td>${q.asked}</td><td>${q.firstTimeRight} of ${q.asked}</td></tr>`,
      )
      .join("")}</tbody></table>`;
}

function latestTable(answers: readonly Answer[]): string {
  const when = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return `<table>
    <thead><tr><th>When</th><th>Question</th><th>Kind</th><th>Time</th><th>Right first time</th></tr></thead>
    <tbody>${answers
      .slice(-50)
      .reverse()
      .map(
        (a) => `<tr><td>${when.format(a.at)}</td><th scope="row">${name(a)}</th><td>${STEP_NAMES[a.step]}</td><td>${duration(a.seconds)}</td><td>${a.firstTime ? "✓ Yes" : a.helped ? "Asked for help" : a.rushed ? "No, quick guess" : "No"}</td></tr>`,
      )
      .join("")}</tbody></table>`;
}

function tablesTable(practice: Practice, answers: readonly Answer[]): string {
  return `<table>
    <thead><tr><th>Table</th><th colspan="2">Proven</th><th>Usual time</th></tr></thead>
    <tbody>${tableProgress(practice)
      .map(({ table, proven, met, total }) => {
        const own = answers.filter((a) => a.columns === table);
        return `<tr><th scope="row">× ${table}</th><td class="bar-cell">${bar(proven / total)}</td><td>${met === 0 ? "Not started" : `${proven} of ${total}`}</td><td>${own.length ? duration(typicalSeconds(own)) : "–"}</td></tr>`;
      })
      .join("")}</tbody></table>`;
}
