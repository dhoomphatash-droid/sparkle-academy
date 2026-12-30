import { flower } from "../../core/art";
import { GOODS } from "./goods";

/** Special orders have no sums and no wrong answers: she makes whatever she likes. */
export interface Special {
  name: string;
  ask: string;
  /** What to do once something is picked. */
  place: string;
  /** Drawn behind what she adds, in a 400 by 300 picture. */
  base: string;
  /** Drawn in front. */
  front: string;
  /** Where things may go: left, top, right, bottom. */
  area: readonly [number, number, number, number];
  /** Where stems meet, for flowers. */
  stems?: readonly [number, number];
  pieces: readonly { name: string; drawing: string }[];
}

const shrink = (scale: number, drawing: string) => `<g transform="scale(${scale})">${drawing}</g>`;
const good = (name: string, scale: number) => shrink(scale, GOODS.find((item) => item.name === name)!.drawing);
const bloom = (colour: string) => shrink(1.25, flower(0, 0, colour));

export const SPECIALS: readonly Special[] = [
  {
    name: "birthday cake",
    ask: "wants a birthday cake! Pick a decoration.",
    place: "Now choose a spot on the cake for it!",
    base: `<ellipse cx="200" cy="272" rx="180" ry="20" fill="#d6ecff"/>
      <rect x="50" y="150" width="300" height="118" rx="20" fill="#ff8fa8"/><rect x="100" y="60" width="200" height="100" rx="20" fill="#ffd9e4"/>
      <path d="M50 176 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 q15 26 30 0 V166 q0 -16 -16 -16 H66 q-16 0 -16 16 Z" fill="#fff"/>
      <path d="M100 82 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 q12.5 22 25 0 V76 q0 -16 -16 -16 H116 q-16 0 -16 16 Z" fill="#b48cf0"/>`,
    front: "",
    area: [60, 36, 340, 255],
    pieces: [
      { name: "strawberry", drawing: `<path d="M-16 -8 Q0 -22 16 -8 Q14 12 0 20 Q-14 12 -16 -8 Z" fill="#e23b4e"/><path d="M-13 -11 L0 -22 L13 -11 L0 -6 Z" fill="#2f7d5b"/>` },
      { name: "candle", drawing: `<rect x="-5" y="-12" width="10" height="34" rx="2" fill="#8a5cd0"/><path d="M-5 0 l10 -6 M-5 10 l10 -6" stroke="#fff" stroke-width="3"/><ellipse cy="-20" rx="5" ry="9" fill="#ffb300"/>` },
      { name: "star", drawing: `<path d="M0 -20 l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2 z" fill="#ffd36b" stroke="#b87f00" stroke-width="2"/>` },
      { name: "heart", drawing: `<path d="M0 18 C-30 -4 -16 -24 0 -10 C16 -24 30 -4 0 18 Z" fill="#c2477f"/>` },
      { name: "rose", drawing: `<circle r="17" fill="#d43a5e"/><path d="M-12 0 a12 12 0 0 1 23 -4 M-7 3 a7 7 0 1 1 12 3" fill="none" stroke="#8f1f3f" stroke-width="4" stroke-linecap="round"/>` },
    ],
  },
  {
    name: "bouquet",
    ask: "wants a bouquet! Pick a flower.",
    place: "Now choose a spot in the bouquet for it!",
    base: "",
    front: `<path d="M118 196 L176 290 H224 L282 196 Q200 236 118 196 Z" fill="#c2477f"/><path d="M160 258 H240" stroke="#ffd36b" stroke-width="16" stroke-linecap="round"/>`,
    area: [90, 40, 310, 190],
    stems: [200, 262],
    pieces: [
      { name: "pink flower", drawing: bloom("#ff8fa8") },
      { name: "white flower", drawing: bloom("#ffffff") },
      { name: "purple flower", drawing: bloom("#b48cf0") },
      { name: "tulip", drawing: good("tulip", 0.7) },
      { name: "sunflower", drawing: good("sunflower", 0.7) },
    ],
  },
];

const MOST_PIECES = 40;

interface Decorating {
  /** Called when something is picked, before it is placed. */
  picked(): void;
  /** Called with how many pieces she has added. */
  changed(count: number): void;
}

/** Fills `host` with the picture and its pieces. A piece is picked then placed, or dragged into place. */
export function decorate(host: HTMLElement, special: Special, { picked, changed }: Decorating): void {
  const [left, top, right, bottom] = special.area;
  host.innerHTML = `
    <svg class="canvas" viewBox="0 0 400 300" role="img" aria-label="Your ${special.name}">${special.base}<g class="stems"></g><g class="added"></g>${special.front}<g class="ghost"></g></svg>
    <div class="palette">
      ${special.pieces.map(({ name, drawing }, i) => `<button class="piece-button" type="button" aria-label="${name}" aria-pressed="${i === 0}" data-piece="${i}"><svg viewBox="-42 -42 84 84" aria-hidden="true">${drawing}</svg></button>`).join("")}
      <button class="quiet-button undo" type="button">Take one off</button>
    </div>`;
  const canvas = host.querySelector<SVGSVGElement>(".canvas")!;
  const added = host.querySelector<SVGGElement>(".added")!;
  const stems = host.querySelector<SVGGElement>(".stems")!;
  const buttons = [...host.querySelectorAll<HTMLElement>("[data-piece]")];
  const ghost = host.querySelector<SVGGElement>(".ghost")!;
  let chosen = 0;
  /** Until something is placed, a faint piece shows where they go. */
  const hint = () => {
    ghost.innerHTML = added.childElementCount
      ? ""
      : `<g transform="translate(${(left + right) / 2} ${(top + bottom) / 2})"><circle r="34" fill="#fff" fill-opacity=".6" stroke="#8f2a5d" stroke-width="4" stroke-dasharray="9 7"/><g opacity=".6">${special.pieces[chosen]!.drawing}</g></g>`;
  };
  hint();
  const pick = (i: number) => {
    chosen = i;
    buttons.forEach((other, n) => other.setAttribute("aria-pressed", String(n === i)));
    hint();
  };
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      pick(i);
      picked();
    });
    button.addEventListener("pointerdown", (event) => button.setPointerCapture(event.pointerId));
    button.addEventListener("pointerup", (event) => {
      const box = canvas.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return;
      pick(i);
      place(event);
    });
  });
  const place = (event: MouseEvent) => {
    const matrix = canvas.getScreenCTM();
    if (!matrix || added.childElementCount >= MOST_PIECES) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const px = Math.min(right, Math.max(left, x));
    const py = Math.min(bottom, Math.max(top, y));
    if (special.stems) stems.insertAdjacentHTML("beforeend", `<path d="M${px} ${py + 20} L${special.stems.join(" ")}" stroke="#2f7d5b" stroke-width="5"/>`);
    added.insertAdjacentHTML("beforeend", `<g transform="translate(${px} ${py})">${special.pieces[chosen]!.drawing}</g>`);
    hint();
    changed(added.childElementCount);
  };
  canvas.addEventListener("click", place);
  host.querySelector(".undo")!.addEventListener("click", () => {
    added.lastElementChild?.remove();
    stems.lastElementChild?.remove();
    hint();
    changed(added.childElementCount);
  });
}
