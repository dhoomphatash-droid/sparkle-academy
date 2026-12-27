import { flower } from "../../core/art";
import type { PlayableGame } from "../../core/game";
import { showMathsReport } from "../../core/maths/report";
import { playGarden } from "./play";
import { type GardenProgress, newGarden, readGarden } from "./progress";

const icon = `<svg viewBox="0 0 240 180" aria-hidden="true">
  <rect width="240" height="180" fill="#7cc8e8"/>
  <path d="M0 70 Q120 30 240 70 V180 H0 Z" fill="#5fb585"/>
  ${[50, 120, 190].map((x) => flower(x, 68, "#ff8fa8") + flower(x, 132, "#fff3f6")).join("")}
</svg>`;

export const magicGarden: PlayableGame<GardenProgress> = {
  id: "magic-garden",
  title: "Magic Garden",
  icon,
  newProgress: newGarden,
  readProgress: readGarden,
  start: playGarden,
  report: (host, { practice, history }) => showMathsReport(host, practice, history),
};
