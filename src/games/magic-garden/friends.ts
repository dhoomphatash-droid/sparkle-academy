import { bunny, butterfly, fairy, unicorn } from "../../core/art";

export interface Friend {
  /** Permanent: save files use it. */
  id: string;
  name: string;
  kind: string;
  drawing: string;
}

const friend = (id: string, name: string, kind: string, drawing: string): Friend => ({ id, name, kind, drawing });

/** Visitors to collect, in the order they appear. Add new ones at the end. */
export const FRIENDS: readonly Friend[] = [
  friend("starlight", "Starlight", "unicorn", unicorn(0, 4, "#ffffff", "#ff8fa8", "#b48cf0")),
  friend("clover", "Clover", "bunny", bunny(0, 0, "#e8d3bd", "#c2477f")),
  friend("ruby", "Ruby", "butterfly", butterfly(0, 6, "#ff5c8a", "#ffd36b")),
  friend("dewdrop", "Dewdrop", "fairy", fairy(0, 0, "#4fa8d8")),
  friend("moonbeam", "Moonbeam", "unicorn", unicorn(0, 4, "#d9ccff", "#8a5cd0", "#4fc3f7")),
  friend("snowdrop", "Snowdrop", "bunny", bunny(0, 0, "#ffffff", "#4fa8d8")),
  friend("skye", "Skye", "butterfly", butterfly(0, 6, "#4fc3f7", "#ffffff")),
  friend("marigold", "Marigold", "fairy", fairy(0, 0, "#ff9d4d")),
  friend("peaches", "Peaches", "unicorn", unicorn(0, 4, "#ffe0cc", "#ff9d4d", "#ff5c8a")),
  friend("cocoa", "Cocoa", "bunny", bunny(0, 0, "#a9745a", "#ffd36b")),
  friend("violet", "Violet", "butterfly", butterfly(0, 6, "#8a5cd0", "#ffc4d2")),
  friend("ivy", "Ivy", "fairy", fairy(0, 0, "#2f7d5b")),
  friend("rainbow", "Rainbow", "unicorn", unicorn(0, 4, "#fff6d6", "#4fc3f7", "#ff5c8a")),
  friend("misty", "Misty", "bunny", bunny(0, 0, "#b9c0cc", "#8a5cd0")),
  friend("sunbeam", "Sunbeam", "butterfly", butterfly(0, 6, "#ffd36b", "#ff5c8a")),
  friend("blossom", "Blossom", "fairy", fairy(0, 0, "#ff5c8a")),
];

export function portrait({ drawing }: Friend): string {
  return `<svg viewBox="-64 -64 128 128" aria-hidden="true">${drawing}</svg>`;
}
