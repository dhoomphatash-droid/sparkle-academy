import type { App } from "../app";
import { castleScene } from "./castle-scene";

export function showTitle(app: App): void {
  app.root.innerHTML = `
    <section class="screen">
      ${castleScene()}
      <h1 class="logo">Sparkle Academy</h1>
      <div class="title-actions">
        <button class="big-button" type="button">Play</button>
      </div>
    </section>`;
  app.root.querySelector("button")!.addEventListener("click", () => app.resume());
}
