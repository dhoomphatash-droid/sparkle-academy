import type { Game, PlayableGame } from "./game";
import { type Player, type Save, readSave, writeSave } from "./save";

export const SAVE_KEY = "sparkle-academy-save";
/** A stored save that could not be fully read is copied here before anything overwrites it. */
export const RESCUE_KEY = "sparkle-academy-rescued-save";
/** When the player last saved a file, or first played. */
export const BACKUP_KEY = "sparkle-academy-last-backup";

const REMIND_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/** Keeps the current save in memory and in the browser's storage. */
export class Store {
  #save: Save | null = null;
  #working = true;
  /** What this tab last read from storage, or put there. */
  #known: string | null = null;

  constructor(
    private readonly storage: Storage | null,
    private readonly games: readonly Game[],
    /** Called instead of saving when another tab has saved since. */
    private readonly onOutdated: () => void = () => {},
  ) {
    this.refresh();
  }

  /** Reads the newest progress from storage. */
  refresh(): void {
    const text = this.#read(SAVE_KEY);
    if (text === this.#known) return;
    this.#known = text;
    if (text === null) return;
    const result = readSave(text, this.games);
    if (!result.ok || result.damagedGames.length > 0) this.#write(RESCUE_KEY, text);
    if (result.ok) this.#save = result.save;
  }

  get save(): Readonly<Save> | null {
    return this.#save;
  }

  /** False when the browser is not keeping progress, such as when storage is blocked or full. */
  get working(): boolean {
    return this.#working;
  }

  /** True when another tab has saved something this one hasn't seen. */
  get outdated(): boolean {
    const text = this.#read(SAVE_KEY);
    return text !== null && text !== this.#known;
  }

  setPlayer(player: Player): void {
    this.#update({ ...(this.#save ?? { currentGame: null, games: {} }), player });
  }

  setCurrentGame(id: string | null): void {
    if (this.#save && this.#save.currentGame !== id) this.#update({ ...this.#save, currentGame: id });
  }

  progressFor(game: PlayableGame): unknown {
    const games = this.#save?.games ?? {};
    // A copy, so a game can only change saved progress by saving it.
    return Object.hasOwn(games, game.id) ? structuredClone(games[game.id]) : game.newProgress();
  }

  setProgress(game: PlayableGame, progress: unknown): void {
    if (!this.#save) return;
    this.#update({ ...this.#save, games: { ...this.#save.games, [game.id]: structuredClone(progress) } });
  }

  /** Loading a file is a clear choice, so it wins over anything stored. */
  replace(save: Save): void {
    this.#store(save);
  }

  toFile(now: Date): string {
    if (!this.#save) throw new Error("Nothing to save yet");
    return writeSave(this.#save, now);
  }

  read(text: string) {
    return readSave(text, this.games);
  }

  markBackedUp(now: Date): void {
    this.#write(BACKUP_KEY, now.toISOString());
  }

  backupDue(now: Date): boolean {
    if (!this.#save) return false;
    if (!this.#working) return true;
    const last = Date.parse(this.#read(BACKUP_KEY) ?? "");
    return Number.isNaN(last) || now.getTime() - last >= REMIND_AFTER_MS;
  }

  #update(save: Save): void {
    if (this.outdated) return this.onOutdated();
    this.#store(save);
  }

  #store(save: Save): void {
    this.#save = save;
    const now = new Date();
    this.#working = this.#write(SAVE_KEY, writeSave(save, now));
    this.#known = this.#read(SAVE_KEY);
    if (this.#read(BACKUP_KEY) === null) this.markBackedUp(now);
  }

  #read(key: string): string | null {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  #write(key: string, value: string): boolean {
    try {
      if (!this.storage) return false;
      this.storage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

/** Some browsers throw on merely touching localStorage when it is blocked. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
