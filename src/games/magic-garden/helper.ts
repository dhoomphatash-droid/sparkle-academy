import { fairy } from "../../core/art";
import { FRIENDS, type Friend } from "./friends";

/** Helps until the first friend has been found. */
const FAIRY = { name: "fairy", drawing: fairy(0, 0, "#c2477f") };

/** Someone to plant the rows: one of the friends found so far. */
export function chooseHelper(friends: readonly string[]): Pick<Friend, "name" | "drawing"> {
  const found = FRIENDS.filter(({ id }) => friends.includes(id));
  return found[Math.floor(Math.random() * found.length)] ?? FAIRY;
}

/** The helper hops along a new row and each flower pops up behind. Drawing the plot again ends it early. */
export function hopAlong(plot: SVGSVGElement, row: number, drawing: string): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bed = plot.querySelector<SVGGElement>(`[data-row="${row}"]`)!;
  const flowers = [...bed.querySelectorAll<SVGGElement>(".planted")];
  const soil = bed.querySelector("rect")!.getBBox();
  const step = Math.min(160, 1100 / flowers.length);

  flowers.forEach((flower, i) =>
    flower.animate(
      [{ transform: "scale(0)" }, { transform: "scale(1.35)", offset: 0.6 }, { transform: "scale(1)" }],
      { duration: 380, delay: i * step + 80, easing: "ease-out", fill: "backwards" },
    ),
  );

  const helper = document.createElementNS("http://www.w3.org/2000/svg", "g");
  helper.setAttribute("class", "helper");
  helper.innerHTML = drawing;
  plot.append(helper);
  const y = soil.y + soil.height / 2 - 8;
  const hops = flowers.length + 1;
  const place = (x: number, lift: number) => ({ transform: `translate(${x}px, ${y - lift}px) scale(0.62)` });
  const from = soil.x - 30;
  const reach = soil.width + 60;
  const frames = Array.from({ length: hops * 2 + 1 }, (_, i) => place(from + (reach * i) / (hops * 2), i % 2 ? 26 : 0));
  helper.animate(frames, { duration: step * hops + 200 }).onfinish = () => helper.remove();
}
