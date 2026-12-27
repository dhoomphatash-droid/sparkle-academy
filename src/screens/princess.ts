import type { Look } from "../core/save";

interface Drawing {
  name: string;
  skin: string;
  hair: string;
  dress: string;
  /** Hair behind the head, then hair in front of it. */
  back: string;
  front: string;
}

const FRINGE = "M58 92 Q56 44 100 42 Q144 44 142 92 Q132 66 100 66 Q68 66 58 92 Z";

const DRAWINGS: Record<Look, Drawing> = {
  rose: {
    name: "Long wavy hair, pink dress",
    skin: "#f2c29b",
    hair: "#8a4b2a",
    dress: "#c2477f",
    back: `<path d="M100 38 C40 38 50 96 44 128 C38 158 52 176 66 182 H134 C148 176 162 158 156 128 C150 96 160 38 100 38 Z"/>`,
    front: `<path d="${FRINGE}"/>`,
  },
  luna: {
    name: "Curly hair, purple dress",
    skin: "#7a4b2e",
    hair: "#2b1a18",
    dress: "#8a5cd0",
    back: [[58, 66], [80, 46], [108, 42], [134, 54], [148, 80], [50, 94], [152, 108], [54, 120], [146, 128]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="25"/>`)
      .join(""),
    front: `<path d="M60 86 Q62 52 100 50 Q138 52 140 86 Q130 66 116 72 Q108 62 98 71 Q88 62 80 73 Q68 68 60 86 Z"/>`,
  },
  fern: {
    name: "Two plaits, green dress",
    skin: "#c98a62",
    hair: "#3a2230",
    dress: "#2f7d5b",
    back: [50, 150]
      .map((x) => [104, 124, 144, 164].map((y) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="13"/>`).join(""))
      .join(""),
    front: `<path d="M56 100 Q50 42 100 42 Q150 42 144 100 Q136 74 100 52 Q64 74 56 100 Z"/>`,
  },
  sunny: {
    name: "Short golden hair, blue dress",
    skin: "#fbd9b5",
    hair: "#e8a83a",
    dress: "#2f7fb5",
    back: `<path d="M100 38 C48 38 44 88 48 124 Q50 138 66 138 H134 Q150 138 152 124 C156 88 152 38 100 38 Z"/>`,
    front: `<path d="M58 94 Q54 42 100 42 Q146 42 142 94 Q138 72 88 60 Q72 74 58 94 Z"/>`,
  },
};

export function princessName(look: Look): string {
  return DRAWINGS[look].name;
}

export function princess(look: Look): string {
  const { skin, hair, dress, back, front } = DRAWINGS[look];
  return `
  <svg viewBox="0 0 200 220" aria-hidden="true">
    <g fill="${hair}">${back}</g>
    <path d="M88 128 h24 v30 h-24 z" fill="${skin}"/>
    <path d="M30 220 Q34 160 84 152 Q100 172 116 152 Q166 160 170 220 Z" fill="${dress}"/>
    <path d="M84 152 Q100 172 116 152" fill="none" stroke="#ffd36b" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="100" cy="96" rx="42" ry="46" fill="${skin}"/>
    <g fill="${hair}">${front}</g>
    <path d="M68 50 L62 18 L82 34 L100 10 L118 34 L138 18 L132 50 Q100 40 68 50 Z" fill="#ffd36b" stroke="#d99a2b" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="100" cy="34" r="5" fill="#c2477f"/>
    <circle cx="83" cy="100" r="5" fill="#2b1a28"/><circle cx="117" cy="100" r="5" fill="#2b1a28"/>
    <circle cx="74" cy="114" r="7" fill="#ff8fa8" opacity=".5"/><circle cx="126" cy="114" r="7" fill="#ff8fa8" opacity=".5"/>
    <path d="M88 116 Q100 128 112 116" fill="none" stroke="#2b1a28" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}
