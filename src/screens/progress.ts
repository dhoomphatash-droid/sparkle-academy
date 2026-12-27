import type { App } from "../app";
import { isPlayable } from "../core/game";
import { castleScene } from "./castle-scene";

/** The parents' page: a report from every game that has one. */
export function showProgress(app: App): void {
  app.root.innerHTML = `
    <section class="screen">
      ${castleScene({ flowers: false })}
      <div class="panel progress">
        <header>
          <h1></h1>
          <button class="quiet-button" type="button">Back</button>
        </header>
      </div>
    </section>`;
  const panel = app.root.querySelector(".panel")!;
  panel.querySelector("h1")!.textContent = `${app.store.save?.player.nickname ?? "Princess"}’s progress`;
  panel.querySelector("button")!.addEventListener("click", () => app.grownUps());
  for (const game of app.games) {
    if (!isPlayable(game) || !game.report) continue;
    const section = document.createElement("section");
    section.setAttribute("aria-label", game.title);
    section.innerHTML = `<h2>${game.title}</h2><div></div>`;
    panel.append(section);
    game.report(section.querySelector("div")!, app.store.progressFor(game));
  }
}
