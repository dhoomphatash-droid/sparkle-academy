import type { App } from "../app";
import { MAX_SAVE_BYTES, type Save } from "../core/save";
import { castleScene } from "./castle-scene";

/** Saving progress to a file and loading it again. */
export function showGrownUps(app: App): void {
  const { save, working } = app.store;
  app.root.innerHTML = `
    <section class="screen">
      ${castleScene({ flowers: false })}
      <div class="panel grown-ups">
        <h1>For grown-ups</h1>
        <p>${
          working
            ? "Progress saves by itself in this browser. Save a file now and then as a backup, or to move to another computer."
            : "This browser is not keeping progress. Save a file before you close the game."
        }</p>
        <div class="row">
          ${save ? `<button class="big-button" type="button" data-go="save">Save to a file</button>` : ""}
          <button class="big-button" type="button" data-go="load">Load a file</button>
          <input type="file" accept=".json,application/json" aria-label="Save file" hidden/>
        </div>
        <p class="message" role="status"></p>
        <p class="small">The file holds the princess’s name, her look and progress in each game, so choose a nickname, not a real name. Nothing is sent over the internet. Safari can clear progress after about a week without a visit, so keep a file too.</p>
        <button class="quiet-button" type="button" data-go="back">Back</button>
      </div>
      <dialog aria-labelledby="replace-title">
        <h2 id="replace-title">Replace this progress?</h2>
        <p></p>
        <div class="row">
          <button class="quiet-button" type="button" data-answer="no">Keep what’s here</button>
          <button class="big-button" type="button" data-answer="yes">Load the file</button>
        </div>
      </dialog>
    </section>`;

  // Asks the browser not to clear progress. Done here because Firefox shows a question a child couldn't answer.
  if (save) void navigator.storage?.persist?.().catch(() => false);

  const find = <T extends HTMLElement>(selector: string) => app.root.querySelector<T>(selector)!;
  const say = (text: string) => (find(".message").textContent = text);
  const picker = find<HTMLInputElement>("input[type=file]");
  const dialog = find<HTMLDialogElement>("dialog");
  let waiting: Save | null = null;

  const load = (loaded: Save) => {
    app.store.replace(loaded);
    app.resume();
  };

  app.root.querySelector("[data-go=save]")?.addEventListener("click", () => {
    const now = new Date();
    download(`sparkle-academy-${localDate(now)}.json`, app.store.toFile(now));
    app.store.markBackedUp(now);
    say("Your file is on its way to your downloads.");
  });

  find("[data-go=back]").addEventListener("click", () => (save ? app.home() : app.setup()));
  find("[data-go=load]").addEventListener("click", () => picker.click());
  picker.addEventListener("change", async () => {
    const file = picker.files?.[0];
    if (!file) return;
    const text = file.size <= MAX_SAVE_BYTES ? await file.text().catch(() => "") : "";
    picker.value = ""; // So choosing the same file again still counts as a change.
    if (!picker.isConnected) return;

    const result = app.store.read(text);
    if (!result.ok && result.reason === "newer") {
      return say("This file is from a newer version of the game. Close the game, open it again, then try once more.");
    }
    if (!result.ok || result.damagedGames.length > 0) {
      return say("That file doesn’t look right, so nothing was changed. Please try another one.");
    }
    if (!save) return load(result.save);

    waiting = result.save;
    const when = result.savedAt ? `, saved on ${result.savedAt.toLocaleDateString()}` : "";
    find("dialog p").textContent =
      `${save.player.nickname}’s progress here will be replaced by ${result.save.player.nickname}’s from the file${when}.`;
    dialog.showModal();
  });
  find("[data-answer=no]").addEventListener("click", () => dialog.close());
  find("[data-answer=yes]").addEventListener("click", () => {
    if (waiting) load(waiting);
  });
}

function localDate(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari needs the address to outlive the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
