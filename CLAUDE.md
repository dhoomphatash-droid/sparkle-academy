# Sparkle Academy: project rules

A browser game, playable offline after the first visit, where children around age 7 learn maths through small games.
Read `docs/PLAN.md` first: it holds the session plan and current status.

## Working in sessions
- Do one session from the plan at a time, then stop. Split a session if it grows too big.
- Finish with `npm run check` passing, the version in `package.json` raised (`npm version minor --no-git-tag-version`), `docs/PLAN.md` updated (status and handover notes), and work pushed to a branch.
- `main` only accepts pull requests, and merging one publishes the game. Open the pull request, then let the owner merge it.
- Commit in small steps so an interrupted session loses little.
- Only claim what was tested. List anything untested in the handover notes.

## Commands
- `npm run dev`: run in a browser at http://localhost:5173
- `npm test`: logic tests (Vitest). `npm run e2e`: browser tests (Playwright; needs `npm run build` and `npm run build:e2e` first)
- `npm run check`: build and all tests

`@playwright/test` is pinned to the version whose browser is preinstalled in Claude's cloud sessions. Don't bump it casually.

## Tech choices
- TypeScript and Vite, plain DOM and SVG, no UI framework. Add a dependency only when it clearly earns its place.
- Browser only: a static site on GitHub Pages, with no server. Support current Chrome, Edge, Safari and Firefox.
- `vite-plugin-pwa` makes it work offline and installable. A new version takes over on a later visit, never in the middle of play.
- The content security policy is in `vite.config.ts` and applies to builds only. It blocks inline styles and scripts, so put styling in CSS files (SVG attributes are fine).
- The site is served from a subfolder, so keep asset paths relative.
- Art is SVG drawn in code. Fonts and sounds are bundled and openly licensed; record them in `docs/CREDITS.md`.

## Structure
- `src/screens/`: app screens. `src/games/<game-id>/`: one folder per game.
- `src/games/test-games/example.ts` is the example in the guide. Keep it small and working.
- Games never import from each other. Shared code goes in `src/core/`.
- `src/app.ts` moves between screens. Screens are functions that draw into the root element.
- A game implements the `Game` interface in `src/core/game.ts` and is listed in `src/games/registry.ts`. Adding a game means one new folder and one new line: follow `docs/ADDING-A-GAME.md`.
- `src/core/maths/` picks questions, answer choices and what to practise next. It has no screen code or clocks, and takes its randomness as an argument so tests can repeat it. Games use it rather than making their own questions.
- `src/core/number-pad.ts` is the number pad. A right first answer there is the only proof that a fact is known, so never show choices for a question whose step is `prove`.
- `src/core/celebrate.ts` and `src/core/sound.ts` provide celebrations and sounds for every game. Celebrations must never block clicks or flash.
- Games save only through `context.save()`, which keeps each game's progress separate. The app draws the way back to the castle.
- `src/games/test-games/` holds tiny games that exist only in the `e2e` build. They prove the menu and saving, and must never reach the published build.
- New games ship by merging to `main`. Never load game code from anywhere else.

## Saved progress
- Progress saves automatically in the browser. A save file (JSON) is the backup, and the way to move to another browser or computer.
- Treat a loaded file as untrusted: check its size, format and every value, ignore unknown fields, and never put its text into HTML. A bad file shows a friendly message and leaves current progress alone.
- Every save carries a format version. New app versions must still open old saves: never delete a file in `tests/fixtures/`, and add one whenever the saved data changes.
- A game id is permanent, because save files use it.
- Ask before a loaded file replaces existing progress.

## Security
- Pin every GitHub Action to a full commit, with its version in a comment. Give workflows the fewest permissions they need.
- `overrides` in `package.json` moves the offline tool to a patched `glob`. Remove it once `workbox-build` depends on glob 15 or newer.
- `npm audit` should report nothing.

## Child safety (always applies)
- No ads, accounts, analytics, chat, purchases or external links in the child's screens.
- No requests to any other site. Progress stays on the computer and is never uploaded.
- Never put a real child's name or details in code, tests, docs or commits.

## Design for a 7-year-old
- Mouse only: single clicks, no required typing, dragging or double-clicking. Click targets at least 64px.
- Every screen must fit phones too, upright and sideways. Add new screens to `e2e/phone.spec.ts`. A button that can't be used yet must say why.
- Put anything she must read right next to what she clicks. Messages in a corner go unseen (play test).
- Short words, big text. Never rely on colour alone.
- No countdown timers, lives or lost progress. A wrong answer shows the picture (rows and columns) and allows another try.
- Long runs of plain questions are boring (first play test): celebrate right answers in varied ways, and break up a round with something that isn't a question.
- Rounds last 3 to 5 minutes. Respect reduced-motion settings.
- Order of times tables: 2, 5, 10 as warm-up, then 3 and 4, then 6 to 9.
- "3 × 4" always means 3 rows of 4.
