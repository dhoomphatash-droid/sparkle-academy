/** Counts seconds, but only while the page is in view. */
export class Stopwatch {
  #counted = 0;
  #since: number | null = null;
  readonly #onChange = () => (document.hidden ? this.#pause() : this.#resume());

  constructor() {
    document.addEventListener("visibilitychange", this.#onChange);
  }

  restart(): void {
    this.#counted = 0;
    this.#since = document.hidden ? null : performance.now();
  }

  seconds(): number {
    return (this.#counted + (this.#since === null ? 0 : performance.now() - this.#since)) / 1000;
  }

  /** Call when finished with it. */
  stop(): void {
    this.#pause();
    document.removeEventListener("visibilitychange", this.#onChange);
  }

  #pause(): void {
    if (this.#since !== null) this.#counted += performance.now() - this.#since;
    this.#since = null;
  }

  #resume(): void {
    this.#since ??= performance.now();
  }
}
