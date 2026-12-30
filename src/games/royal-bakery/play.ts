import { fairy } from "../../core/art";
import { CELEBRATIONS, type Celebration, celebrate } from "../../core/celebrate";
import type { GameContext } from "../../core/game";
import { shuffle } from "../../core/maths/facts";
import { numberPad } from "../../core/number-pad";
import { playSound } from "../../core/sound";
import { COINS, COIN_NAMES, type CoinValue, coin, coinPicture, coinRows, countFrom, toCount } from "./coins";
import { CUSTOMERS } from "./customers";
import { GOODS } from "./goods";
import { NUMBER_PAD, type Result, SKILLS, WITH_COINS, answerTo, choicesFor, isChange, isPaying, nextOrder, recordResult } from "./ladder";
import { type BakeryProgress, CUSTOMERS_PER_DAY, type Current, GIFTS, itemsNeeded } from "./progress";

const PRAISE = ["Thank you!", "Perfect!", "You did it!", "Wonderful!", "Hooray!"];
/** After a wrong answer, time to look at the coins before trying again. */
const LOOK_MS = 2000;
/** Next appears where she has just clicked, so a double click must not skip the celebration. */
const SETTLE_MS = 600;
/** With nothing clicked for this long, the fairy offers help. No clock is ever shown. */
const STUCK_MS = 25_000;
const MOST_COINS = 20;

const drawingOf = (drawing: string) => `<svg viewBox="-64 -66 128 128" aria-hidden="true">${drawing}</svg>`;
const goodPicture = (item: number) => `<svg viewBox="-56 -56 112 112" aria-hidden="true">${GOODS[item]!.drawing}</svg>`;

