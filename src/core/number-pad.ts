interface PadOptions {
  /** Called with what has been typed so far. */
  show(typed: string): void;
  /** Called with the finished answer. */
  done(answer: number): void;
}

const LONGEST = 3;

/** A number pad for the mouse. Number keys work too, for anyone who prefers them. */
export function numberPad(host: HTMLElement, { show, done }: PadOptions): void {
  let typed = "";
  host.innerHTML = `
    <button class="big-button rub" type="button" data-key="rub" aria-label="Rub out">⌫</button>
    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button class="big-button" type="button" data-key="${n}">${n}</button>`).join("")}
    <button class="big-button ok" type="button" data-key="ok">OK</button>`;

  const press = (key: string) => {
    // Buttons are switched off during a pause and after the right answer. Keys must be too.
    if (host.querySelector<HTMLButtonElement>(".ok:enabled") === null) return;
    if (key === "ok") {
      if (typed === "") return;
      const answer = Number(typed);
      typed = "";
      return done(answer);
    }
    if (key === "rub") typed = typed.slice(0, -1);
    // No answer starts with 0.
    else if (typed.length < LONGEST && !(typed === "" && key === "0")) typed += key;
    show(typed);
  };

  for (const button of host.querySelectorAll("button")) {
    button.addEventListener("click", () => press(button.dataset.key!));
  }
  const onKey = (event: KeyboardEvent) => {
    if (!host.isConnected || host.childElementCount === 0) return document.removeEventListener("keydown", onKey);
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = /^\d$/.test(event.key) ? event.key : { Enter: "ok", Backspace: "rub" }[event.key];
    if (!key) return;
    // Otherwise Enter would also press whichever pad button was clicked last.
    if (key === "ok" && !host.contains(document.activeElement) && document.activeElement instanceof HTMLButtonElement) return;
    event.preventDefault();
    if (!event.repeat) press(key);
  };
  document.addEventListener("keydown", onKey);
}
