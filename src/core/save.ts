import { type Game, isPlayable } from "./game";

/**
 * The save format. When it changes, raise SAVE_VERSION, convert older versions
 * in readSave, and keep every fixture in tests/fixtures loading.
 */
export const SAVE_VERSION = 1;
export const MAX_SAVE_BYTES = 1_000_000;
const FORMAT = "sparkle-academy-save";
/** Real progress is about 5 levels deep. Extreme nesting would crash saving. */
const MAX_DEPTH = 50;
const MAX_NICKNAME = 12;
const GAME_ID = /^[a-z0-9-]{1,40}$/;

export const LOOKS = ["rose", "luna", "fern", "sunny"] as const;
export type Look = (typeof LOOKS)[number];

export interface Player {
  nickname: string;
  look: Look;
}

export interface Save {
  player: Player;
  /** The game being played, so reopening returns to it. Null means the castle. */
  currentGame: string | null;
  /** Progress by game id. Progress for games this version lacks is kept untouched. */
  games: Record<string, unknown>;
}

export type ReadResult =
  | { ok: true; save: Save; savedAt: Date | null; damagedGames: string[] }
  | { ok: false; reason: "unreadable" | "newer" };

export function cleanNickname(raw: string): string {
  const visible = raw.replace(/[\p{C}\s]+/gu, " ").trim();
  return Array.from(visible).slice(0, MAX_NICKNAME).join("").trim() || "Princess";
}

export function writeSave(save: Save, now: Date): string {
  return JSON.stringify(
    { format: FORMAT, version: SAVE_VERSION, savedAt: now.toISOString(), ...save },
    null,
    2,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Goes one level at a time rather than calling itself, so it can't be overwhelmed by the very thing it checks. */
function tooDeep(value: unknown): boolean {
  let level: unknown[] = [value];
  for (let depth = 0; level.length > 0; depth++) {
    if (depth > MAX_DEPTH) return true;
    level = level.flatMap((item) => (typeof item === "object" && item !== null ? Object.values(item) : []));
  }
  return false;
}

/** Reads a save without trusting any of it. Unknown fields are ignored. */
export function readSave(text: string, games: readonly Game[]): ReadResult {
  const unreadable = { ok: false, reason: "unreadable" } as const;
  if (text.length > MAX_SAVE_BYTES) return unreadable;

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return unreadable;
  }
  if (!isRecord(raw) || raw.format !== FORMAT || tooDeep(raw)) return unreadable;
  if (!Number.isInteger(raw.version) || (raw.version as number) < 1) return unreadable;
  if ((raw.version as number) > SAVE_VERSION) return { ok: false, reason: "newer" };

  const { player, currentGame, games: progress } = raw;
  if (!isRecord(player) || typeof player.nickname !== "string" || !isRecord(progress)) return unreadable;

  const kept: Record<string, unknown> = {};
  const damagedGames: string[] = [];
  for (const [id, value] of Object.entries(progress)) {
    if (!GAME_ID.test(id)) continue;
    const game = games.find((g) => g.id === id);
    const usable = game && isPlayable(game) ? game.readProgress(value) : value;
    if (usable === undefined) damagedGames.push(id);
    else kept[id] = usable;
  }

  const savedAt = new Date(typeof raw.savedAt === "string" ? raw.savedAt : NaN);
  return {
    ok: true,
    savedAt: Number.isNaN(savedAt.getTime()) ? null : savedAt,
    damagedGames,
    save: {
      player: {
        nickname: cleanNickname(player.nickname),
        look: LOOKS.find((look) => look === player.look) ?? LOOKS[0],
      },
      currentGame: games.some((g) => g.id === currentGame && isPlayable(g)) ? (currentGame as string) : null,
      games: kept,
    },
  };
}
