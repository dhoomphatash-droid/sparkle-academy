/** A flower's position in the scene, in SVG units. */
export interface Spot {
  x: number;
  y: number;
}

/**
 * Lays out `rows` x `columns` flowers as an even grid centred on `centreX`.
 * Rows and columns stay countable, because that is the picture of
 * multiplication the whole app teaches.
 */
export function flowerGrid(
  rows: number,
  columns: number,
  centreX: number,
  top: number,
  gapX: number,
  gapY: number,
): Spot[] {
  const left = centreX - ((columns - 1) * gapX) / 2;
  return Array.from({ length: rows * columns }, (_, i) => ({
    x: left + (i % columns) * gapX,
    y: top + Math.floor(i / columns) * gapY,
  }));
}
