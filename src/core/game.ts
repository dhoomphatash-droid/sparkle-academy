/** What a running game receives from the app. */
export interface GameContext<Progress> {
  /** This player's progress in this game only. */
  progress: Progress;
  /** Call after every step worth keeping. Saves straight away. */
  save(progress: Progress): void;
}

interface GameCard {
  /** Permanent: it names this game's progress in save files. Lowercase letters, digits and dashes. */
  id: string;
  title: string;
  /** SVG markup for the picture on the home screen. */
  icon: string;
}

export interface ComingSoonGame extends GameCard {
  comingSoon: true;
}

export interface PlayableGame<Progress = unknown> extends GameCard {
  comingSoon?: false;
  newProgress(): Progress;
  /**
   * Checks progress read from storage or a save file, which may be damaged,
   * edited or from an older version. Returns undefined if it cannot be used.
   */
  readProgress(raw: unknown): Progress | undefined;
  /**
   * Draws the game into `host` and returns a function that stops it (timers,
   * sounds, listeners). The app draws the button back to the castle.
   */
  start(host: HTMLElement, context: GameContext<Progress>): () => void;
  /** Draws how the player is doing, for the parents' page. */
  report?(host: HTMLElement, progress: Progress): void;
}

export type Game = ComingSoonGame | PlayableGame;

export function isPlayable(game: Game): game is PlayableGame {
  return !game.comingSoon;
}
