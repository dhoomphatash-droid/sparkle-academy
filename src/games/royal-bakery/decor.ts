import { flower, unicorn } from "../../core/art";
import { GOODS } from "./goods";

export const SLOTS = ["wall", "counter", "hanging", "left", "right"] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Record<Slot, string> = { wall: "Walls", counter: "Counter", hanging: "Up high", left: "Left side", right: "Right side" };

export interface Decoration {
  /** Permanent: save files use it. */
  id: string;
  slot: Slot;
  name: string;
  /** Royal coins. */
  price: number;
  /** Walls, counters and hangings repeat a tile this wide and high. Others are drawn in 100 by 120, standing on the bottom. */
  tile?: readonly [number, number];
  art: string;
}

const rect = (w: number, h: number, fill: string) => `<rect width="${w}" height="${h}" fill="${fill}"/>`;
const star = (x: number, y: number, size: number) =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0 -10 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 z" fill="#ffd36b"/>`;
const treat = (name: string, x: number, y: number, scale: number) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${GOODS.find((good) => good.name === name)!.drawing}</g>`;
const string = `<path d="M0 6 Q40 22 80 6" fill="none" stroke="#8f2a5d" stroke-width="3"/>`;

/** What her coins can buy, cheapest first in each place. */
export const DECORATIONS: readonly Decoration[] = [
  { id: "wall-stripes", slot: "wall", name: "Candy stripes", price: 30, tile: [80, 80], art: `${rect(80, 80, "#ffe3ec")}${rect(40, 80, "#ffc4d6")}` },
  {
    id: "wall-clouds",
    slot: "wall",
    name: "Fluffy clouds",
    price: 90,
    tile: [180, 120],
    art: `${rect(180, 120, "#bfe3f5")}<g fill="#fff"><ellipse cx="50" cy="40" rx="30" ry="13"/><circle cx="42" cy="32" r="13"/><circle cx="60" cy="30" r="15"/><ellipse cx="135" cy="95" rx="26" ry="11"/><circle cx="130" cy="87" r="12"/><circle cx="145" cy="88" r="10"/></g>`,
  },
  { id: "wall-stars", slot: "wall", name: "Starry night", price: 200, tile: [140, 120], art: `${rect(140, 120, "#4a3a8c")}${star(30, 30, 1.2)}${star(100, 80, 0.9)}<circle cx="80" cy="24" r="2.5" fill="#fff"/><circle cx="30" cy="92" r="2.5" fill="#fff"/><circle cx="125" cy="30" r="2" fill="#fff"/>` },
  {
    id: "wall-rainbow",
    slot: "wall",
    name: "Rainbows",
    price: 400,
    tile: [180, 120],
    art: `${rect(180, 120, "#fff3f6")}${["#ff5c8a", "#ff9d4d", "#ffd36b", "#5fd08a", "#4fc3f7", "#8a5cd0"].map((colour, i) => `<path d="M${40 + i * 7} 90 a${50 - i * 7} ${50 - i * 7} 0 0 1 ${100 - i * 14} 0" fill="none" stroke="${colour}" stroke-width="7"/>`).join("")}`,
  },
  { id: "counter-mint", slot: "counter", name: "Mint tiles", price: 40, tile: [80, 80], art: `${rect(80, 80, "#8fd0b8")}${rect(40, 40, "#79bfa5")}<rect x="40" y="40" width="40" height="40" fill="#79bfa5"/>` },
  { id: "counter-marble", slot: "counter", name: "Marble", price: 100, tile: [200, 140], art: `${rect(200, 140, "#dfe3ec")}<path d="M0 40 Q50 20 90 60 T200 40 M20 140 Q60 90 120 110 T200 100" fill="none" stroke="#c3cad8" stroke-width="5"/>` },
  { id: "counter-gingerbread", slot: "counter", name: "Gingerbread", price: 180, tile: [120, 60], art: `${rect(120, 60, "#b9743c")}<path d="M0 12 q15 14 30 0 t30 0 t30 0 t30 0" fill="none" stroke="#fff3e0" stroke-width="6"/><circle cx="30" cy="42" r="7" fill="#e23b4e"/><circle cx="90" cy="42" r="7" fill="#5fd08a"/>` },
  { id: "hang-bunting", slot: "hanging", name: "Bunting", price: 25, tile: [80, 46], art: `${string}<path d="M6 9 L30 14 L16 38 Z" fill="#ff8fa8"/><path d="M44 15 L70 10 L60 36 Z" fill="#8a5cd0"/>` },
  { id: "hang-lights", slot: "hanging", name: "Fairy lights", price: 80, tile: [80, 46], art: `${string}${[["#ffd36b", 14, 18], ["#4fc3f7", 40, 23], ["#ff5c8a", 66, 18]].map(([colour, x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${colour}" opacity=".35"/><circle cx="${x}" cy="${y}" r="7" fill="${colour}"/>`).join("")}` },
  { id: "hang-roses", slot: "hanging", name: "Rose garland", price: 220, tile: [80, 46], art: `<path d="M0 10 Q40 34 80 10" fill="none" stroke="#2f7d5b" stroke-width="7"/>${[[0, 12], [40, 23], [80, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#d43a5e"/><path d="M${x! - 6} ${y} a6 6 0 1 1 9 5" fill="none" stroke="#8f1f3f" stroke-width="3"/>`).join("")}` },
  { id: "left-flowers", slot: "left", name: "Flower pot", price: 35, art: `${flower(28, 50, "#ff8fa8")}${flower(72, 50, "#b48cf0")}${flower(50, 32, "#ffffff")}<path d="M50 60 V84" stroke="#2f7d5b" stroke-width="4"/><path d="M18 80 H82 L74 120 H26 Z" fill="#c2643a"/><rect x="13" y="74" width="74" height="13" rx="5" fill="#d97b4e"/>` },
  {
    id: "left-cat",
    slot: "left",
    name: "Shop cat",
    price: 150,
    art: `<path d="M76 104 q24 -8 14 -36" fill="none" stroke="#f0a04b" stroke-width="10" stroke-linecap="round"/><ellipse cx="50" cy="92" rx="30" ry="28" fill="#f0a04b"/><ellipse cx="50" cy="98" rx="16" ry="19" fill="#fff3e0"/>
      <path d="M24 34 L26 8 L44 22 Z M76 34 L74 8 L56 22 Z" fill="#f0a04b"/><circle cx="50" cy="42" r="28" fill="#f0a04b"/><path d="M50 15 v10 M40 17 v8 M60 17 v8" stroke="#c97a26" stroke-width="4" stroke-linecap="round"/>
      <circle cx="40" cy="40" r="4" fill="#2b1a28"/><circle cx="60" cy="40" r="4" fill="#2b1a28"/><path d="M46 49 h8 l-4 5 z" fill="#ff8fa8"/><path d="M42 57 q4 4 8 -2 q4 6 8 2" fill="none" stroke="#2b1a28" stroke-width="2.5" stroke-linecap="round"/><path d="M28 69 q22 12 44 0" fill="none" stroke="#c2477f" stroke-width="7"/>`,
  },
  { id: "left-unicorn", slot: "left", name: "Unicorn statue", price: 350, art: `<g transform="translate(48 58) scale(.86)">${unicorn(0, 0, "#ffffff", "#ffd36b", "#ff8fa8")}</g><rect x="8" y="103" width="84" height="17" rx="5" fill="#b48cf0"/>` },
  { id: "right-jar", slot: "right", name: "Cookie jar", price: 45, art: `<rect x="16" y="40" width="68" height="80" rx="16" fill="#d6ecff" stroke="#8fb8d6" stroke-width="4"/>${treat("cookie", 36, 100, 0.36)}${treat("cookie", 64, 100, 0.36)}${treat("cookie", 50, 78, 0.36)}<rect x="12" y="28" width="76" height="16" rx="8" fill="#c2477f"/><circle cx="50" cy="22" r="8" fill="#c2477f"/>` },
  { id: "right-teapot", slot: "right", name: "Royal teapot", price: 120, art: `<path d="M78 76 q22 -4 16 -28" fill="none" stroke="#8a5cd0" stroke-width="11" stroke-linecap="round"/><path d="M20 66 q-22 16 2 36" fill="none" stroke="#8a5cd0" stroke-width="8"/><ellipse cx="50" cy="86" rx="35" ry="32" fill="#a77be0"/><path d="M26 58 Q50 36 74 58 Z" fill="#8a5cd0"/><circle cx="50" cy="42" r="7" fill="#ffd36b"/>${star(50, 86, 1.6)}<rect x="30" y="112" width="40" height="8" rx="4" fill="#8a5cd0"/>` },
  {
    id: "right-cakes",
    slot: "right",
    name: "Cupcake tower",
    price: 260,
    art: `<path d="M50 20 V114" stroke="#ffd36b" stroke-width="6"/><g fill="#fff3f6" stroke="#e0a8bd" stroke-width="2"><rect x="6" y="112" width="88" height="7" rx="3"/><rect x="16" y="78" width="68" height="6" rx="3"/><rect x="28" y="46" width="44" height="6" rx="3"/></g>
      ${[20, 50, 80].map((x) => treat("cupcake", x, 98, 0.29)).join("")}${[34, 66].map((x) => treat("cupcake", x, 65, 0.28)).join("")}${treat("cupcake", 50, 31, 0.32)}`,
  },
];

export type Decor = Partial<Record<Slot, string>>;
/** Shown when nothing has been bought for a place. */
export const PLAIN: Record<Slot, string> = { wall: "Peach", counter: "Wood", hanging: "Nothing", left: "Nothing", right: "Nothing" };

const find = (id: string | undefined) => DECORATIONS.find((item) => item.id === id);

/** A rectangle filled with a repeating tile. */
function tiled({ id, tile, art }: Decoration, place: string): string {
  const [w, h] = tile!;
  return `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${art}</pattern><rect ${place} fill="url(#${id})"/>`;
}

/** Her shop's walls, counter and decorations, to go behind everything else. */
export function room(decor: Decor): string {
  const wall = find(decor.wall);
  const counter = find(decor.counter);
  const hanging = find(decor.hanging);
  const beside = (slot: "left" | "right") => {
    const item = find(decor[slot]);
    return item ? `<svg class="beside ${slot}" viewBox="0 0 100 120" preserveAspectRatio="xMidYMax meet">${item.art}</svg>` : "";
  };
  return `
    <div class="room" aria-hidden="true">
      <svg class="walls">
        ${wall ? tiled(wall, `width="100%" height="60%"`) : `<rect width="100%" height="60%" fill="#ffe0cc"/>`}
        <svg y="60%" width="100%" height="40%">${counter ? tiled(counter, `width="100%" height="100%"`) : `<rect width="100%" height="100%" fill="#a9694a"/>`}</svg>
        <rect y="58%" width="100%" height="2%" fill="#c98a62"/>
        ${hanging ? tiled(hanging, `width="100%" height="46"`) : ""}
      </svg>
      ${beside("left")}${beside("right")}
    </div>`;
}

/** A small picture for the shopping list. */
export function sample(item: Decoration | undefined, slot: Slot): string {
  const plain = { wall: "#ffe0cc", counter: "#a9694a" }[slot as string];
  if (!item && plain) return `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rect(100, 60, plain)}</svg>`;
  if (!item) return `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M30 30 H70" stroke="#c9ab95" stroke-width="8" stroke-linecap="round"/></svg>`;
  if (!item.tile) return `<svg viewBox="-50 0 200 120" aria-hidden="true">${item.art}</svg>`;
  const [w, h] = item.tile;
  return item.slot === "hanging"
    ? `<svg viewBox="-3 -3 166 52" aria-hidden="true">${item.art}<g transform="translate(80 0)">${item.art}</g></svg>`
    : `<svg viewBox="0 ${h / 8} ${w} ${h / 2}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${item.art}</svg>`;
}

/** Reads what she owns from a save. Anything unknown is left out. */
export function readOwned(raw: unknown): string[] {
  return Array.isArray(raw) ? DECORATIONS.filter(({ id }) => raw.includes(id)).map(({ id }) => id) : [];
}

export function readDecor(raw: unknown, owned: readonly string[]): Decor {
  if (typeof raw !== "object" || raw === null) return {};
  const decor: Decor = {};
  for (const slot of SLOTS) {
    const id = (raw as Decor)[slot];
    if (typeof id === "string" && owned.includes(id) && find(id)?.slot === slot) decor[slot] = id;
  }
  return decor;
}
