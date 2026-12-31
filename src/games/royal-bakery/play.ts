import { fairy } from "../../core/art";
import { CELEBRATIONS, type Celebration, celebrate } from "../../core/celebrate";
import type { GameContext } from "../../core/game";
import { shuffle } from "../../core/maths/facts";
import { numberPad } from "../../core/number-pad";
import { playSound } from "../../core/sound";
import { Stopwatch } from "../../core/stopwatch";
import { COINS, COIN_NAMES, type CoinValue, coin, coinPicture, paidWith, drawerFor, fewestCoins, nextStop } from "./coins";
import { CUSTOMERS } from "./customers";
import { room } from "./decor";
import { GOODS } from "./goods";
import { guideFor } from "./guide";
import { NUMBER_PAD, type Result, SKILLS, WITH_COINS, answerTo, choicesFor, kindOf, nextOrder, recordResult } from "./ladder";
import { type BakeryProgress, CUSTOMERS_PER_DAY, type Current, GIFTS, SPECIAL_AFTER, itemsNeeded } from "./progress";
import { LONGEST_SECONDS, RUSHED_SECONDS, addSale } from "./sales";
import { goShopping } from "./shopping";
import { SPECIALS, decorate } from "./special";

const PRAISE = ["Thank you!", "Perfect!", "You did it!", "Wonderful!", "Hooray!"];
/** After a wrong answer, time to look at the coins before trying again. */
const LOOK_MS = 2000;
/** Next appears where she has just clicked, so a double click must not skip the celebration. */
const SETTLE_MS = 600;
/** With nothing clicked for this long, the fairy offers help. No clock is ever shown. */
const STUCK_MS = 25_000;
const MOST_COINS = 20;
/** Extra royal coins for giving change with as few coins as possible. */
const NEAT_BONUS = 2;

const drawingOf = (drawing: string) => `<svg viewBox="-64 -66 128 128" aria-hidden="true">${drawing}</svg>`;
const goodPicture = (item: number) => `<svg viewBox="-56 -56 112 112" aria-hidden="true">${GOODS[item]!.drawing}</svg>`;

const BOX = `<svg viewBox="-56 -56 112 112" aria-hidden="true"><path d="M-44 -24 V36 q0 8 8 8 H36 q8 0 8 -8 V-24" fill="#ffe3ec" stroke="#c2477f" stroke-width="7" stroke-linecap="round"/></svg>`;
/** The shop's sign shows this many skills at once, around the one she is learning. */
const SKILLS_SHOWN = 5;

