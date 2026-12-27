/** Drawings shared by screens and games, as SVG markup. */

export const GLOW = "#ffd36b";

export function flower(x: number, y: number, colour: string): string {
  const petals = [0, 72, 144, 216, 288]
    .map((a) => `<ellipse cy="-11" rx="8" ry="11" transform="rotate(${a})" fill="${colour}"/>`)
    .join("");
  return `
    <g transform="translate(${x} ${y})">
      <path d="M0 0 V38 M0 28 q-15 -3 -17 -15 q15 1 17 15 M0 28 q15 -3 17 -15 q-15 1 -17 15" stroke="#2f7d5b" stroke-width="4" fill="#2f7d5b"/>
      ${petals}<circle r="7" fill="${GLOW}"/>
    </g>`;
}

export function fairy(x: number, y: number, dress: string): string {
  return `
    <g transform="translate(${x} ${y})"><g class="fairy">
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

/** A unicorn facing right, about 120 units square around (x, y). */
export function unicorn(x: number, y: number, coat: string, mane: string, mane2: string): string {
  const legs = [-28, -14, 8, 21]
    .map((lx) => `<rect x="${lx}" y="18" width="10" height="34" rx="5" fill="${coat}"/><rect x="${lx}" y="44" width="10" height="9" rx="3" fill="${GLOW}"/>`)
    .join("");
  const curls = [[27, -39, 8], [17, -34, 10], [10, -22, 10], [6, -9, 10], [1, 3, 8]]
    .map(([cx, cy, r], i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? mane2 : mane}"/>`)
    .join("");
  return `
    <g transform="translate(${x} ${y})">
      <path d="M-30 2 C-62 -10 -60 24 -50 44 C-46 26 -36 26 -28 16 Z" fill="${mane}"/>
      <path d="M-30 6 C-50 4 -50 22 -44 34 C-42 22 -34 20 -28 14 Z" fill="${mane2}"/>
      ${legs}
      <ellipse cx="-3" cy="12" rx="33" ry="20" fill="${coat}"/>
      <path d="M8 16 L17 -24 L40 -14 L30 20 Z" fill="${coat}"/>
      <path d="M35 -34 L47 -61 L44 -31 Z" fill="${GLOW}" stroke="#d99a2b" stroke-width="2" stroke-linejoin="round"/>
      <path d="M22 -32 L27 -48 L34 -34 Z" fill="${coat}"/>
      <ellipse cx="34" cy="-22" rx="20" ry="14" transform="rotate(14 34 -22)" fill="${coat}"/>
      <ellipse cx="48" cy="-16" rx="9" ry="8" fill="#ffc4d2"/>
      ${curls}
      <circle cx="36" cy="-24" r="3.2" fill="#2b1a28"/><circle cx="37" cy="-25" r="1" fill="#fff"/>
      <circle cx="30" cy="-15" r="4" fill="#ff8fa8" opacity=".6"/>
      <path d="M43 -11 q4 3 8 0" fill="none" stroke="#2b1a28" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;
}

export function butterfly(x: number, y: number, wing: string, spot: string): string {
  const side = (flip: number) => `
    <g transform="scale(${flip} 1)">
      <ellipse cx="26" cy="-14" rx="25" ry="20" transform="rotate(-28 26 -14)" fill="${wing}"/>
      <ellipse cx="21" cy="18" rx="18" ry="15" transform="rotate(30 21 18)" fill="${wing}"/>
      <circle cx="29" cy="-15" r="9" fill="${spot}"/><circle cx="22" cy="18" r="6" fill="${spot}"/>
      <path d="M3 -28 Q8 -44 16 -44" fill="none" stroke="#4d2a1e" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  return `
    <g transform="translate(${x} ${y})">
      ${side(1)}${side(-1)}
      <rect x="-6" y="-16" width="12" height="48" rx="6" fill="#4d2a1e"/>
      <circle cy="-20" r="11" fill="#4d2a1e"/>
      <circle cx="-4" cy="-21" r="2" fill="#fff"/><circle cx="4" cy="-21" r="2" fill="#fff"/>
      <path d="M-4 -16 q4 4 8 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;
}

export function bunny(x: number, y: number, fur: string, bow: string): string {
  return `
    <g transform="translate(${x} ${y})">
      <ellipse cx="-13" cy="-40" rx="8" ry="20" transform="rotate(-8 -13 -40)" fill="${fur}"/>
      <ellipse cx="13" cy="-40" rx="8" ry="20" transform="rotate(8 13 -40)" fill="${fur}"/>
      <ellipse cx="-13" cy="-38" rx="4" ry="13" transform="rotate(-8 -13 -38)" fill="#ffc4d2"/>
      <ellipse cx="13" cy="-38" rx="4" ry="13" transform="rotate(8 13 -38)" fill="#ffc4d2"/>
      <ellipse cy="30" rx="26" ry="24" fill="${fur}"/><ellipse cy="34" rx="15" ry="16" fill="#fff" opacity=".7"/>
      <ellipse cx="-16" cy="52" rx="12" ry="7" fill="${fur}"/><ellipse cx="16" cy="52" rx="12" ry="7" fill="${fur}"/>
      <circle cy="-8" r="25" fill="${fur}"/>
      <circle cx="-9" cy="-11" r="3.4" fill="#2b1a28"/><circle cx="9" cy="-11" r="3.4" fill="#2b1a28"/>
      <circle cx="-15" cy="-2" r="4" fill="#ff8fa8" opacity=".6"/><circle cx="15" cy="-2" r="4" fill="#ff8fa8" opacity=".6"/>
      <path d="M-3 -4 h6 l-3 4 z" fill="#ff8fa8"/><path d="M-5 3 q5 5 10 0" fill="none" stroke="#2b1a28" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 16 L-15 9 V24 Z M0 16 L15 9 V24 Z" fill="${bow}"/><circle cy="16" r="4" fill="${bow}"/>
    </g>`;
}

export function thumbsUp(): string {
  return `
    <svg viewBox="-70 -70 140 140" aria-hidden="true">
      <circle r="66" fill="${GLOW}"/><circle r="56" fill="#fff8ec"/>
      <g stroke="#8f2a5d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-12 -2 C-4 -12 2 -22 2 -36 C2 -46 18 -46 19 -32 C20 -22 16 -12 14 -6 H32 C44 -6 44 8 35 9 C43 12 41 23 33 23 C39 27 35 36 28 35 C31 41 26 44 20 44 H4 C-4 44 -8 40 -12 38 Z" fill="#ffc98f"/>
        <rect x="-36" y="-6" width="24" height="48" rx="6" fill="#c2477f"/>
        <path d="M22 9 H35 M22 23 H33 M20 35 H28" fill="none"/>
      </g>
    </svg>`;
}
