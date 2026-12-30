# Adding a game

A game is one folder and one line in a list. The app takes care of the home screen, saving, the way back to the castle, sound controls and offline play.

Using Claude? Open a session on this repository and say what you want, for example: "Add Treasure Cave, following docs/ADDING-A-GAME.md. Start with one playable round."

## 1. Copy the example

[`src/games/test-games/example.ts`](../src/games/test-games/example.ts) is the smallest complete maths game: it asks questions, saves, celebrates and reports to parents. The browser tests play it, so it always works.

Copy it to a new folder, such as `src/games/treasure-cave/index.ts`. Then:

- Correct the import paths if your folder is at a different depth.
- Export the game itself: `export const treasureCave: PlayableGame<CaveProgress> = { … }`.
- Give it an `id`, such as `treasure-cave`. **It is permanent**, because save files use it.
- Give it a `title` and an `icon` (SVG, 240 × 180).

## 2. Add it to the list

In [`src/games/registry.ts`](../src/games/registry.ts):

```ts
import { treasureCave } from "./treasure-cave";

export const games: readonly Game[] = [
  magicGarden,
  treasureCave,
  // …
```

That's enough to see it: run `npm run dev` and open http://localhost:5173.

To show a game before it's ready, list `{ id, title, icon, comingSoon: true }` instead.

## 3. What a game provides

The interface is in [`src/core/game.ts`](../src/core/game.ts).

| Part | What it does |
|---|---|
| `newProgress()` | Progress for someone who has never played |
| `readProgress(raw)` | Checks saved progress, which may be old, damaged or edited. Returns `undefined` if it can't be used |
| `start(host, { progress, save })` | Draws the game into `host`. Returns a function that stops timers, sounds and listeners |
| `report(host, progress)` | Optional: a section on the parents' page |

Call `save(progress)` after every step worth keeping. Each game's progress is separate, so a new game can't disturb the others.

If you later change what is saved, old saves must still load. Give missing values a default in `readProgress`, and add a sample save to `tests/fixtures/`.

## 4. Shared pieces

| File in `src/core/` | Use it for |
|---|---|
| `maths/practice.ts` | Choosing questions and recording answers |
| `maths/history.ts`, `maths/report.ts` | Answer times and the parents' page |
| `number-pad.ts` | Answers with nothing to pick from |
| `celebrate.ts`, `sound.ts` | Fireworks, petals, unicorns and sounds |
| `stopwatch.ts` | Timing that pauses when the page is hidden |
| `art.ts` | Flowers, fairies, unicorns, bunnies and butterflies |

Each question has a `step` that says how to ask it:

| Step | How to ask |
|---|---|
| `see` | Build the picture, then choose |
| `count` | Show the picture with running totals, then choose |
| `remember` | Just the sum, then choose |
| `missing` | A puzzle: ? × 5 = 35, then choose |
| `prove` | Just the sum, answered on the number pad |

**Never show choices for `prove`.** A right first answer there marks the sum as really known, and with choices it could be a lucky guess.

A game doesn't have to use the maths engine. One about something else can keep its own progress and leave out `report`.

## 5. Make it right for a 7-year-old

The full rules are in [`CLAUDE.md`](../CLAUDE.md). The ones play tests taught us:

- Put messages right next to what she clicks. Nobody reads the corners.
- Break up the questions with surprises. A long run of sums is boring.
- A wrong answer shows the picture and allows another try. Nothing is lost and nothing is timed.
- Let her ask for help, so she doesn't have to guess.
- Mouse only, single clicks, targets at least 64px.

## 6. Test and publish

1. In `e2e/title.spec.ts`, raise the number of games expected on the home screen.
2. Add browser tests for the new game. `e2e/magic-garden.spec.ts` shows how, including checks that everything fits in small windows.
3. Raise the version: `npm version minor --no-git-tag-version`.
4. Run `npm run check`.
5. Open a pull request. Merging it publishes the game a few minutes later. Players get it the next time they close and reopen the game.
