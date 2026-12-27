import { fairy, flower } from "../../core/art";
import type { GameContext } from "../../core/game";
import { type Question, nextQuestion, questionFor, recordAnswer } from "../../core/maths/practice";
import { type GardenProgress, QUESTIONS_PER_GARDEN } from "./progress";
import { type PlotOptions, plot } from "./plot";

const COLOURS = ["#ff8fa8", "#fff3f6", "#b48cf0", "#ffb35c", "#8fd8ff"];
const PRAISE = ["Yes!", "Lovely!", "You did it!", "Beautiful!", "Hooray!"];

/** Plays gardens of ten questions, one after another. Returns a function that stops the game. */
export function playGarden(host: HTMLElement, { progress, save }: GameContext<GardenProgress>): () => void {
  function next(): void {
    if (progress.done >= QUESTIONS_PER_GARDEN) return finish();
    const question = progress.current
      ? questionFor(progress.practice, progress.current)
      : nextQuestion(progress.practice);
    progress.current ??= { rows: question.rows, columns: question.columns, missed: false };
    save(progress);
    ask(question);
  }

  function ask(question: Question): void {
    const { rows, columns, answer, step } = question;
    const colour = COLOURS[progress.done % COLOURS.length]!;
    const rowsOf = `${rows} ${rows === 1 ? "row" : "rows"} of ${columns}`;

    host.innerHTML = `
      <div class="garden${step === "remember" ? " recall" : ""}">
        <div class="guide">
          <svg viewBox="-62 -62 124 124" aria-hidden="true">${fairy(0, 0, "#c2477f")}</svg>
          <p class="speech" role="status"></p>
          <div class="buds" role="img" aria-label="${progress.done} of ${QUESTIONS_PER_GARDEN} done">${buds()}</div>
        </div>
        <p class="sum">${rows} × ${columns} = <span class="answer">?</span></p>
        <div class="field"></div>
        <div class="actions"><div class="choices"></div><div class="onward"></div></div>
      </div>`;
    const find = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
    const field = find(".field");
    const choices = find(".choices");
    const say = (text: string) => (find(".speech").textContent = text);
    const draw = (planted: number, totals: PlotOptions["totals"]) => {
      find(".garden").classList.remove("recall");
      field.innerHTML = plot(question, { planted, colour, totals });
    };
    // Kept apart from the answers, so quick extra clicks can't choose or skip anything.
    const onward = (label: string, action: () => void) => {
      find(".onward").innerHTML = `<button class="big-button" type="button">${label}</button>`;
      find(".onward button").addEventListener("click", action);
    };

    let misses = 0;

    const offerChoices = () => {
      choices.innerHTML = question.choices
        .map((n) => `<button class="big-button choice" type="button" data-answer="${n}">${n}</button>`)
        .join("");
      for (const button of choices.querySelectorAll("button")) {
        button.addEventListener("click", () => {
          if (Number(button.dataset.answer) === answer) right(button);
          else wrong(button);
        });
      }
    };

    const wrong = (button: HTMLButtonElement) => {
      misses += 1;
      button.disabled = true;
      progress.current = { rows, columns, missed: true };
      save(progress);
      // Each miss shows a little more. The picture always comes before another try.
      const showAll = misses > 1 || step === "count";
      draw(rows, showAll ? "all" : "all-but-last");
      say(showAll ? "Look at the last row. That’s how many altogether!" : "Not quite. Let’s count the rows together!");
    };

    const right = (button: HTMLButtonElement) => {
      for (const other of choices.querySelectorAll("button")) other.disabled = true;
      button.classList.add("right");
      find(".answer").textContent = String(answer);
      draw(rows, "all");
      say(`${PRAISE[progress.done % PRAISE.length]} ${rowsOf} makes ${answer}.`);

      progress.practice = recordAnswer(progress.practice, question, !progress.current?.missed);
      progress.current = null;
      progress.done += 1;
      progress.flowers += answer;
      progress.allFlowers += answer;
      if (progress.done === QUESTIONS_PER_GARDEN) progress.gardensFinished += 1;
      save(progress);
      find(".buds").innerHTML = buds();
      onward("Next", next);
    };

    if (step === "see") {
      let planted = 0;
      const plantRow = () => {
        if (planted === rows) return;
        planted += 1;
        draw(planted, "none");
        if (planted < rows) return;
        find(".onward").replaceChildren();
        field.classList.remove("plantable");
        say("How many flowers altogether?");
        offerChoices();
      };
      draw(0, "none");
      say(`Let’s plant ${rowsOf}!`);
      field.classList.add("plantable");
      field.addEventListener("click", plantRow);
      onward("Plant a row", plantRow);
    } else if (step === "count") {
      draw(rows, "all-but-last");
      say(`${rowsOf}. Count along! How many altogether?`);
      offerChoices();
    } else {
      say(`${rowsOf}. Do you remember?`);
      offerChoices();
    }
  }

  function buds(): string {
    return Array.from({ length: QUESTIONS_PER_GARDEN }, (_, i) =>
      i < progress.done
        ? `<svg viewBox="-24 -26 48 66">${flower(0, 0, COLOURS[i % COLOURS.length]!)}</svg>`
        : `<svg viewBox="-24 -26 48 66"><path d="M0 0 V38" stroke="#2f7d5b" stroke-width="4"/><ellipse rx="8" ry="12" fill="#8fcfa6"/></svg>`,
    ).join("");
  }

  function finish(): void {
    host.innerHTML = `
      <div class="garden finished">
        <svg viewBox="0 0 900 330" aria-hidden="true">
          ${fairy(120, 110, "#ff8fa8")}${fairy(780, 110, "#a77be0")}
          ${Array.from({ length: 20 }, (_, i) =>
            flower(165 + (i % 10) * 63, 210 + Math.floor(i / 10) * 62, COLOURS[i % COLOURS.length]!),
          ).join("")}
          <g transform="translate(450 90) scale(1.9)">${flower(0, 0, "#ff8fa8")}</g>
        </svg>
        <h2>Your garden is in bloom!</h2>
        <p role="status">You grew ${progress.flowers} flowers.</p>
        <button class="big-button" type="button">Grow another garden</button>
      </div>`;
    host.querySelector("button")!.addEventListener("click", () => {
      progress.done = 0;
      progress.flowers = 0;
      next();
    });
  }

  next();
  return () => host.replaceChildren();
}
