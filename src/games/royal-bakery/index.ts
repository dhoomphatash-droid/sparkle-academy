import type { PlayableGame } from "../../core/game";
import { GOODS } from "./goods";
import { playBakery } from "./play";
import { type BakeryProgress, newBakery, readBakery } from "./progress";
import { showBakeryReport } from "./report";
import "./style.css";

const at = (item: number, x: number, y: number) => `<g transform="translate(${x} ${y}) scale(.8)">${GOODS[item]!.drawing}</g>`;

const icon = `<svg viewBox="0 0 240 180" aria-hidden="true">
  <rect width="240" height="180" fill="#ffe0cc"/>
  <rect y="132" width="240" height="48" fill="#a9694a"/><rect y="126" width="240" height="12" fill="#c98a62"/>
  ${Array.from({ length: 6 }, (_, i) => `<path d="M${i * 40} 0 h40 v26 a20 16 0 0 1 -40 0 Z" fill="${i % 2 ? "#fff8ec" : "#c2477f"}"/>`).join("")}
  ${at(0, 60, 90)}${at(1, 120, 88)}${at(10, 182, 90)}
</svg>`;

export const royalBakery: PlayableGame<BakeryProgress> = {
  id: "royal-bakery",
  title: "Royal Bakery",
  icon,
  newProgress: newBakery,
  readProgress: readBakery,
  start: playBakery,
  report: showBakeryReport,
};
