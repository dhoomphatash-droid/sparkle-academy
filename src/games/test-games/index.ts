import type { Game, PlayableGame } from "../../core/game";
import { exampleGame } from "./example";

interface StarProgress {
  stars: number;
}

/** A tiny game that proves the menu, switching and saving. Never published. */
function starCounter(id: string, title: string, colour: string): PlayableGame<StarProgress> {
  return {
    id,
    title,
    icon: `<svg viewBox="0 0 240 180" aria-hidden="true"><rect width="240" height="180" fill="${colour}"/></svg>`,
    newProgress: () => ({ stars: 0 }),
    readProgress(raw) {
      const stars = (raw as Partial<StarProgress> | null)?.stars;
      return typeof stars === "number" && Number.isInteger(stars) && stars >= 0 ? { stars } : undefined;
    },
    start(host, { progress, save }) {
      host.innerHTML = `<p data-testid="stars"></p><button class="big-button" type="button">Add a star</button>`;
      const label = host.querySelector("p")!;
      const show = () => (label.textContent = `Stars: ${progress.stars}`);
      host.querySelector("button")!.addEventListener("click", () => {
        progress.stars += 1;
        save(progress);
        show();
      });
      show();
      return () => host.replaceChildren();
    },
  };
}

// Marked pure so the published build can drop this file entirely.
export const testGames: PlayableGame[] = [
  /* @__PURE__ */ starCounter("test-one", "Test Game One", "#a77be0"),
  /* @__PURE__ */ starCounter("test-two", "Test Game Two", "#ffd36b"),
  /* @__PURE__ */ exampleGame(),
];

export const sleepingTestGame: Game = {
  id: "test-sleeping",
  title: "Sleeping Test Game",
  comingSoon: true,
  icon: `<svg viewBox="0 0 240 180" aria-hidden="true"><rect width="240" height="180" fill="#5fb585"/></svg>`,
};
