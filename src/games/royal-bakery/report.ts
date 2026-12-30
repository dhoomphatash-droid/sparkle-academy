import { SKILLS } from "./ladder";
import type { BakeryProgress } from "./progress";

/** The parents' page: how each skill is going. */
export function showBakeryReport(host: HTMLElement, { ladder }: BakeryProgress): void {
  host.innerHTML = `
    <p class="small">Skills are learned from top to bottom. One is learned after three steps: with coins to count, in her head with choices, then on the number pad. Coins are counted out by hand.</p>
    <table>
      <thead><tr><th scope="col">Skill</th><th scope="col">Progress</th><th scope="col">Asked</th><th scope="col">Right first time</th><th scope="col">Asked for help</th></tr></thead>
      <tbody>${SKILLS.map(({ id, name }, i) => {
        const stats = ladder.stats[id];
        const state = i < ladder.skill ? "✓ Learned" : i === ladder.skill ? (stats ? "Learning now" : "Next") : "Not started";
        return `<tr><th scope="row">${name}</th><td>${state}</td><td>${stats?.asked ?? 0}</td><td>${stats ? `${Math.round((stats.firstTime / stats.asked) * 100)}%` : "–"}</td><td>${stats?.helped ?? 0}</td></tr>`;
      }).join("")}</tbody>
    </table>`;
}
