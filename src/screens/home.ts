import type { App } from "../app";
import { castleScene } from "./castle-scene";
import { princess } from "./princess";

/** The castle: greets the player and lists every game. */
export function showHome(app: App): void {
  const { save } = app.store;
  if (!save) return app.setup();
  const reminder = app.store.backupDue(new Date());

  app.root.innerHTML = `
    <section class="screen home">
      ${castleScene({ flowers: false })}
      <header>
        <button class="portrait" type="button" aria-label="Change my princess">${princess(save.player.look)}</button>
        <h1></h1>
        <button class="quiet-button" type="button" data-go="grown-ups">
          Grown-ups${reminder ? `<span class="reminder">Time to save a file</span>` : ""}
        </button>
      </header>
      <p class="message" role="status"></p>
      <nav class="games" aria-label="Games">
        ${app.games
          .map(
            (game, i) => `
          <button class="game-card" type="button" data-game="${i}">
            ${game.icon}
            <span class="game-title">${game.title}</span>
            ${game.comingSoon ? `<span class="tag">Coming soon</span>` : ""}
          </button>`,
          )
          .join("")}
      </nav>
    </section>`;

  // Names come from people and files, so they are only ever added as text.
  app.root.querySelector("h1")!.textContent = `Hello, ${save.player.nickname}!`;
  app.root.querySelector(".portrait")!.addEventListener("click", () => app.setup());
  app.root.querySelector("[data-go=grown-ups]")!.addEventListener("click", () => app.grownUps());
  for (const card of app.root.querySelectorAll<HTMLElement>(".game-card")) {
    const game = app.games[Number(card.dataset.game)]!;
    card.addEventListener("click", () => {
      if (game.comingSoon) {
        app.root.querySelector(".message")!.textContent = `${game.title} is still sleeping. Come back soon!`;
      } else {
        app.play(game);
      }
    });
  }
}
