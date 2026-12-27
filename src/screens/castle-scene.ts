import { GLOW, fairy, flower } from "../core/art";
import { flowerGrid } from "./flowers";

const WALL = "#fff1dc";
const WALL_SHADE = "#f3d7bd";
const ROOF = "#c2477f";
const ROOF_SHADE = "#9c3167";

function tower(x: number, top: number, width: number, base: number): string {
  const mid = x + width / 2;
  const roofTop = top - width * 1.35;
  const eave = width * 0.16;
  return `
    <rect x="${x}" y="${top}" width="${width}" height="${base - top}" fill="${WALL}"/>
    <rect x="${mid + width * 0.18}" y="${top}" width="${width * 0.32}" height="${base - top}" fill="${WALL_SHADE}"/>
    <path d="M${mid} ${roofTop} L${x + width + eave} ${top + 6} H${x - eave} Z" fill="${ROOF}"/>
    <path d="M${mid} ${roofTop} L${x + width + eave} ${top + 6} H${mid + width * 0.18} Z" fill="${ROOF_SHADE}"/>
    <path d="M${mid} ${roofTop + 4} v-46" stroke="#7a4a2b" stroke-width="4"/>
    <path class="flag" d="M${mid} ${roofTop - 42} l38 12 l-38 13 z" fill="${GLOW}"/>
    <path d="M${mid - 13} ${top + 66} v-22 a13 13 0 0 1 26 0 v22 z" fill="${GLOW}" stroke="${ROOF_SHADE}" stroke-width="4"/>`;
}

function battlements(x: number, y: number, count: number, size: number): string {
  return Array.from(
    { length: count },
    (_, i) => `<rect x="${x + i * size * 2}" y="${y - size}" width="${size}" height="${size + 1}" fill="${WALL}"/>`,
  ).join("");
}

function cloud(x: number, y: number, scale: number): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#fff" opacity=".85">
    <ellipse rx="90" ry="24"/><circle cx="-34" cy="-16" r="30"/><circle cx="16" cy="-28" r="40"/></g>`;
}

const ROW_COLOURS = ["#ff8fa8", "#fff3f6", "#a77be0"];

/** The kingdom, drawn entirely in code. Decorative, so hidden from screen readers. */
export function castleScene({ flowers = true } = {}): string {
  const beds = [250, 1350]
    .flatMap((centre) => flowerGrid(3, 5, centre, 690, 72, 68))
    .map((spot, i) => flower(spot.x, spot.y, ROW_COLOURS[Math.floor((i % 15) / 5)] ?? "#fff"))
    .join("");

  return `
  <svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#7cc8e8"/><stop offset=".6" stop-color="#d3eef0"/><stop offset="1" stop-color="#ffe9cf"/>
      </linearGradient>
    </defs>
    <rect y="-900" width="1600" height="901" fill="#7cc8e8"/>
    <rect width="1600" height="900" fill="url(#sky)"/>
    ${cloud(210, 250, 1.1)}${cloud(1400, 190, 1.3)}${cloud(1130, 330, 0.7)}
    <path d="M0 610 Q260 470 560 590 T1120 570 T1600 560 V900 H0 Z" fill="#8fcfa6"/>
    <g transform="translate(0 40)">
    ${tower(600, 430, 84, 740)}${tower(916, 430, 84, 740)}
    ${tower(684, 380, 70, 740)}${tower(846, 380, 70, 740)}
    <rect x="640" y="530" width="320" height="210" fill="${WALL}"/>
    ${battlements(640, 530, 8, 21.3)}
    <path d="M762 690 v-62 a38 38 0 0 1 76 0 v62 z" fill="#7a4a2b" stroke="${ROOF_SHADE}" stroke-width="6"/>
    <path d="M800 592 v98" stroke="${ROOF_SHADE}" stroke-width="4"/>
    </g>
    <path d="M0 630 Q500 630 800 715 Q1100 630 1600 630 V900 H0 Z" fill="#5fb585"/>
    <path d="M760 708 Q800 700 840 708 Q860 800 960 900 H640 Q740 800 760 708 Z" fill="#fbe3bd"/>
    ${flowers ? beds : ""}
    ${fairy(470, 520, "#ff8fa8")}${fairy(1140, 480, "#a77be0")}
  </svg>`;
}
