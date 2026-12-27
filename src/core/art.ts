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
