import { butterfly, thumbsUp, unicorn } from "./art";

export const CELEBRATIONS = ["fireworks", "petals", "thumbs-up", "unicorn", "butterflies"] as const;
export type Celebration = (typeof CELEBRATIONS)[number];

const BRIGHT = ["#ff5c8a", "#ffd36b", "#8a5cd0", "#4fc3f7", "#ffffff", "#ff9d4d"];
const between = (low: number, high: number) => low + Math.random() * (high - low);
const oneOf = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;

/**
 * Plays a celebration over `stage`, which must be a positioned element.
 * It never blocks clicks, and tidies itself away. With reduced motion turned
 * on, every celebration becomes a still thumbs-up.
 */
export function celebrate(stage: HTMLElement, kind: Celebration, size: "small" | "big" = "small"): void {
  const layer = document.createElement("div");
  layer.className = "party";
  layer.dataset.kind = kind;
  layer.setAttribute("aria-hidden", "true");
  stage.append(layer);

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    layer.innerHTML = `<div class="thumb still">${thumbsUp()}</div>`;
    setTimeout(() => layer.remove(), 1500);
    return;
  }
  const { clientWidth: width, clientHeight: height } = layer;
  const big = size === "big";
  const length = SHOWS[kind](layer, width, height, big);
  setTimeout(() => layer.remove(), length);
}

/** Adds one moving piece. It is only visible while it moves. */
function piece(
  layer: HTMLElement,
  look: { x: number; y: number; width: number; html?: string; colour?: string; round?: string },
  frames: Keyframe[],
  timing: KeyframeAnimationOptions,
): void {
  const element = document.createElement("div");
  element.className = "piece";
  element.style.left = `${look.x}px`;
  element.style.top = `${look.y}px`;
  element.style.width = `${look.width}px`;
  if (look.html) element.innerHTML = look.html;
  else {
    element.style.height = `${look.width}px`;
    element.style.background = look.colour ?? "#fff";
    element.style.borderRadius = look.round ?? "50%";
  }
  layer.append(element);
  element.animate(frames, timing);
}

/** Each show returns how long it lasts, in milliseconds. */
const SHOWS: Record<Celebration, (layer: HTMLElement, width: number, height: number, big: boolean) => number> = {
  fireworks(layer, width, height, big) {
    const bursts = big ? 9 : 4;
    const total = bursts * 330 + 1200;
    // Dusk falls gently, so the lights stand out. One slow fade: nothing flashes.
    const dusk = document.createElement("div");
    dusk.className = "dusk";
    layer.append(dusk);
    dusk.animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.15 }, { opacity: 0.6, offset: 0.75 }, { opacity: 0 }], {
      duration: total,
    });
    for (let b = 0; b < bursts; b++) {
      const x = between(0.12, 0.88) * width;
      const y = between(0.12, 0.55) * height;
      const colour = oneOf(BRIGHT);
      const reach = between(90, 170);
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const far = i % 2 ? reach : reach * 0.6;
        const dx = Math.cos(angle) * far;
        const dy = Math.sin(angle) * far;
        piece(
          layer,
          { x, y, width: i % 2 ? 17 : 12, colour: i % 2 ? colour : "#fff3c4" },
          [
            { transform: "translate(0, 0) scale(0.4)", opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.55 },
            { transform: `translate(${dx * 1.08}px, ${dy * 1.08 + 50}px) scale(0.3)`, opacity: 0 },
          ],
          { duration: 1200, delay: b * 330, easing: "cubic-bezier(.15,.7,.4,1)" },
        );
      }
    }
    return total;
  },

  petals(layer, width, height, big) {
    for (let i = 0; i < (big ? 90 : 45); i++) {
      const drift = between(-120, 120);
      const turn = between(180, 720);
      piece(
        layer,
        {
          x: between(0, 1) * width,
          y: -30,
          width: between(16, 30),
          colour: oneOf(["#ff8fa8", "#fff3f6", "#b48cf0", "#ffb35c", "#ff5c8a"]),
          round: "80% 10% 80% 10%",
        },
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${drift}px, ${height + 60}px) rotate(${turn}deg)`, opacity: 1 },
        ],
        { duration: between(1500, 2400), delay: between(0, 700), easing: "linear" },
      );
    }
    return 3200;
  },

  "thumbs-up"(layer, width, height) {
    const size = Math.min(240, height * 0.5);
    piece(
      layer,
      { x: (width - size) / 2, y: (height - size) / 2, width: size, html: thumbsUp() },
      [
        { transform: "scale(0) rotate(-40deg)", opacity: 1 },
        { transform: "scale(1.2) rotate(10deg)", opacity: 1, offset: 0.2 },
        { transform: "scale(1) rotate(0deg)", opacity: 1, offset: 0.32 },
        { transform: "scale(1.06) rotate(-4deg)", opacity: 1, offset: 0.55 },
        { transform: "scale(1) rotate(0deg)", opacity: 1, offset: 0.8 },
        { transform: "scale(0.6)", opacity: 0 },
      ],
      { duration: 1700 },
    );
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      piece(
        layer,
        { x: width / 2 - 8, y: height / 2 - 8, width: 16, colour: oneOf(BRIGHT) },
        [
          { transform: "translate(0, 0)", opacity: 1 },
          { transform: `translate(${Math.cos(angle) * size}px, ${Math.sin(angle) * size}px) scale(0.3)`, opacity: 0 },
        ],
        { duration: 900, delay: 250, easing: "ease-out" },
      );
    }
    return 1800;
  },

  unicorn(layer, width, height) {
    const size = Math.min(210, height * 0.42);
    const stripes = ["#ff5c8a", "#ff9d4d", "#ffd36b", "#5fd08a", "#4fc3f7", "#8a5cd0"]
      .map((colour, i) => `<rect y="${i * 8}" width="300" height="8" fill="${colour}"/>`)
      .join("");
    piece(
      layer,
      {
        x: 0,
        y: height * 0.36,
        width: size * 2.4,
        html: `<svg viewBox="0 0 300 125"><svg y="52" width="225" height="48">${stripes}</svg>${unicorn(237, 66, "#ffffff", "#ff8fa8", "#b48cf0")}</svg>`,
      },
      Array.from({ length: 9 }, (_, i) => ({
        transform: `translate(${-size * 2.4 + (i / 8) * (width + size * 2.4)}px, ${i % 2 ? -34 : 0}px) rotate(${i % 2 ? -4 : 3}deg)`,
        opacity: 1,
      })),
      { duration: 2300, easing: "linear" },
    );
    return 2400;
  },

  butterflies(layer, width, height, big) {
    for (let i = 0; i < (big ? 24 : 12); i++) {
      const sway = between(40, 110) * (i % 2 ? 1 : -1);
      const [wing, spot] = oneOf([["#ff8fa8", "#fff3f6"], ["#8a5cd0", "#ffd36b"], ["#4fc3f7", "#fff"], ["#ffb35c", "#c2477f"]] as const);
      piece(
        layer,
        {
          x: between(0.02, 0.92) * width,
          y: height,
          width: between(50, 90),
          html: `<svg viewBox="-55 -50 110 100">${butterfly(0, 0, wing, spot)}</svg>`,
        },
        [0, 1, 2, 3, 4].map((step) => ({
          transform: `translate(${step % 2 ? sway : 0}px, ${(-step / 4) * (height + 120)}px) rotate(${step % 2 ? 14 : -14}deg)`,
          opacity: 1,
        })),
        { duration: between(1900, 2700), delay: between(0, 500), easing: "ease-in-out" },
      );
    }
    return 3300;
  },
};
