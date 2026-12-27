import { fairy, flower } from "../../core/art";
import { CELEBRATIONS, type Celebration, celebrate } from "../../core/celebrate";
import type { GameContext } from "../../core/game";
import { LONGEST_SECONDS, RUSHED_SECONDS, addAnswer } from "../../core/maths/history";
import { shuffle } from "../../core/maths/facts";
import { type Question, type Result, nextQuestion, questionFor, recordAnswer } from "../../core/maths/practice";
import { playSound } from "../../core/sound";
import { Stopwatch } from "../../core/stopwatch";
import { FRIENDS, type Friend, portrait } from "./friends";
import { chooseHelper, hopAlong } from "./helper";
import { LEVELS, STARS_TO_OPEN, earlierTables, gardensOpen, stars } from "./levels";
import { numberPad } from "../../core/number-pad";
import { type PlotOptions, type Spot, plot } from "./plot";
import { type GardenProgress, QUESTIONS_PER_GARDEN, VISITS } from "./progress";

const COLOURS = ["#ff8fa8", "#fff3f6", "#b48cf0", "#ffb35c", "#8fd8ff"];
const PRAISE = ["Yes!", "Lovely!", "You did it!", "Beautiful!", "Hooray!"];
/** Right answers in a row that earn an extra big celebration. */
const STREAK = 3;
/** After a wrong answer, time to look at the rows before trying again. */
const LOOK_MS = 2000;

