import { celebrate } from "../../core/celebrate";
import type { PlayableGame } from "../../core/game";
import { type Answer, LONGEST_SECONDS, addAnswer, readHistory } from "../../core/maths/history";
import { type Practice, isFact, newPractice, nextQuestion, questionFor, readPractice, recordAnswer } from "../../core/maths/practice";
import { showMathsReport } from "../../core/maths/report";
import { numberPad } from "../../core/number-pad";
import { playSound } from "../../core/sound";
import { Stopwatch } from "../../core/stopwatch";

/** The example from docs/ADDING-A-GAME.md: the smallest complete maths game. Never published. */
interface ExampleProgress {
  practice: Practice;
  history: Answer[];
  /** The question on screen, so closing the game can't be used to skip it. */
  current: { rows: number; columns: number; missed: boolean } | null;
}

/** A damaged question is simply replaced by a new one. */
function readCurrent(raw: unknown): ExampleProgress["current"] {
  if (typeof raw !== "object" || raw === null) return null;
  const { rows, columns, missed } = raw as Record<string, unknown>;
  if (typeof rows !== "number" || typeof columns !== "number" || !isFact({ rows, columns })) return null;
  return { rows, columns, missed: missed === true };
}

/** Marked pure where it is used, so the published build can drop this file. */
export function exampleGame(): PlayableGame<ExampleProgress> {
  return {
    id: "test-example",
    title: "Example Game",
    icon: `<svg viewBox="0 0 240 180" aria-hidden="true"><rect width="240" height="180" fill="#ffb3c7"/></svg>`,

    newProgress: () => ({ practice: newPractice(), history: [], current: null }),

    readProgress(raw) {
      if (typeof raw !== "object" || raw === null) return undefined;
      const saved = raw as Partial<Record<keyof ExampleProgress, unknown>>;
      const practice = readPractice(saved.practice);
      if (!practice) return undefined;
      return { practice, history: readHistory(saved.history), current: readCurrent(saved.current) };
    },

    start(host, { progress, save }) {
      const watch = new Stopwatch();

      function ask(): void {
        const question = progress.current
          ? questionFor(progress.practice, progress.current)
          : nextQuestion(progress.practice, Math.random);
        const { rows, columns, answer, total, step, choices } = question;
        progress.current ??= { rows, columns, missed: false };
        save(progress);

        const sum = step === "missing" ? `? × ${columns} = ${total}` : `${rows} × ${columns} = ?`;
        // Celebrations need a stage that is positioned. "game-stage" is, and it fills the screen.
        host.innerHTML = `
          <div class="game-stage">
            <p data-testid="sum">${sum}</p>
            <p role="status"></p>
            <div class="choices"></div>
          </div>`;
        const buttons = host.querySelector<HTMLElement>(".choices")!;
        const say = (text: string) => (host.querySelector("[role=status]")!.textContent = text);

        const check = (given: number) => {
          if (given !== answer) {
            playSound("wrong");
            progress.current!.missed = true;
            save(progress);
            say(`Not quite. Count ${rows} rows of ${columns}!`);
            return;
          }
          const missed = progress.current!.missed;
          progress.practice = recordAnswer(progress.practice, question, missed ? "missed" : "right");
          progress.history = addAnswer(progress.history, {
            rows,
            columns,
            step,
            seconds: Math.min(LONGEST_SECONDS, watch.seconds()),
            firstTime: !missed,
            at: Date.now(),
          });
          progress.current = null;
          save(progress);
          playSound("right");
          celebrate(host.querySelector<HTMLElement>(".game-stage")!, "petals");
          say(`${rows} rows of ${columns} makes ${total}.`);
          buttons.className = "choices";
          buttons.innerHTML = `<button class="big-button" type="button">Next</button>`;
          buttons.querySelector("button")!.addEventListener("click", ask);
        };

        watch.restart();
        // "prove" must never show answers to pick from: a right answer there counts as really knowing it.
        if (step === "prove") {
          buttons.className = "choices pad";
          numberPad(buttons, { show: (typed) => say(typed), done: check });
          return;
        }
        for (const choice of choices) {
          const button = document.createElement("button");
          button.className = "big-button choice";
          button.type = "button";
          button.textContent = String(choice);
          button.addEventListener("click", () => check(choice));
          buttons.append(button);
        }
      }

      ask();
      return () => {
        watch.stop();
        host.replaceChildren();
      };
    },

    report: (host, { practice, history }) => showMathsReport(host, practice, history),
  };
}
