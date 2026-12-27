import type { App } from "../app";
import type { PlayableGame } from "../core/game";

/** Runs a game under a bar with its name and the way back to the castle. */
export function showGame(app: App, game: PlayableGame): () => void {
  app.root.innerHTML = `
    <section class="screen game">
      <header>
        <button class="quiet-button" type="button">Back to the castle</button>
        <h1>${game.title}</h1>
      </header>
      <div class="game-host"></div>
    </section>`;
  app.root.querySelector("button")!.addEventListener("click", () => app.home());
  return game.start(app.root.querySelector<HTMLElement>(".game-host")!, {
    progress: app.store.progressFor(game),
    save: (progress) => app.store.setProgress(game, progress),
  });
}
