import { flower } from "../../core/art";
import { type Fact, skipCount } from "../../core/maths/facts";

const CELL = 62;
/** A small gap after the fifth flower makes long rows easier to count. */
const GAP_AFTER_FIVE = 22;
const LABEL = 120;

export interface Spot {
  row: number;
  column: number;
}

export interface PlotOptions {
  /** Which rows are planted, counting from 0. The rest are empty soil. */
  planted: ReadonlySet<number>;
  /** A special flower that shows once its row is planted. */
  golden?: Spot | null;
  colour: string;
  /** Running totals beside the rows: none, all but the last, or every one. */
  totals: "none" | "all-but-last" | "all";
}

/** Rows of flowers in soil, one bed per row, so each row reads as a group. */
export function plot(fact: Fact, { planted, golden, colour, totals }: PlotOptions): string {
  const { rows, columns } = fact;
  const bed = columns * CELL + (columns > 5 ? GAP_AFTER_FIVE : 0) + 20;
  // Small plots keep some space around them instead of growing huge.
  const width = Math.max(720, bed + LABEL * 2);
  const height = Math.max(250, rows * (CELL + 6));
  const left = (width - bed) / 2;
  const top = (height - rows * (CELL + 6)) / 2;
  const counts = skipCount(fact);

  const beds = Array.from({ length: rows }, (_, row) => {
    const y = top + row * (CELL + 6);
    const spots = Array.from({ length: columns }, (_, column) => {
      const x = left + 10 + (column + 0.5) * CELL + (column >= 5 ? GAP_AFTER_FIVE : 0);
      const isGolden = golden?.row === row && golden.column === column;
      return planted.has(row)
        ? `<g class="planted${isGolden ? " golden" : ""}">${isGolden ? goldenFlower(x, y + 24) : flower(x, y + 24, colour)}</g>`
        : `<ellipse cx="${x}" cy="${y + 34}" rx="15" ry="8" fill="#5b3420"/>`;
    }).join("");
    const last = row === rows - 1;
    const total = totals === "none" ? "" : last && totals === "all-but-last" ? "?" : String(counts[row]);
    return `
      <g class="bed${planted.has(row) ? "" : " empty"}" data-row="${row}">
        <rect x="${left}" y="${y}" width="${bed}" height="${CELL}" rx="18" fill="#8a5a3a"/>
        ${spots}
        ${total && `<text x="${left + bed + 22}" y="${y + 47}" font-size="46" fill="#fff8ec">${total}</text>`}
      </g>`;
  }).join("");

  return `<svg class="plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${planted.size} of ${rows} rows planted, ${columns} in each row">${beds}</svg>`;
}

function goldenFlower(x: number, y: number): string {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4;
    const at = (r: number) => `${(x + Math.cos(angle) * r).toFixed(1)} ${(y + Math.sin(angle) * r).toFixed(1)}`;
    return `M${at(24)} L${at(30)}`;
  }).join(" ");
  return `<circle cx="${x}" cy="${y}" r="25" fill="#fff6c9"/><path d="${rays}" stroke="#fff6c9" stroke-width="4" stroke-linecap="round"/>${flower(x, y, "#ffc21a")}`;
}
