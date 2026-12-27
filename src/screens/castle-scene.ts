import { flowerGrid } from "./flowers";

const WALL = "#fff1dc";
const WALL_SHADE = "#f3d7bd";
const ROOF = "#c2477f";
const ROOF_SHADE = "#9c3167";
const GLOW = "#ffd36b";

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

function flower(x: number, y: number, colour: string): string {
  const petals = [0, 72, 144, 216, 288]
    .map((a) => `<ellipse cy="-11" rx="8" ry="11" transform="rotate(${a})" fill="${colour}"/>`)
    .join("");
  return `
    <g transform="translate(${x} ${y})">
      <path d="M0 0 V38 M0 28 q-15 -3 -17 -15 q15 1 17 15 M0 28 q15 -3 17 -15 q-15 1 -17 15" stroke="#2f7d5b" stroke-width="4" fill="#2f7d5b"/>
      ${petals}<circle r="7" fill="${GLOW}"/>
    </g>`;
}

function fairy(x: number, y: number, dress: string, delay: number): string {
  return `
    <g transform="translate(${x} ${y})"><g class="fairy" style="animation-delay:${delay}s">
      <circle r="58" fill="#fff" opacity=".35"/>
      <g fill="#fff" opacity=".9" stroke="#a9d8e6" stroke-width="2">
        <ellipse cx="-22" cy="-8" rx="24" ry="13" transform="rotate(28 -22 -8)"/>
        <ellipse cx="22" cy="-8" rx="24" ry="13" transform="rotate(-28 22 -8)"/>
      </g>
      <path d="M-5 30 v14 M5 30 v14" stroke="#c98a62" stroke-width="4" stroke-linecap="round"/>
      <path d="M0 -8 L19 33 Q0 41 -19 33 Z" fill="${dress}"/>
      <path d="M6 4 L27 -10" stroke="#c98a62" stroke-width="4" stroke-linecap="round"/>
      <path d="M27 -23 l3.5 8 8.5 1 -6 6 1.5 9 -7.5 -4.5 -7.5 4.5 1.5 -9 -6 -6 8.5 -1z" fill="${GLOW}"/>
      <circle cy="-20" r="13" fill="#c98a62"/>
      <path d="M-14 -18 a14 14 0 0 1 28 0 q-7 -8 -14 -8 t-14 8" fill="#4d2a1e"/>
      <circle cy="-36" r="7" fill="#4d2a1e"/>
      <circle cx="-5" cy="-18" r="1.8" fill="#3a2230"/><circle cx="5" cy="-18" r="1.8" fill="#3a2230"/>
      <path d="M-4 -13 q4 4 8 0" stroke="#3a2230" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </g></g>`;
}

function cloud(x: number, y: number, scale: number): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#fff" opacity=".85">
    <ellipse rx="90" ry="24"/><circle cx="-34" cy="-16" r="30"/><circle cx="16" cy="-28" r="40"/></g>`;
}

const ROW_COLOURS = ["#ff8fa8", "#fff3f6", "#a77be0"];

/** The kingdom, drawn entirely in code. Decorative, so hidden from screen readers. */
export function castleScene(): string {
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
    ${beds}
    ${fairy(470, 520, "#ff8fa8", 0)}${fairy(1140, 480, "#a77be0", -1.5)}
  </svg>`;
}
