import type { App } from "../app";
import { LOOKS, type Look, cleanNickname } from "../core/save";
import { castleScene } from "./castle-scene";
import { princess, princessName } from "./princess";

const NAMES = ["Rose", "Luna", "Fern", "Sunny", "Pearl"];

/** Choosing a princess and a name, the first time or to change them later. */
export function showSetup(app: App): void {
  const player = app.store.save?.player;
  app.root.innerHTML = `
    <section class="screen">
      ${castleScene({ flowers: false })}
      <form class="panel setup">
        <h1>Choose your princess</h1>
        <div class="looks" role="radiogroup" aria-label="Princess">
          ${LOOKS.map(
            (look) => `
            <label class="look">
              <input type="radio" name="look" value="${look}" aria-label="${princessName(look)}"/>
              ${princess(look)}
            </label>`,
          ).join("")}
        </div>
        <h2><label for="nickname">Pick a name, or type one</label></h2>
        <div class="names">
          ${NAMES.map((name) => `<button class="chip" type="button" data-name="${name}">${name}</button>`).join("")}
          <input id="nickname" maxlength="12" autocomplete="off" spellcheck="false"/>
        </div>
        <div class="row">
          <button class="quiet-button" type="button" data-go="back">${player ? "Back" : "I have a save file"}</button>
          <button class="big-button" type="submit">Let’s go!</button>
        </div>
      </form>
    </section>`;

  const form = app.root.querySelector("form")!;
  const nickname = form.querySelector<HTMLInputElement>("#nickname")!;
  nickname.value = player?.nickname ?? "";
  form.querySelector<HTMLInputElement>(`input[value="${player?.look ?? LOOKS[0]}"]`)!.checked = true;

  const markName = () => {
    for (const chip of form.querySelectorAll<HTMLElement>(".chip")) {
      chip.setAttribute("aria-pressed", String(chip.dataset.name === nickname.value));
    }
  };
  markName();
  nickname.addEventListener("input", markName);
  form.addEventListener("click", (event) => {
    const name = (event.target as HTMLElement).closest<HTMLElement>(".chip")?.dataset.name;
    if (!name) return;
    nickname.value = name;
    markName();
  });
  form.querySelector("[data-go=back]")!.addEventListener("click", () => (player ? app.home() : app.grownUps()));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    app.store.setPlayer({
      nickname: cleanNickname(nickname.value),
      look: new FormData(form).get("look") as Look,
    });
    app.home();
  });
}
