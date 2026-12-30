import { bunny, butterfly, fairy, unicorn } from "../../core/art";

export interface Customer {
  name: string;
  /** Drawn around (0, 0), about 120 units square. */
  drawing: string;
}

export const CUSTOMERS: readonly Customer[] = [
  { name: "Biscuit the bunny", drawing: bunny(0, 0, "#e8d3bd", "#4fa8d8") },
  { name: "Sparkle the unicorn", drawing: unicorn(0, 4, "#ffffff", "#8a5cd0", "#ff8fa8") },
  { name: "Poppy the fairy", drawing: fairy(0, 0, "#d43a5e") },
  { name: "Flutter the butterfly", drawing: butterfly(0, 6, "#ff9d4d", "#fff3f6") },
  { name: "Smudge the bunny", drawing: bunny(0, 0, "#8d96a6", "#ffd36b") },
  { name: "Cloud the unicorn", drawing: unicorn(0, 4, "#d6ecff", "#4fc3f7", "#ffd36b") },
  { name: "Fern the fairy", drawing: fairy(0, 0, "#2f7d5b") },
  { name: "Berry the butterfly", drawing: butterfly(0, 6, "#8a5cd0", "#ffc4d2") },
];
