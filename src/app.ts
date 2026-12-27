import { type Game, isPlayable } from "./core/game";
import { Store, browserStorage, SAVE_KEY } from "./core/store";
import { showGame } from "./screens/game-frame";
import { showGrownUps } from "./screens/grown-ups";
import { showHome } from "./screens/home";
import { showProgress } from "./screens/progress";
import { showSetup } from "./screens/setup";
import { showTitle } from "./screens/title";

/** Moves between screens. Screens never call each other directly. */
export class App {
  readonly store: Store;
  #leave: () => void = () => {};

  constructor(
    readonly root: HTMLElement,
    readonly games: readonly Game[],
  ) {
    this.store = new Store(browserStorage(), games);
    // Another tab saved. Start this one again, so it cannot overwrite newer progress.
    window.addEventListener("storage", (event) => {
      if (event.key === SAVE_KEY || event.key === null) location.reload();
    });
  }

  title(): void {
    this.#show(() => showTitle(this));
  }

  /** Returns the player to where they left off: their game, the castle, or choosing a princess. */
  resume(): void {
    const { save } = this.store;
    if (!save) return this.setup();
    const game = this.games.find((g) => g.id === save.currentGame);
    if (game) this.play(game);
    else this.home();
  }

  setup(): void {
    this.#show(() => showSetup(this));
  }

  home(): void {
    this.store.setCurrentGame(null);
    this.#show(() => showHome(this));
  }

  play(game: Game): void {
    if (!isPlayable(game)) return this.home();
    this.store.setCurrentGame(game.id);
    this.#show(() => showGame(this, game));
  }

  grownUps(): void {
    this.#show(() => showGrownUps(this));
  }

  progress(): void {
    this.#show(() => showProgress(this));
  }

  #show(screen: () => void | (() => void)): void {
    this.#leave();
    this.#leave = () => {};
    this.#leave = screen() ?? (() => {});
  }
}
