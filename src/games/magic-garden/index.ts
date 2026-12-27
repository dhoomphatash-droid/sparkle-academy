import type { Game } from "../../core/game";
import { flower } from "../../screens/castle-scene";
import { flowerGrid } from "../../screens/flowers";

const COLOURS = ["#ff8fa8", "#fff3f6"];

export const magicGarden: Game = {
  id: "magic-garden",
  title: "Magic Garden",
  comingSoon: true,
  icon: `<svg viewBox="0 0 240 180" aria-hidden="true">
    <rect width="240" height="180" fill="#7cc8e8"/>
    <path d="M0 70 Q120 30 240 70 V180 H0 Z" fill="#5fb585"/>
    ${flowerGrid(2, 3, 120, 68, 70, 64)
      .map((spot, i) => flower(spot.x, spot.y, COLOURS[Math.floor(i / 3)] ?? "#fff"))
      .join("")}
  </svg>`,
};
