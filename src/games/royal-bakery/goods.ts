import { flower } from "../../core/art";

export interface Good {
  name: string;
  plural: string;
  /** Drawn around (0, 0), about 100 units square. */
  drawing: string;
}

const good = (name: string, drawing: string): Good => ({ name, plural: name === "daisy" ? "daisies" : `${name}s`, drawing });
/** The shared flower, made big enough to stand beside a cake. */
const bloom = (colour: string) => `<g transform="translate(0 -18) scale(1.7)">${flower(0, 0, colour)}</g>`;
const stem = `<path d="M0 0 V48 M0 34 q-20 -4 -22 -20 q20 1 22 20 M0 34 q20 -4 22 -20 q-20 1 -22 20" stroke="#2f7d5b" stroke-width="6" fill="#2f7d5b"/>`;

/** Everything the shop can sell, in the order it arrives. Names all work after "a". Add new ones at the end. */
export const GOODS: readonly Good[] = [
  good(
    "cupcake",
    `<path d="M-30 6 H30 L22 46 H-22 Z" fill="#8a5cd0"/><path d="M-14 8 L-10 45 M0 8 V45 M14 8 L10 45" stroke="#fff" stroke-width="3" opacity=".6"/>
     <path d="M-36 8 C-44 -12 -24 -18 -22 -20 C-18 -40 18 -40 22 -20 C24 -18 44 -12 36 8 Z" fill="#ff8fa8"/><circle cy="-38" r="9" fill="#d43a5e"/>`,
  ),
  good("tulip", `${stem}<path d="M-24 -40 Q-14 -30 -10 -34 Q0 -56 10 -34 Q14 -30 24 -40 Q32 4 0 6 Q-32 4 -24 -40 Z" fill="#ff5c8a"/>`),
  good(
    "cookie",
    `<circle r="40" fill="#e0a860"/><circle r="40" fill="none" stroke="#c4863c" stroke-width="5"/>
     ${[[-16, -14], [14, -20], [2, 6], [-20, 16], [22, 14], [4, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#5e3320"/>`).join("")}`,
  ),
  good(
    "rose",
    `${stem}<circle cy="-18" r="27" fill="#d43a5e"/><path d="M-20 -20 a20 20 0 0 1 38 -6 M-13 -12 a14 14 0 0 1 24 -12 M-6 -14 a7 7 0 1 1 10 4" fill="none" stroke="#8f1f3f" stroke-width="5" stroke-linecap="round"/>`,
  ),
  good(
    "tart",
    `<path d="M-42 6 H42 L32 34 H-32 Z" fill="#d99a4a"/><ellipse cy="6" rx="42" ry="13" fill="#f2c27c"/><ellipse cy="4" rx="34" ry="9" fill="#fff3c4"/>
     ${[-22, 0, 22].map((x) => `<path d="M${x - 11} -8 Q${x} -20 ${x + 11} -8 Q${x + 8} 10 ${x} 10 Q${x - 8} 10 ${x - 11} -8 Z" fill="#e23b4e"/><path d="M${x - 8} -10 L${x} -17 L${x + 8} -10 Z" fill="#2f7d5b"/>`).join("")}`,
  ),
  good("daisy", bloom("#ffffff")),
  good(
    "doughnut",
    `<circle r="40" fill="#e0a860"/><circle r="35" fill="#b48cf0"/><circle r="13" fill="#fff8ec"/><circle r="13" fill="none" stroke="#c4863c" stroke-width="4"/>
     ${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<rect x="-6" y="-27" width="12" height="5" rx="2.5" transform="rotate(${a}) rotate(${i * 40} 0 -24)" fill="${i % 2 ? "#ffd36b" : "#fff"}"/>`).join("")}`,
  ),
  good(
    "sunflower",
    `${stem}<g transform="translate(0 -16)">${Array.from({ length: 12 }, (_, i) => `<ellipse cy="-24" rx="7" ry="13" transform="rotate(${i * 30})" fill="#ffc93c"/>`).join("")}<circle r="16" fill="#6b3d1f"/></g>`,
  ),
  good(
    "pie",
    `<path d="M-44 4 H44 L34 32 H-34 Z" fill="#b9c4cf"/><path d="M-46 6 Q-40 -30 0 -32 Q40 -30 46 6 Z" fill="#e0a860"/>
     <path d="M-20 -8 L-14 -18 M0 -10 V-22 M20 -8 L14 -18" stroke="#8a4b2a" stroke-width="5" stroke-linecap="round"/><path d="M-46 6 q8 8 15 0 q8 8 15 0 q8 8 16 0 q8 8 16 0 q8 8 15 0 q8 8 15 0" fill="none" stroke="#c4863c" stroke-width="6"/>`,
  ),
  good(
    "bluebell",
    `<path d="M-6 48 C-10 10 -4 -34 22 -38" stroke="#2f7d5b" stroke-width="6" fill="none"/>
     ${[[22, -30], [2, -18], [-10, 6]].map(([x, y]) => `<path d="M${x! - 11} ${y! + 20} Q${x! - 9} ${y! - 6} ${x} ${y! - 6} Q${x! + 9} ${y! - 6} ${x! + 11} ${y! + 20} l-7 -5 l-4 6 l-4 -6 Z" fill="#5a7be0"/>`).join("")}`,
  ),
  good(
    "birthday cake",
    `<rect x="-42" y="6" width="84" height="38" rx="8" fill="#ff8fa8"/><rect x="-30" y="-20" width="60" height="28" rx="8" fill="#fff3f6"/>
     <path d="M-42 14 q7 12 14 0 q7 12 14 0 q7 12 14 0 q7 12 14 0 q7 12 14 0 q7 12 14 0 V8 H-42 Z" fill="#fff"/>
     ${[-16, 0, 16].map((x) => `<rect x="${x - 3}" y="-38" width="6" height="19" fill="#8a5cd0"/><ellipse cx="${x}" cy="-43" rx="4" ry="7" fill="#ffb300"/>`).join("")}`,
  ),
  good(
    "bouquet",
    `<g transform="translate(-20 -14)">${flower(0, 0, "#ff8fa8")}</g><g transform="translate(20 -14)">${flower(0, 0, "#b48cf0")}</g><g transform="translate(0 -28)">${flower(0, 0, "#ffffff")}</g>
     <path d="M-34 6 L0 50 L34 6 Q0 22 -34 6 Z" fill="#c2477f"/><path d="M-14 28 H14" stroke="#ffd36b" stroke-width="7" stroke-linecap="round"/>`,
  ),
];

/** The shop opens with these. The rest arrive as gifts. */
export const FIRST_GOODS = 6;
