import { expect, test } from "vitest";
import { flowerGrid } from "../src/screens/flowers";

test("a grid holds rows x columns flowers", () => {
  expect(flowerGrid(3, 5, 0, 0, 10, 10)).toHaveLength(15);
});

test("a grid is centred and fills row by row", () => {
  expect(flowerGrid(2, 3, 100, 50, 10, 20)).toEqual([
    { x: 90, y: 50 },
    { x: 100, y: 50 },
    { x: 110, y: 50 },
    { x: 90, y: 70 },
    { x: 100, y: 70 },
    { x: 110, y: 70 },
  ]);
});