/** Plays gardens of ten questions, one after another. Returns a function that stops the game. */
export function playGarden(host: HTMLElement, { progress, save }: GameContext<GardenProgress>): () => void {
  const watch = new Stopwatch();
  let streak = 0;
  let shows: Celebration[] = [];
  let openAtStart = progress.gardens;

  /** Every celebration has a turn before any repeats. */
  function nextShow(): Celebration {
    if (shows.length === 0) shows = shuffle(CELEBRATIONS, Math.random);
    return shows.pop()!;
  }

  function next(): void {
    if (progress.level === null) return chooseGarden();
    if (progress.visitor) return hideVisitor();
    if (progress.done >= QUESTIONS_PER_GARDEN) return finish();
    const question = progress.current
      ? questionFor(progress.practice, progress.current)
      : nextQuestion(progress.practice, Math.random, LEVELS[progress.level]!.tables, earlierTables(progress.level));
    progress.current ??= { rows: question.rows, columns: question.columns, missed: false, seconds: 0 };
    save(progress);
    ask(question);
  }

  function ask(question: Question): void {
    const { rows, columns, answer, total, step } = question;
    const missing = step === "missing";
    const recall = step === "remember" || step === "prove" || missing;
    const proven = () => progress.practice.facts[`${rows}x${columns}`]?.proven === true;
    const hadStar = proven();
    const colour = COLOURS[progress.done % COLOURS.length]!;
    const rowsOf = `${rows} ${rows === 1 ? "row" : "rows"} of ${columns}`;

    host.innerHTML = `
      <div class="garden level-${progress.level}${recall ? " recall" : ""}">
        <div class="top">
          <button class="quiet-button change" type="button">Change garden</button>
          <div class="buds" role="img" aria-label="${progress.done} of ${QUESTIONS_PER_GARDEN} done">${buds()}</div>
          ${recall ? `<button class="quiet-button help" type="button">Show me</button>` : ""}
        </div>
        <p class="sum">${missing ? `<span class="answer">?</span> × ${columns} = ${total}` : `${rows} × ${columns} = <span class="answer">?</span>`}</p>
        <div class="field"></div>
        <div class="guide">
          <svg viewBox="-62 -62 124 124" aria-hidden="true">${fairy(0, 0, "#c2477f")}</svg>
          <p class="speech" role="status"></p>
        </div>
        <div class="actions"><div class="choices${progress.done % 2 ? " balloons" : ""}"></div><div class="onward"></div></div>
      </div>`;
    const find = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
    const field = find(".field");
    const choices = find(".choices");
    find(".change").addEventListener("click", changeGarden);
    const speech = find(".speech");
    const say = (text: string) => {
      speech.className = "speech";
      speech.textContent = text;
    };
    /** News about her answer pops up large, right above the buttons she is looking at. */
    const announce = (kind: "good" | "hint", headline: string, detail: string) => {
      const strong = document.createElement("strong");
      strong.textContent = headline;
      speech.className = "speech";
      speech.replaceChildren(strong, ` ${detail}`);
      void speech.offsetWidth; // Restarts the pop when there are two in a row.
      speech.classList.add(kind);
    };
    const everyRow = new Set(Array.from({ length: rows }, (_, i) => i));
    let golden: Spot | null = null;
    const draw = (planted: ReadonlySet<number>, totals: PlotOptions["totals"]) => {
      find(".garden").classList.remove("recall");
      field.innerHTML = plot(question, { planted, golden, colour, totals });
    };
    // Kept apart from the answers, so quick extra clicks can't choose or skip anything.
    const onward = (label: string, action: () => void) => {
      find(".onward").innerHTML = `<button class="big-button" type="button">${label}</button>`;
      find(".onward button").addEventListener("click", action);
    };

    let misses = 0;
    const before = progress.current?.seconds ?? 0;
    const secondsSoFar = () => Math.min(LONGEST_SECONDS, Math.round((before + watch.seconds()) * 10) / 10);

    /** Stops clicking through every answer: nothing can be chosen until she has had time to look. */
    const lookFirst = () => {
      const waiting = [...choices.querySelectorAll<HTMLButtonElement>("button:enabled")];
      for (const button of waiting) button.disabled = true;
      setTimeout(() => {
        for (const button of waiting) button.disabled = false;
      }, LOOK_MS);
    };

    const offerPad = () => {
      watch.restart();
      choices.className = "pad";
      numberPad(choices, {
        show: (typed) => (find(".answer").textContent = typed || "?"),
        done: (typed) => {
          if (typed === answer) return right();
          find(".answer").textContent = "?";
          wrong();
        },
      });
    };

    const offerChoices = () => {
      watch.restart();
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

    const wrong = (button?: HTMLButtonElement) => {
      misses += 1;
      streak = 0;
      playSound("wrong");
      if (button) button.disabled = true;
      const current = progress.current!;
      const rushed = current.rushed || (button && recall && !current.missed && !current.helped && secondsSoFar() < RUSHED_SECONDS);
      progress.current = { ...current, missed: true, seconds: secondsSoFar(), ...(rushed && { rushed: true }) };
      save(progress);
      // Each miss shows a little more. The picture always comes before another try.
      const showAll = misses > 1 || step === "count" || missing;
      draw(everyRow, showAll ? "all" : "all-but-last");
      if (missing) announce("hint", "Not quite.", `Count the rows of ${columns}!`);
      else if (showAll) announce("hint", "Look at the last row.", "That’s how many altogether!");
      else announce("hint", "Not quite.", "Let’s count the rows together!");
      lookFirst();
    };

    /** Asking beats guessing: the rows appear, the flower still grows, and the sum comes back for practice. */
    const showMe = () => {
      find(".help").remove();
      streak = 0;
      playSound("plant");
      progress.current = { ...progress.current!, seconds: secondsSoFar(), helped: true };
      save(progress);
      draw(everyRow, "all");
      announce("hint", "Good idea!", missing ? `Count the rows of ${columns}.` : "The last number is how many altogether.");
    };
    host.querySelector(".help")?.addEventListener("click", showMe);

    const right = (button?: HTMLButtonElement) => {
      for (const other of choices.querySelectorAll("button")) other.disabled = true;
      if (button) button.classList.add("right");
      else choices.replaceChildren();
      host.querySelector(".help")?.remove();
      find(".answer").textContent = String(answer);
      draw(everyRow, "all");
      const { missed, helped, rushed } = progress.current!;
      const result: Result = helped ? "helped" : missed ? "missed" : "right";
      const firstTime = result === "right";
      progress.practice = recordAnswer(progress.practice, question, result);
      const newStar = !hadStar && proven();
      streak = firstTime ? streak + 1 : 0;
      const onAStreak = streak > 0 && streak % STREAK === 0;
      const praise = onAStreak ? `Wow, ${streak} in a row!` : newStar ? "You won a golden star!" : firstTime ? PRAISE[progress.done % PRAISE.length] : missed ? "You kept trying!" : "Asking is clever!";
      announce("good", praise!, `${rowsOf} makes ${total}.`);
      const show = onAStreak ? "fireworks" : firstTime ? nextShow() : "thumbs-up";
      celebrate(find(".garden"), show, onAStreak ? "big" : "small");
      playSound(onAStreak ? "streak" : newStar ? "golden" : "right");
      if (show === "fireworks") playSound("firework");

      progress.history = addAnswer(progress.history, {
        rows,
        columns,
        step,
        seconds: secondsSoFar(),
        firstTime,
        at: Date.now(),
        ...(helped && { helped }),
        ...(rushed && { rushed }),
      });
      progress.current = null;
      progress.gardens = gardensOpen(progress.practice, progress.gardens);
      progress.done += 1;
      progress.visitor = VISITS.includes(progress.done);
      progress.flowers += total;
      progress.allFlowers += total;
      if (golden) progress.golden += 1;
      if (progress.done === QUESTIONS_PER_GARDEN) progress.gardensFinished += 1;
      save(progress);
      find(".buds").innerHTML = buds();
      if (progress.done === QUESTIONS_PER_GARDEN) find(".change").remove();
      onward("Next", next);
      if (button) return;
      // Next appears near the pad's OK, so a double click must not skip the celebration.
      const nextButton = find<HTMLButtonElement>(".onward button");
      nextButton.disabled = true;
      setTimeout(() => (nextButton.disabled = false), 600);
    };

    if (step === "see") {
      // A treasure hunt: she picks the rows, a friend plants them, and one hides a golden flower.
      const planted = new Set<number>();
      const helper = chooseHelper(progress.friends);
      golden = { row: Math.floor(Math.random() * rows), column: Math.floor(Math.random() * columns) };
      const goldenRow = golden.row;
      const plantRow = (row: number | undefined) => {
        if (row === undefined || planted.has(row)) return;
        planted.add(row);
        draw(planted, "none");
        hopAlong(field.querySelector("svg")!, row, helper.drawing);
        const found = row === goldenRow;
        playSound(found ? "golden" : "row");
        if (planted.size < rows) {
          if (found) say("You found the golden flower! Keep planting!");
          return;
        }
        find(".onward").replaceChildren();
        field.classList.remove("plantable");
        say(`${found ? "You found the golden flower! " : ""}How many flowers altogether?`);
        offerChoices();
      };
      draw(planted, "none");
      say(`Let’s plant ${rowsOf}! Where is the golden flower?`);
      field.classList.add("plantable");
      field.addEventListener("click", (event) => {
        const bed = (event.target as Element).closest<SVGGElement>(".bed");
        if (bed) plantRow(Number(bed.dataset.row));
      });
      // For anyone who'd rather not choose: plants the next empty row.
      onward(`Go, ${helper.name}!`, () => plantRow([...everyRow].find((row) => !planted.has(row))));
    } else if (step === "count") {
      draw(everyRow, "all-but-last");
      say(`${rowsOf}. Count along! How many altogether?`);
      offerChoices();
    } else if (step === "prove") {
      say(hadStar ? `${rowsOf}. Do you remember?` : `For a golden star: how much is ${rowsOf}?`);
      offerPad();
    } else {
      say(missing ? `How many rows of ${columns} make ${total}?` : `${rowsOf}. Do you remember?`);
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

  /** Back to the map, for a garden chosen by mistake. The flowers grown so far come along. */
  function changeGarden(): void {
    const { current } = progress;
    // Leaving a question already missed or shown still counts, so it comes back for practice.
    if (current?.missed || current?.helped) {
      progress.practice = recordAnswer(progress.practice, current, current.helped ? "helped" : "missed");
    }
    progress.current = null;
    progress.level = null;
    save(progress);
    next();
  }

  /** What a closed garden is waiting for, with how far along she is. */
  function howToOpen(index: number): string {
    const before = LEVELS[index - 1]!.name;
    if (index > progress.gardens) return `<span class="tables">Open ${before} first</span>`;
    const { won } = stars(progress.practice, index - 1);
    return `
      <span class="tables">Win ${STARS_TO_OPEN} golden stars in ${before}</span>
      <svg class="toward" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="${(won / STARS_TO_OPEN) * 100}" height="10"/></svg>
      <span class="tables">${won} of ${STARS_TO_OPEN}</span>`;
  }

  /** On the finish screen: what this garden is working towards. */
  function nextToOpen(): string {
    const index = progress.level! + 1;
    if (index >= LEVELS.length || index < progress.gardens) return "";
    const left = STARS_TO_OPEN - stars(progress.practice, index - 1).won;
    return `<p class="opened">Win ${left} more golden ${left === 1 ? "star" : "stars"} to open ${LEVELS[index]!.name}!</p>`;
  }

  function chooseGarden(): void {
    const { practice, friends } = progress;
    host.innerHTML = `
      <div class="garden map">
        <h2>${progress.done > 0 ? "Pick a garden. You keep your flowers!" : "Which garden shall we grow?"}</h2>
        <div class="levels">
          ${LEVELS.map((level, i) => {
            const open = i < progress.gardens;
            const { won, total } = stars(practice, i);
            return `
            <button class="game-card level" type="button" data-level="${i}" ${open ? "" : "disabled"}>
              <svg viewBox="0 0 200 110" aria-hidden="true">
                <rect width="200" height="110" fill="#a5d8e6"/><path d="M0 60 Q100 30 200 60 V110 H0 Z" fill="#5fb585"/>
                ${[45, 100, 155].map((x) => flower(x, 56, open ? level.flower : "#c3ccc6")).join("")}
              </svg>
              <span class="game-title">${level.name}</span>
              ${
                open
                  ? `<span class="tables">× ${level.tables.join(", × ")}</span>
                     <span class="grown">${won} of ${total}</span>`
                  : howToOpen(i)
              }
            </button>`;
          }).join("")}
        </div>
        <div class="friends" role="img" aria-label="${friends.length} of ${FRIENDS.length} friends met">
          ${FRIENDS.map((friend) =>
            friends.includes(friend.id) ? `<div class="friend">${portrait(friend)}</div>` : `<div class="friend unknown">?</div>`,
          ).join("")}
        </div>
        <p class="friend-count">${
          friends.length === 0 ? "Friends are hiding in the gardens. Can you find them?" : `Friends found: ${friends.length} of ${FRIENDS.length}`
        }${progress.golden > 0 ? ` · Golden flowers: ${progress.golden}` : ""}</p>
      </div>`;
    for (const card of host.querySelectorAll<HTMLElement>(".level")) {
      card.addEventListener("click", () => {
        progress.level = Number(card.dataset.level);
        if (progress.done === 0) openAtStart = progress.gardens;
        streak = 0;
        playSound("plant");
        next();
      });
    }
  }

  /** A short break from sums: someone is hiding, and one click finds them. */
  function hideVisitor(): void {
    host.innerHTML = `
      <div class="garden visit level-${progress.level}">
        <h2 role="status">Someone is hiding! Click the flowers!</h2>
        <button class="hiding" type="button" aria-label="Look in the flowers">
          <svg viewBox="0 0 400 240" aria-hidden="true">
            <ellipse cx="200" cy="170" rx="180" ry="66" fill="#256547"/><circle cx="110" cy="130" r="66" fill="#6cc08d"/>
            <circle cx="290" cy="130" r="66" fill="#6cc08d"/><circle cx="200" cy="106" r="82" fill="#7ccf9b"/>
            ${[[90, 100], [150, 60], [215, 50], [275, 88], [320, 132], [120, 160], [200, 130], [262, 168]]
              .map(([x, y], i) => flower(x!, y!, COLOURS[i % COLOURS.length]!))
              .join("")}
          </svg>
        </button>
        <div class="actions"><div class="onward"></div></div>
      </div>`;
    host.querySelector(".hiding")!.addEventListener("click", () => {
      const unmet = FRIENDS.filter(({ id }) => !progress.friends.includes(id));
      const found: Friend = unmet[0] ?? FRIENDS[Math.floor(Math.random() * FRIENDS.length)]!;
      if (unmet[0]) progress.friends.push(found.id);
      progress.visitor = false;
      save(progress);

      const garden = host.querySelector<HTMLElement>(".garden")!;
      garden.querySelector("h2")!.textContent = unmet[0]
        ? `You found ${found.name} the ${found.kind}!`
        : `${found.name} the ${found.kind} came back to play!`;
      const revealed = document.createElement("div");
      revealed.className = "revealed";
      revealed.innerHTML = portrait(found);
      garden.querySelector(".hiding")!.replaceWith(revealed);
      garden.querySelector(".onward")!.innerHTML = `<button class="big-button" type="button">Keep growing</button>`;
      garden.querySelector(".onward button")!.addEventListener("click", next);
      celebrate(garden, "petals", "big");
      playSound("visitor");
    });
  }

  function finish(): void {
    const opened = progress.gardens > openAtStart ? LEVELS[progress.gardens - 1] : undefined;
    const guests = FRIENDS.filter(({ id }) => progress.friends.includes(id)).slice(-4);
    host.innerHTML = `
      <div class="garden finished">
        <h2>Your garden is in bloom!</h2>
        <p role="status">You grew ${progress.flowers} flowers.</p>
        ${opened ? `<p class="opened">New garden open: ${opened.name}!</p>` : nextToOpen()}
        <div class="guests">${guests.map(portrait).join("")}</div>
        <svg class="bloom" viewBox="0 0 900 134" aria-hidden="true">
          ${Array.from({ length: 28 }, (_, i) =>
            flower(39 + (i % 14) * 63, 28 + Math.floor(i / 14) * 62, COLOURS[i % COLOURS.length]!),
          ).join("")}
        </svg>
        <button class="big-button" type="button">Grow another garden</button>
      </div>`;
    host.querySelector("button")!.addEventListener("click", () => {
      progress.level = null;
      progress.done = 0;
      progress.flowers = 0;
      save(progress);
      next();
    });
    celebrate(host.querySelector<HTMLElement>(".garden")!, "fireworks", "big");
    playSound("finish");
    playSound("firework");
  }

  next();
  return () => {
    watch.stop();
    host.replaceChildren();
  };
}
