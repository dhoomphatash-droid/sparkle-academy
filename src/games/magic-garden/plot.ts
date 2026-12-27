import { flower } from "../../core/art";
import { type Fact, skipCount } from "../../core/maths/facts";

const CELL = 62;
/** A small gap after the fifth flower makes long rows easier to count. */
const GAP_AFTER_FIVE = 22;
const LABEL = 120;

export interface PlotOptions {
  /** Rows planted so far. The rest are empty soil. */
  planted: number;
  colour: string;
  /** Running totals beside the rows: none, all but the last, or every one. */
  totals: "none" | "all-but-last" | "all";
}

/** Rows of flowers in soil, one bed per row, so each row reads as a group. */
export function plot(fact: Fact, { planted, colour, totals }: PlotOptions): string {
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
      return row < planted
        ? flower(x, y + 24, colour)
        : `<ellipse cx="${x}" cy="${y + 34}" rx="15" ry="8" fill="#5b3420"/>`;
    }).join("");
    const last = row === rows - 1;
    const total = totals === "none" ? "" : last && totals === "all-but-last" ? "?" : String(counts[row]);
    return `
      <g class="${row === planted - 1 ? "new-row" : ""}">
        <rect x="${left}" y="${y}" width="${bed}" height="${CELL}" rx="18" fill="#8a5a3a"/>
        ${spots}
        ${total && `<text x="${left + bed + 22}" y="${y + 47}" font-size="46" fill="#fff8ec">${total}</text>`}
      </g>`;
  }).join("");

  return `<svg class="plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${planted} of ${rows} rows planted, ${columns} in each row">${beds}</svg>`;
}
