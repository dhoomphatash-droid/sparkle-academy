import { getVolume, isMuted, playSound, setMuted, setVolume } from "../core/sound";

/** A speaker button that turns sound on and off, beside a volume slider. */
export function soundControls(host: HTMLElement): void {
  host.innerHTML = `
    <button class="quiet-button speaker" type="button" aria-label="Sound"></button>
    <input class="volume" type="range" min="0" max="100" step="5" aria-label="Volume"/>`;
  const speaker = host.querySelector("button")!;
  const slider = host.querySelector("input")!;

  const show = () => {
    const level = isMuted() ? 0 : getVolume();
    speaker.innerHTML = speakerPicture(level);
    speaker.setAttribute("aria-pressed", String(level > 0));
    slider.value = String(level);
  };
  show();

  speaker.addEventListener("click", () => {
    const on = isMuted() || getVolume() === 0;
    // Turning sound on must be heard, even if the slider was left at nothing.
    if (on && getVolume() === 0) setVolume(50);
    setMuted(!on);
    show();
    playSound("plant");
  });
  slider.addEventListener("input", () => {
    const value = Number(slider.value);
    setMuted(value === 0);
    // Keep the last real volume, for when the speaker is clicked again.
    if (value > 0) setVolume(value);
    show();
  });
  // Lets her hear the new volume once she lets go.
  slider.addEventListener("change", () => playSound("right"));
}

function speakerPicture(level: number): string {
  const wave = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M6 18 H14 L25 9 V39 L14 30 H6 Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    ${level === 0 ? wave("M33 18 L44 30 M44 18 L33 30") : wave("M32 18 Q37 24 32 30")}
    ${level > 50 ? wave("M38 12 Q47 24 38 36") : ""}
  </svg>`;
}