/** Runs the shop, one day of customers after another. Returns a function that stops the game. */
export function playBakery(host: HTMLElement, { progress, save }: GameContext<BakeryProgress>): () => void {
  const watch = new Stopwatch();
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
    if (progress.special) return makeSpecial();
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
    const { plural, drawing } = GOODS[current.items[0]!]!;
    const kind = kindOf(skill);
    const paying = kind === "pay";
    /** The first step of giving change: she takes it out of the cash drawer. */
    const giving = kind === "change" && order.rung === WITH_COINS;
    /** The coins she handles are the answer, so there is nothing to choose or type. */
    const byHand = paying || giving;
    const till = giving ? drawerFor(a) : COINS;
    const { question, sign, fact, bill } = {
      pay: { question: `${firstName} wants a ${names[0]}. Count out ${a} coins!`, sign: "", fact: `That makes ${a}.`, bill: a },
      add: { question: `${firstName} wants a ${names[0]} and a ${names[1]}. How much altogether?`, sign: "+", fact: `${a} and ${b} make ${answer}.`, bill: answer },
      change: { question: `The ${names[0]} costs ${b}. ${firstName} pays ${a}. ${giving ? "Give the change!" : "How much change?"}`, sign: "−", fact: `${a} take away ${b} leaves ${answer}.`, bill: b },
      times: { question: `${firstName} wants ${a} ${plural}. They cost ${b} each. How much altogether?`, sign: "×", fact: `${a} times ${b} makes ${answer}.`, bill: answer },
      share: { question: `Share ${a} ${plural} equally between ${b} boxes. How many in each?`, sign: "÷", fact: `${a} shared between ${b} is ${answer} each.`, bill: a },
    }[kind];
    const guide = byHand ? null : guideFor(order, { customer: firstName, names, plural, drawing });
    const priced = (item: number, label: string | number) => `<div class="ware">${goodPicture(item)}<span class="price">${label}</span></div>`;
    const wares = {
      pay: () => priced(current.items[0]!, a),
      add: () => priced(current.items[0]!, a) + priced(current.items[1]!, b),
      change: () => `${priced(current.items[0]!, b)}<div class="paid"><span>pays</span>${paidWith(a).map(coinPicture).join("")}</div>`,
      times: () => `<div class="bunch">${goodPicture(current.items[0]!).repeat(a)}</div><span class="price each">${b} each</span>`,
      share: () => `${priced(current.items[0]!, a)}<div class="bunch">${BOX.repeat(b)}</div>`,
    }[kind]();

    host.innerHTML = `
      <div class="bakery serving">
        ${room(progress.decor)}
        <div class="queue" role="img" aria-label="${progress.served} of ${CUSTOMERS_PER_DAY} customers served">${queue()}</div>
        <div class="counter">
          <div class="customer">${drawingOf(customer.drawing)}</div>
          <div class="wares">
            ${wares}
          </div>
          <p class="sum">${paying ? "" : `${a} ${sign} ${b} = <span class="answer">?</span>`}</p>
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
      if (guide) picture.innerHTML = guide.picture(counted);
    };

    const before = current.seconds ?? 0;
    const secondsSoFar = () => Math.min(LONGEST_SECONDS, Math.round((before + watch.seconds()) * 10) / 10);
    let misses = 0;
    /** Null until she asks for help, then how many coins she has counted along. */
    let counted: number | null = null;
    /** While paying with help, the fairy says how much is left after each coin. */
    let guided = false;

    const wrong = (given: number, button?: HTMLButtonElement) => {
      misses += 1;
      if (!byHand && !current.missed && !current.helped && secondsSoFar() < RUSHED_SECONDS) current.rushed = true;
      current.missed = true;
      current.seconds = secondsSoFar();
      save(progress);
      playSound("wrong");
      if (button) button.disabled = true;
      if (paying) {
        const gap = given < a ? "A few more!" : "Take some back!";
        announce("hint", `That makes ${given}.`, misses > 1 && !guided ? "Shall we do it together? Click Help me!" : `We need ${a}. ${gap}`);
      } else if (giving) {
        drawTray();
        const together = misses > 1 && !guided ? "Shall we do it together? Click Help me!" : `${b} and ${given} make ${b + given}, but ${firstName} paid ${a}.`;
        announce("hint", given < answer ? "A bit more, please!" : "Oh, that’s too much!", together);
      } else {
        if (counted === null) showCoins(null);
        announce("hint", "Not quite.", misses > 1 && counted === null ? "Shall we do it together? Click Help me!" : guide!.hint);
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
      progress.sales = addSale(progress.sales, {
        skill,
        a,
        b,
        rung: order.rung,
        seconds: secondsSoFar(),
        firstTime: result === "right",
        ...(current.helped && { helped: true as const }),
        ...(current.rushed && { rushed: true as const }),
        at: Date.now(),
      });
      const neat = giving && result === "right" && answer >= 5 && tray.length === fewestCoins(answer, till);
      const learned = progress.ladder.skill;
      progress.ladder = recordResult(progress.ladder, order, result);
      const climbed = progress.ladder.skill > learned;
      const earned = bill + (neat ? NEAT_BONUS : 0);
      progress.coins += earned;
      progress.today += earned;
      progress.served += 1;
      progress.gift = GIFTS.includes(progress.served);
      progress.special = progress.served === SPECIAL_AFTER;
      progress.current = null;
      save(progress);

      const praise = climbed ? "New skill!" : result === "right" ? PRAISE[progress.served % PRAISE.length]! : result === "helped" ? "Asking is clever!" : "You kept trying!";
      announce("good", praise, climbed ? `You can ${SKILLS[learned]!.name.toLowerCase().replace(/^change/, "give change")}!` : giving ? `${b} and ${answer} make ${a}.${neat ? ` So few coins! ${NEAT_BONUS} extra for you.` : ""}` : fact);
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
      current.seconds = secondsSoFar();
      save(progress);
      playSound("plant");
      help.classList.remove("nudge");
    };

    // Counting out coins: the money itself is the answer.
    const tray: CoinValue[] = [];
    const inTray = () => tray.reduce((sum: number, value) => sum + value, 0);
    const drawTray = () => {
      if (giving) {
        // After a miss or with help, the total counts up from the bill.
        const counting = guided || misses > 0;
        const reached = b + inTray();
        picture.innerHTML = `<div class="tray${tray.length > 10 ? " many" : ""}" role="img" aria-label="${tray.length} coins for ${firstName}">
          ${counting ? `<span class="reached">${b}</span>` : ""}${tray.map(coinPicture).join("")}${counting && tray.length ? `<span class="reached now">${reached}</span>` : ""}
          ${tray.length ? "" : `<span class="put-here">Put ${firstName}’s change here</span>`}</div>`;
        if (!guided) return;
        const stop = nextStop(reached, a);
        const coinToTry = [...till].reverse().find((value) => value <= stop - reached);
        if (reached === a) announce("hint", `${a}!`, "That’s what was paid. Now click Give change.");
        else if (reached > a) announce("hint", "Oops, too many!", "Take one back.");
        else announce("hint", tray.length ? `${reached} so far.` : `Start at ${b}.`, `Count up to ${stop}. Try a ${COIN_NAMES[coinToTry!]} ${coinToTry}.`);
        return;
      }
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
      choices.className = `choices purse${giving ? " giving" : ""}`;
      choices.innerHTML = `
        <button class="big-button back" type="button">Take one back</button>
        <div class="till">${till.map((value) => `<button class="coin-button" type="button" data-coin="${value}" aria-label="Add a ${COIN_NAMES[value]} ${value}">${coinPicture(value)}</button>`).join("")}</div>
        <button class="big-button pay" type="button">${giving ? "Give change" : "Pay"}</button>`;
      for (const button of choices.querySelectorAll<HTMLElement>("[data-coin]")) {
        const add = () => {
          if (tray.length >= MOST_COINS) return say("The counter is full! Take some coins back.");
          tray.push(Number(button.dataset.coin) as CoinValue);
          playSound("plant");
          drawTray();
        };
        const face = button.querySelector<SVGElement>("svg")!;
        let from: PointerEvent | null = null;
        /** Dropping a coin may also count as a click, which must not add another. */
        let droppedAt = -Infinity;
        button.addEventListener("click", (event) => {
          if (event.timeStamp - droppedAt > SETTLE_MS) add();
        });
        // A coin can also be dragged across.
        button.addEventListener("pointerdown", (event) => {
          if (button.matches(":disabled")) return;
          from = event;
          button.setPointerCapture(event.pointerId);
        });
        button.addEventListener("pointermove", (event) => {
          if (from) face.style.transform = `translate(${event.clientX - from.clientX}px, ${event.clientY - from.clientY}px)`;
        });
        const letGo = () => {
          from = null;
          face.style.transform = "";
        };
        button.addEventListener("pointercancel", letGo);
        button.addEventListener("pointerup", (event) => {
          if (!from) return;
          letGo();
          const box = picture.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return;
          droppedAt = event.timeStamp;
          add();
        });
      }
      find(".back").addEventListener("click", () => {
        if (tray.pop() !== undefined) drawTray();
      });
      find(".pay").addEventListener("click", () => {
        if (tray.length > 0) check(inTray());
        else say(giving ? "Take some coins from the drawer first!" : "Choose some coins first!");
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

    /** Help with a sum, one small step at a time. She can answer whenever she's ready. */
    const startCounting = () => {
      if (counted !== null || !guide) return;
      counted = 0;
      help.remove();
      showCoins(counted);
      picture.classList.add("clickable");
      announce("hint", ...guide.start);
    };
    const countOne = () => {
      if (counted === null || !guide || counted >= guide.steps) return;
      counted += 1;
      showCoins(counted);
      playSound("plant");
      if (counted === guide.steps) picture.classList.remove("clickable");
      announce("hint", ...guide.step(counted));
    };
    picture.addEventListener("click", countOne);

    help.addEventListener("click", () => {
      const already = current.helped && help.dataset.step === "2";
      if (already) return startCounting();
      askedForHelp();
      if (byHand) {
        guided = true;
        tray.length = 0;
        help.remove();
        return drawTray();
      }
      showCoins(guide!.first);
      announce("hint", ...guide!.look);
      help.dataset.step = "2";
      help.textContent = "Next step";
      help.classList.add("nudge");
    });

    say(question);
    watch.restart();
    if (byHand) offerCoins();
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
    const first = Math.max(0, Math.min(skill - 2, SKILLS.length - SKILLS_SHOWN));
    host.innerHTML = `
      <div class="bakery front">
        <h2>${progress.days === 0 ? "Welcome to your shop!" : "Ready for a new day?"}</h2>
        <ol class="skills">
          ${SKILLS.slice(first, first + SKILLS_SHOWN).map(({ name }, place) => {
            const i = first + place;
            const state = i < skill ? "done" : i === skill ? "now" : "later";
            return `<li class="${state}"><span class="badge">${state === "done" ? "★" : i + 1}</span>${name}<span class="state">${{ done: "Done!", now: "Now", later: "Later" }[state]}</span></li>`;
          }).join("")}
        </ol>
        <div class="shelf" role="img" aria-label="The shop sells ${progress.goods} of ${GOODS.length} treats">
          ${GOODS.map((_, i) => (i < progress.goods ? `<div>${goodPicture(i)}</div>` : `<div class="unknown">?</div>`)).join("")}
        </div>
        <p class="earned">${coinSvg()} Royal coins: ${progress.coins}<span class="learned">★ Skills: ${skill} of ${SKILLS.length}</span></p>
        <div class="front-actions">
          <button class="quiet-button spend" type="button">Decorate my shop</button>
          <button class="big-button open" type="button">Open the shop</button>
        </div>
      </div>`;
    host.querySelector(".spend")!.addEventListener("click", () => goShopping(host, progress, () => save(progress), showShop));
    host.querySelector(".open")!.addEventListener("click", () => {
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

  /** A rest from sums: she decorates a cake or fills a bouquet, on alternate days. */
  function makeSpecial(): void {
    const special = SPECIALS[progress.days % SPECIALS.length]!;
    const customer = CUSTOMERS[progress.days % CUSTOMERS.length]!;
    const [firstName] = customer.name.split(" ") as [string];
    host.innerHTML = `
      <div class="bakery making">
        ${room(progress.decor)}
        <div class="workbench"></div>
        <div class="guide">
          <div class="asking">${drawingOf(customer.drawing)}</div>
          <p class="speech" role="status">${firstName} ${special.ask}</p>
          <button class="big-button give" type="button">All done!</button>
        </div>
      </div>`;
    const stage = host.querySelector<HTMLElement>(".bakery")!;
    const speech = host.querySelector<HTMLElement>(".speech")!;
    const give = host.querySelector<HTMLButtonElement>(".give")!;
    const bench = host.querySelector<HTMLElement>(".workbench")!;
    let pieces = 0;
    decorate(bench, special, {
      picked: () => {
        if (pieces === 0) speech.textContent = special.place;
      },
      changed: (count) => {
        playSound("plant");
        pieces = count;
        speech.textContent = count ? "Lovely! Add as many as you like, then press All done!" : `${firstName} ${special.ask}`;
        give.classList.toggle("ready", count > 0);
      },
    });
    const finished = () => {
      // Never a dead button: it says what is missing.
      if (pieces === 0) {
        speech.textContent = special.place;
        return;
      }
      give.removeEventListener("click", finished);
      progress.special = false;
      save(progress);
      bench.classList.add("finished-work");
      bench.inert = true;
      speech.classList.add("good");
      speech.innerHTML = `<strong>Wow!</strong> ${firstName} loves your ${special.name}!`;
      celebrate(stage, "butterflies", "big");
      playSound("finish");
      give.textContent = "Next";
      give.disabled = true;
      setTimeout(() => (give.disabled = false), SETTLE_MS);
      give.addEventListener("click", next);
    };
    give.addEventListener("click", finished);
  }

  function closeShop(): void {
    const { skill } = progress.ladder;
    host.innerHTML = `
      <div class="bakery front">
        <h2 role="status">What a day! You earned ${progress.today} royal coins.</h2>
        <div class="shelf">${CUSTOMERS.slice(0, 4).map(({ drawing }) => `<div class="guest">${drawingOf(drawing)}</div>`).join("")}</div>
        <p class="earned">${skill < SKILLS.length ? `Learning now: ${SKILLS[skill]!.name}` : "You know every skill in the shop!"}<span class="learned">${coinSvg()} To spend: ${progress.coins}</span></p>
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
    watch.stop();
    document.removeEventListener("click", waitAgain);
    document.removeEventListener("keydown", waitAgain);
    host.replaceChildren();
  };
}