/** Runs the shop, one day of customers after another. Returns a function that stops the game. */
export function playBakery(host: HTMLElement, { progress, save }: GameContext<BakeryProgress>): () => void {
  let shows: Celebration[] = [];
  let stuck: ReturnType<typeof setTimeout> | undefined;
  /** What to do if she seems stuck. Null when nothing is being asked. */
  let offerHelp: (() => void) | null = null;

  const waitAgain = () => {
    clearTimeout(stuck);
    if (offerHelp) stuck = setTimeout(() => offerHelp?.(), STUCK_MS);
  };
  // The page, not the game: number keys are heard there.
  document.addEventListener("click", waitAgain);
  document.addEventListener("keydown", waitAgain);

  /** Every celebration has a turn before any repeats. */
  function nextShow(): Celebration {
    if (shows.length === 0) shows = shuffle(CELEBRATIONS, Math.random);
    return shows.pop()!;
  }

  function next(): void {
    offerHelp = null;
    clearTimeout(stuck);
    if (!progress.open) return showShop();
    if (progress.gift) return openGift();
    if (progress.served >= CUSTOMERS_PER_DAY) return closeShop();
    progress.current ??= newCustomer();
    save(progress);
    serve(progress.current);
  }

  function newCustomer(): Current {
    const order = nextOrder(progress.ladder, Math.random);
    const goods = shuffle(Array.from({ length: progress.goods }, (_, i) => i), Math.random);
    return {
      order,
      items: goods.slice(0, itemsNeeded(order.skill)),
      customer: Math.floor(Math.random() * CUSTOMERS.length),
      missed: false,
      helped: false,
    };
  }

  function serve(current: Current): void {
    const { order } = current;
    const { skill, a, b } = order;
    const answer = answerTo(order);
    const customer = CUSTOMERS[current.customer]!;
    const [firstName] = customer.name.split(" ") as [string];
    const names = current.items.map((item) => GOODS[item]!.name);
    const prices = isChange(skill) ? [b] : [a, b];
    const paying = isPaying(skill);
    const question = paying
      ? `${firstName} wants a ${names[0]}. Count out ${a} coins!`
      : isChange(skill)
        ? `The ${names[0]} costs ${b}. ${firstName} pays ${a}. How much change?`
        : `${firstName} wants a ${names[0]} and a ${names[1]}. How much altogether?`;

    host.innerHTML = `
      <div class="bakery serving">
        <div class="queue" role="img" aria-label="${progress.served} of ${CUSTOMERS_PER_DAY} customers served">${queue()}</div>
        <div class="counter">
          <div class="customer">${drawingOf(customer.drawing)}</div>
          <div class="wares">
            ${current.items.map((item, i) => `<div class="ware">${goodPicture(item)}<span class="price">${prices[i]}</span></div>`).join("")}
            ${isChange(skill) ? `<div class="paid"><span>pays</span>${Array.from({ length: a / 10 }, () => coinPicture(10)).join("")}</div>` : ""}
          </div>
          <p class="sum">${paying ? "" : `${a} ${isChange(skill) ? "−" : "+"} ${b} = <span class="answer">?</span>`}</p>
          <div class="picture"></div>
        </div>
        <div class="guide">
          <svg viewBox="-62 -62 124 124" aria-hidden="true">${fairy(0, 0, "#c2477f")}</svg>
          <p class="speech" role="status"></p>
          <button class="quiet-button help-me" type="button">Help me</button>
        </div>
        <div class="actions"><div class="choices"></div><div class="onward"></div></div>
      </div>`;
    const find = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
    const stage = find(".bakery");
    const picture = find(".picture");
    const choices = find(".choices");
    const speech = find(".speech");
    const help = find<HTMLButtonElement>(".help-me");

    const say = (text: string) => {
      speech.className = "speech";
      speech.textContent = text;
    };
    /** News pops up large, right above the buttons she is looking at. */
    const announce = (kind: "good" | "hint", headline: string, detail: string) => {
      const strong = document.createElement("strong");
      strong.textContent = headline;
      speech.className = "speech";
      speech.replaceChildren(strong, ` ${detail}`);
      void speech.offsetWidth; // Restarts the pop when there are two in a row.
      speech.classList.add(kind);
    };
    const showCoins = (counted: number | null) => {
      stage.classList.add("counting");
      picture.innerHTML = coinRows(order, counted);
    };

    let misses = 0;
    /** Null until she asks for help, then how many coins she has counted along. */
    let counted: number | null = null;
    /** While paying with help, the fairy says how much is left after each coin. */
    let guided = false;

    const wrong = (given: number, button?: HTMLButtonElement) => {
      misses += 1;
      current.missed = true;
      save(progress);
      playSound("wrong");
      if (button) button.disabled = true;
      if (paying) {
        const gap = given < a ? "A few more!" : "Take some back!";
        announce("hint", `That makes ${given}.`, misses > 1 && !guided ? "Shall we do it together? Click Help me!" : `We need ${a}. ${gap}`);
      } else {
        if (counted === null) showCoins(null);
        const hint = isChange(skill) ? "The coins with no tick are the change." : "Count all the coins!";
        announce("hint", "Not quite.", misses > 1 && counted === null ? "Shall we do it together? Click Help me!" : hint);
        lookFirst();
      }
      if (misses > 1) help.classList.add("nudge");
    };

    /** Stops clicking through every answer: nothing can be chosen until she has had time to look. */
    const lookFirst = () => {
      const waiting = [...choices.querySelectorAll<HTMLButtonElement>("button:enabled")];
      for (const button of waiting) button.disabled = true;
      setTimeout(() => {
        for (const button of waiting) button.disabled = false;
      }, LOOK_MS);
    };

    const right = (button?: HTMLButtonElement) => {
      offerHelp = null;
      clearTimeout(stuck);
      help.remove();
      for (const other of choices.querySelectorAll("button")) other.disabled = true;
      if (button) button.classList.add("right");
      else choices.replaceChildren();
      if (!paying) {
        find(".answer").textContent = String(answer);
        // The coins she counted stay, so she can see what she worked out.
        if (counted !== null) picture.classList.remove("clickable");
      }

      const result: Result = current.helped ? "helped" : current.missed ? "missed" : "right";
      const before = progress.ladder.skill;
      progress.ladder = recordResult(progress.ladder, order, result);
      const climbed = progress.ladder.skill > before;
      const bill = isChange(skill) ? b : a + b;
      progress.coins += bill;
      progress.today += bill;
      progress.served += 1;
      progress.gift = GIFTS.includes(progress.served);
      progress.current = null;
      save(progress);

      const praise = climbed ? "New skill!" : result === "right" ? PRAISE[progress.served % PRAISE.length]! : result === "helped" ? "Asking is clever!" : "You kept trying!";
      const fact = paying ? `That makes ${a}.` : isChange(skill) ? `${a} take away ${b} leaves ${answer}.` : `${a} and ${b} make ${answer}.`;
      announce("good", praise, climbed ? `You can ${SKILLS[before]!.name.toLowerCase().replace(/^change/, "give change")}!` : fact);
      const show = climbed ? "fireworks" : result === "right" ? nextShow() : "thumbs-up";
      celebrate(stage, show, climbed ? "big" : "small");
      playSound(climbed ? "streak" : "right");
      if (show === "fireworks") playSound("firework");
      find(".queue").innerHTML = queue();

      const onward = find(".onward");
      onward.innerHTML = `<button class="big-button" type="button">Next</button>`;
      const nextButton = onward.querySelector("button")!;
      nextButton.addEventListener("click", next);
      nextButton.disabled = true;
      setTimeout(() => (nextButton.disabled = false), SETTLE_MS);
    };

    const check = (given: number, button?: HTMLButtonElement) => (given === answer ? right(button) : wrong(given, button));

    const askedForHelp = () => {
      current.helped = true;
      save(progress);
      playSound("plant");
      help.classList.remove("nudge");
    };

    // Counting out coins: the money itself is the answer.
    const tray: CoinValue[] = [];
    const inTray = () => tray.reduce((sum: number, value) => sum + value, 0);
    const drawTray = () => {
      picture.innerHTML = `<div class="tray" role="img" aria-label="${tray.length} coins on the counter">${tray.map(coinPicture).join("")}</div>`;
      if (!guided) return;
      const left = a - inTray();
      const biggest = [...COINS].reverse().find((value) => value <= left);
      if (left === 0) announce("hint", `That makes ${a}!`, "Now click Pay.");
      else if (left < 0) announce("hint", "Oops, too many!", "Take one back.");
      else if (tray.length === 0) announce("hint", `We need ${a}.`, `Start with the biggest coin that fits: a ${COIN_NAMES[biggest!]} ${biggest}.`);
      else announce("hint", `${inTray()} so far.`, `${left} more to go. Try a ${COIN_NAMES[biggest!]} ${biggest}.`);
    };
    const offerCoins = () => {
      choices.className = "choices purse";
      choices.innerHTML = `
        <button class="big-button back" type="button">Take one back</button>
        ${COINS.map((value) => `<button class="coin-button" type="button" data-coin="${value}" aria-label="Add a ${COIN_NAMES[value]} ${value}">${coinPicture(value)}</button>`).join("")}
        <button class="big-button pay" type="button">Pay</button>`;
      for (const button of choices.querySelectorAll<HTMLElement>("[data-coin]")) {
        button.addEventListener("click", () => {
          if (tray.length >= MOST_COINS) return say("The counter is full! Take some coins back.");
          tray.push(Number(button.dataset.coin) as CoinValue);
          playSound("plant");
          drawTray();
        });
      }
      find(".back").addEventListener("click", () => {
        if (tray.pop() !== undefined) drawTray();
      });
      find(".pay").addEventListener("click", () => {
        if (tray.length > 0) check(inTray());
      });
      drawTray();
    };

    const offerAnswers = () => {
      if (order.rung === NUMBER_PAD) {
        choices.className = "pad";
        return numberPad(choices, {
          show: (typed) => (find(".answer").textContent = typed || "?"),
          done: (typed) => {
            if (typed !== answer) find(".answer").textContent = "?";
            check(typed);
          },
        });
      }
      for (const number of choicesFor(order, Math.random)) {
        const button = document.createElement("button");
        button.className = "big-button choice";
        button.type = "button";
        button.dataset.answer = String(number);
        button.textContent = String(number);
        button.addEventListener("click", () => check(number, button));
        choices.append(button);
      }
    };

    /** Help with adding and change, one small step at a time. She can answer whenever she's ready. */
    const from = countFrom(order);
    const toDo = toCount(order);
    const startCounting = () => {
      if (counted !== null) return;
      counted = 0;
      help.remove();
      showCoins(counted);
      picture.classList.add("clickable");
      announce("hint", `Start at ${from}.`, isChange(skill) ? `Click the coins to count up to ${a}!` : "Click the other coins to count on!");
    };
    const countOne = () => {
      if (counted === null || counted >= toDo) return;
      counted += 1;
      showCoins(counted);
      playSound("plant");
      const reached = from + counted;
      if (counted === toDo) {
        picture.classList.remove("clickable");
        if (isChange(skill)) announce("hint", `${reached}!`, "How many coins did you count?");
        else announce("hint", `${reached}!`, "So how many altogether?");
      } else if (reached === 10) announce("hint", "10! That’s a full row.", "Keep going!");
      else announce("hint", `${reached}`, "Keep going!");
    };
    picture.addEventListener("click", countOne);

    help.addEventListener("click", () => {
      const already = current.helped && help.dataset.step === "2";
      if (already) return startCounting();
      askedForHelp();
      if (paying) {
        guided = true;
        tray.length = 0;
        help.remove();
        return drawTray();
      }
      showCoins(null);
      if (isChange(skill)) announce("hint", `${firstName} gave ${a}.`, `The shop keeps ${b}. We give back the rest!`);
      else announce("hint", "Look at the coins!", `${a} for the ${names[0]}, and ${b} for the ${names[1]}.`);
      help.dataset.step = "2";
      help.textContent = "Next step";
      help.classList.add("nudge");
    });

    say(question);
    if (paying) offerCoins();
    else {
      if (order.rung === WITH_COINS) showCoins(null);
      offerAnswers();
    }
    offerHelp = () => {
      if (!help.isConnected || current.helped) return;
      say(`${question} Stuck? Click Help me!`);
      help.classList.add("nudge");
    };
    waitAgain();
  }

  function queue(): string {
    return Array.from({ length: CUSTOMERS_PER_DAY }, (_, i) =>
      i < progress.served
        ? `<svg viewBox="-56 -56 112 112">${GOODS[i % 2 ? 3 : 0]!.drawing}</svg>`
        : `<svg viewBox="-56 -56 112 112"><circle r="${GIFTS.includes(i + 1) ? 30 : 20}" fill="${GIFTS.includes(i + 1) ? "#ffd36b" : "#e8b89c"}"/></svg>`,
    ).join("");
  }

  /** Before opening: what she can do, what she's learning and what the shop sells. */
  function showShop(): void {
    const { skill } = progress.ladder;
    host.innerHTML = `
      <div class="bakery front">
        <h2>${progress.days === 0 ? "Welcome to your shop!" : "Ready for a new day?"}</h2>
        <ol class="skills">
          ${SKILLS.map(({ name }, i) => {
            const state = i < skill ? "done" : i === skill ? "now" : "later";
            return `<li class="${state}"><span class="badge">${state === "done" ? "★" : i + 1}</span>${name}<span class="state">${{ done: "Done!", now: "Now", later: "Later" }[state]}</span></li>`;
          }).join("")}
        </ol>
        <div class="shelf" role="img" aria-label="The shop sells ${progress.goods} of ${GOODS.length} treats">
          ${GOODS.map((_, i) => (i < progress.goods ? `<div>${goodPicture(i)}</div>` : `<div class="unknown">?</div>`)).join("")}
        </div>
        <p class="earned">${coinSvg()} Royal coins: ${progress.coins}</p>
        <button class="big-button" type="button">Open the shop</button>
      </div>`;
    host.querySelector("button")!.addEventListener("click", () => {
      progress.open = true;
      playSound("plant");
      next();
    });
  }

  const coinSvg = () => `<svg viewBox="-38 -38 76 76" aria-hidden="true">${coin(10)}</svg>`;

  /** A break from sums: a present with something new to sell. */
  function openGift(): void {
    host.innerHTML = `
      <div class="bakery front">
        <h2 role="status">A present for your shop! Click to open it.</h2>
        <button class="present" type="button" aria-label="Open the present">
          <svg viewBox="-110 -110 220 220" aria-hidden="true">
            <rect x="-80" y="-30" width="160" height="120" rx="12" fill="#8a5cd0"/><rect x="-92" y="-56" width="184" height="40" rx="10" fill="#a77be0"/>
            <rect x="-14" y="-56" width="28" height="146" fill="#ffd36b"/><path d="M0 -56 C-60 -110 -80 -60 0 -56 C80 -60 60 -110 0 -56 Z" fill="none" stroke="#ffd36b" stroke-width="14" stroke-linejoin="round"/>
          </svg>
        </button>
        <div class="onward"></div>
      </div>`;
    host.querySelector(".present")!.addEventListener("click", () => {
      const isNew = progress.goods < GOODS.length;
      if (isNew) progress.goods += 1;
      else progress.coins += 10;
      progress.gift = false;
      save(progress);
      const revealed = document.createElement("div");
      revealed.className = "gift";
      revealed.innerHTML = isNew ? goodPicture(progress.goods - 1) : coinSvg();
      host.querySelector(".present")!.replaceWith(revealed);
      host.querySelector("h2")!.textContent = isNew ? `Now you can sell a ${GOODS[progress.goods - 1]!.name}!` : "10 extra royal coins!";
      celebrate(host.querySelector<HTMLElement>(".bakery")!, "petals");
      playSound("visitor");
      host.querySelector(".onward")!.innerHTML = `<button class="big-button" type="button">${progress.served < CUSTOMERS_PER_DAY ? "Back to the shop" : "Close the shop"}</button>`;
      host.querySelector(".onward button")!.addEventListener("click", next);
    });
  }

  function closeShop(): void {
    const { skill } = progress.ladder;
    host.innerHTML = `
      <div class="bakery front">
        <h2 role="status">What a day! You earned ${progress.today} royal coins.</h2>
        <div class="shelf">${CUSTOMERS.slice(0, 4).map(({ drawing }) => `<div class="guest">${drawingOf(drawing)}</div>`).join("")}</div>
        <p class="earned">${skill < SKILLS.length ? `Learning now: ${SKILLS[skill]!.name}` : "You know every skill in the shop!"}</p>
        <button class="big-button" type="button">Finish the day</button>
      </div>`;
    celebrate(host.querySelector<HTMLElement>(".bakery")!, "fireworks", "big");
    playSound("finish");
    host.querySelector("button")!.addEventListener("click", () => {
      Object.assign(progress, { served: 0, today: 0, days: progress.days + 1, open: false });
      save(progress);
      next();
    });
  }

  next();
  return () => {
    offerHelp = null;
    clearTimeout(stuck);
    document.removeEventListener("click", waitAgain);
    document.removeEventListener("keydown", waitAgain);
    host.replaceChildren();
  };
}
