import { celebrate } from "../../core/celebrate";
import { playSound } from "../../core/sound";
import { coinPicture } from "./coins";
import { DECORATIONS, type Decor, type Decoration, PLAIN, SLOTS, SLOT_NAMES, type Slot, room, sample } from "./decor";
import { GOODS } from "./goods";
import type { BakeryProgress } from "./progress";

/** Where royal coins are spent. Anything can be tried first; nothing bought is ever lost. */
export function goShopping(host: HTMLElement, progress: BakeryProgress, save: () => void, leave: () => void): void {
  let slot: Slot = "hanging";
  /** Something she is trying but hasn't bought. */
  let trying: Decoration | null = null;

  host.innerHTML = `
    <div class="bakery front shopping">
      <div class="shop-top">
        <div class="slots">${SLOTS.map((name) => `<button class="quiet-button" type="button" data-slot="${name}">${SLOT_NAMES[name]}</button>`).join("")}</div>
        <p class="earned"></p>
      </div>
      <div class="shop-floor">
        <div class="preview" role="img" aria-label="Your shop"></div>
        <div class="offers"></div>
      </div>
      <div class="shop-bottom">
        <p class="speech" role="status"></p>
        <button class="big-button buy" type="button">Buy it!</button>
        <button class="big-button done" type="button">Done</button>
      </div>
    </div>`;
  const get = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
  const speech = get(".speech");
  const buy = get<HTMLButtonElement>(".buy");

  const say = (text: string, headline = "") => {
    speech.className = headline ? "speech good" : "speech";
    const strong = document.createElement("strong");
    strong.textContent = headline;
    speech.replaceChildren(...(headline ? [strong, ` ${text}`] : [text]));
  };

  const draw = () => {
    const decor: Decor = trying ? { ...progress.decor, [trying.slot]: trying.id } : progress.decor;
    get(".earned").innerHTML = `${coinPicture(10)} ${progress.coins}`;
    get(".preview").innerHTML = `${room(decor)}<div class="wares-shown">${[0, 1, 10].map((i) => `<svg viewBox="-56 -56 112 112">${GOODS[i]!.drawing}</svg>`).join("")}</div>`;
    for (const button of host.querySelectorAll<HTMLElement>("[data-slot]")) {
      button.setAttribute("aria-pressed", String(button.dataset.slot === slot));
    }
    const chosen = decor[slot];
    const offer = (item: Decoration | undefined) => {
      const mine = !item || progress.owned.includes(item.id);
      return `<button class="offer" type="button" data-offer="${item?.id ?? ""}" aria-pressed="${chosen === item?.id}">
        ${sample(item, slot)}<span>${item?.name ?? PLAIN[slot]}</span><span class="cost${mine ? " mine" : ""}">${!item ? "Free" : mine ? "✓ Yours" : `${item.price} coins`}</span></button>`;
    };
    get(".offers").innerHTML = [undefined, ...DECORATIONS.filter((item) => item.slot === slot)].map(offer).join("");
    buy.hidden = !trying || trying.price > progress.coins;
  };

  host.querySelector(".slots")!.addEventListener("click", (event) => {
    const chosen = (event.target as HTMLElement).closest<HTMLElement>("[data-slot]")?.dataset.slot as Slot | undefined;
    if (!chosen) return;
    slot = chosen;
    trying = null;
    say("Click anything to try it in your shop!");
    draw();
  });
  get(".offers").addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-offer]");
    if (!button) return;
    const item = DECORATIONS.find(({ id }) => id === button.dataset.offer);
    trying = null;
    playSound("plant");
    if (item && !progress.owned.includes(item.id)) {
      trying = item;
      const short = item.price - progress.coins;
      say(short > 0 ? `It costs ${item.price}. You need ${short} more. Serve some customers and come back!` : `It costs ${item.price}, and you have ${progress.coins}. Shall we buy it?`);
    } else {
      if (item) progress.decor = { ...progress.decor, [slot]: item.id };
      else {
        const { [slot]: _, ...rest } = progress.decor;
        progress.decor = rest;
      }
      save();
      say("Lovely choice!");
    }
    draw();
    host.querySelector<HTMLElement>(`[data-offer="${item?.id ?? ""}"]`)?.focus();
  });
  buy.addEventListener("click", () => {
    if (!trying || trying.price > progress.coins) return;
    const { id, price, name } = trying;
    const before = progress.coins;
    progress.coins -= price;
    progress.owned = [...progress.owned, id];
    progress.decor = { ...progress.decor, [trying.slot]: id };
    trying = null;
    save();
    say(`${before} take away ${price} leaves ${progress.coins}.`, `${name}!`);
    celebrate(get(".bakery"), "petals");
    playSound("visitor");
    draw();
  });
  get(".done").addEventListener("click", leave);
  say("Click anything to try it in your shop!");
  draw();
}
