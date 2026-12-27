import { castleScene } from "./castle-scene";

export function showTitle(root: HTMLElement): void {
  root.innerHTML = `
    <section class="title-screen">
      ${castleScene()}
      <h1>Sparkle Academy</h1>
      <div class="title-actions">
        <p class="message" role="status"></p>
        <button class="big-button" type="button">Play</button>
      </div>
    </section>`;

  // Session 3 replaces this with the home screen that lists the games.
  root.querySelector("button")?.addEventListener("click", () => {
    const message = root.querySelector(".message");
    if (message) message.textContent = "The garden is still sleeping. Come back soon!";
  });
}
