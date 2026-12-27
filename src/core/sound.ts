/** Small sounds made by the browser itself, so there are no audio files to load. */
export type Sound = "plant" | "row" | "golden" | "right" | "streak" | "wrong" | "visitor" | "finish" | "firework";

const MUTE_KEY = "sparkle-academy-sound";
const VOLUME_KEY = "sparkle-academy-volume";
const USUAL_VOLUME = 50;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let muted = readMuted();
let volume = readVolume();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "off";
  } catch {
    return false;
  }
}

function readVolume(): number {
  try {
    const saved = localStorage.getItem(VOLUME_KEY);
    const value = Number(saved);
    return saved !== null && value >= 0 && value <= 100 ? value : USUAL_VOLUME;
  } catch {
    return USUAL_VOLUME;
  }
}

/** From 0 to 100. */
export function getVolume(): number {
  return volume;
}

/** Changes sounds already playing too. */
export function setVolume(value: number): void {
  volume = value;
  if (master) master.gain.value = loudness(volume);
  remember(VOLUME_KEY, String(value));
}

/** The usual volume leaves sounds as written, and full volume makes them three times stronger without distorting. */
export function loudness(value: number): number {
  return 3 * (value / 100) ** Math.log2(3);
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  if (master) master.gain.value = value ? 0 : loudness(volume);
  remember(MUTE_KEY, value ? "off" : "on");
}

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still holds until the page closes.
  }
}

/** Call from a click: browsers only allow sound after one. */
export function playSound(sound: Sound): void {
  if (muted) return;
  try {
    context ??= new AudioContext();
    if (!master) {
      master = context.createGain();
      master.connect(context.destination);
    }
    master.gain.value = loudness(volume);
    void context.resume().catch(() => {});
    schedule(context, sound, context.currentTime, master);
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

export function schedule(audio: BaseAudioContext, sound: Sound, at: number, out: AudioNode = audio.destination): void {
  const tune = (notes: number[], gap: number, length: number, volume = 0.16) =>
    notes.forEach((note, i) => tone(audio, out, note, at + i * gap, length, volume));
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
      return [0.05, 0.4, 0.75].forEach((delay) => pop(audio, out, at + delay));
  }
}

function tone(audio: BaseAudioContext, out: AudioNode, pitch: number, start: number, length: number, volume: number): void {
  const note = audio.createOscillator();
  const level = audio.createGain();
  note.type = "triangle";
  note.frequency.value = pitch;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length);
  note.connect(level).connect(out);
  note.start(start);
  note.stop(start + length + 0.02);
}

/** A soft, distant firework: a short puff of filtered noise. */
function pop(audio: BaseAudioContext, out: AudioNode, start: number): void {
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
  source.connect(filter).connect(level).connect(out);
  source.start(start);
}
