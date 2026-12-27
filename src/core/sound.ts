/** Small sounds made by the browser itself, so there are no audio files to load. */
export type Sound = "plant" | "row" | "golden" | "right" | "streak" | "wrong" | "visitor" | "finish" | "firework";

const MUTE_KEY = "sparkle-academy-sound";
let context: AudioContext | null = null;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "off";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "off" : "on");
  } catch {
    // The choice still holds until the page closes.
  }
}

/** Call from a click: browsers only allow sound after one. */
export function playSound(sound: Sound): void {
  if (muted) return;
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
    schedule(context, sound, context.currentTime);
  } catch {
    // A computer without sound must never stop the game.
  }
}

const C5 = 523;
const E5 = 659;
const G5 = 784;
const A5 = 880;
const C6 = 1047;
const E6 = 1319;

export function schedule(audio: BaseAudioContext, sound: Sound, at: number): void {
  const tune = (notes: number[], gap: number, length: number, volume = 0.16) =>
    notes.forEach((note, i) => tone(audio, note, at + i * gap, length, volume));
  switch (sound) {
    case "plant":
      return tune([C5, G5], 0.06, 0.14, 0.12);
    case "row":
      return tune([C5, 587, E5, G5, A5], 0.1, 0.16, 0.1);
    case "golden":
      return tune([G5, C6, E6, 1568], 0.09, 0.45, 0.12);
    case "right":
      return tune([C5, E5, G5], 0.09, 0.3);
    case "streak":
      return tune([C5, E5, G5, C6, E6], 0.08, 0.35);
    case "wrong":
      return tune([392, 330], 0.16, 0.28, 0.08);
    case "visitor":
      return tune([C5, 587, E5, G5, A5, C6, 1175, E6], 0.06, 0.4, 0.1);
    case "finish":
      return tune([C5, C5, C5, E5, G5, E5, G5, C6], 0.14, 0.4);
    case "firework":
      return [0.05, 0.4, 0.75].forEach((delay) => pop(audio, at + delay));
  }
}

function tone(audio: BaseAudioContext, pitch: number, start: number, length: number, volume: number): void {
  const note = audio.createOscillator();
  const level = audio.createGain();
  note.type = "triangle";
  note.frequency.value = pitch;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length);
  note.connect(level).connect(audio.destination);
  note.start(start);
  note.stop(start + length + 0.02);
}

/** A soft, distant firework: a short puff of filtered noise. */
function pop(audio: BaseAudioContext, start: number): void {
  const noise = audio.createBuffer(1, audio.sampleRate * 0.3, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const level = audio.createGain();
  source.buffer = noise;
  filter.type = "lowpass";
  filter.frequency.value = 900;
  level.gain.value = 0.18;
  source.connect(filter).connect(level).connect(audio.destination);
  source.start(start);
}
