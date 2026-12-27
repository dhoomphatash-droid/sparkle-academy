# Sparkle Academy: project rules

An offline Windows 11 app where children around age 7 learn maths through small games.
Read `docs/PLAN.md` first: it holds the session plan and current status.

## Working in sessions
- Do one session from the plan at a time, then stop. Split a session if it grows too big.
- Finish with `npm run check` passing, `docs/PLAN.md` updated (status and handover notes), and work pushed to a branch.
- Commit in small steps so an interrupted session loses little.
- Only claim what was tested. List anything untested in the handover notes.

## Commands
- `npm run dev`: run in a browser at http://localhost:5173
- `npm test`: logic tests (Vitest). `npm run e2e`: browser tests (Playwright; needs `npm run build` first)
- `npm run check`: build and all tests

`@playwright/test` is pinned to the version whose browser is preinstalled in Claude's cloud sessions. Don't bump it casually.

## Tech choices
- TypeScript and Vite, plain DOM and SVG, no UI framework. Add a dependency only when it clearly earns its place.
- Tauri 2 provides the Windows app (from session 2). Keep the Rust side minimal.
- Art is SVG drawn in code. Fonts and sounds are bundled and openly licensed; record them in `docs/CREDITS.md`.

## Structure
- `src/screens/`: app screens. `src/games/<game-id>/`: one folder per game.
- Games never import from each other. Shared code goes in `src/core/`.
- Each game will export a definition (id, title, icon, start function) listed in one registry, so adding a game means one new folder and one new line. Session 3 defines the exact interface.
- New games ship through signed app updates. Never load game code from user folders or the internet.

## Child safety (always applies)
- No ads, accounts, analytics, chat, purchases or external links in the child's screens.
- No network requests except the update check. Progress stays on the computer.
- Never put a real child's name or details in code, tests, docs or commits.

## Design for a 7-year-old
- Mouse only: single clicks, no required typing, dragging or double-clicking. Click targets at least 64px.
- Short words, big text. Never rely on colour alone.
- No countdown timers, lives or lost progress. A wrong answer shows the picture (rows and columns) and allows another try.
- Rounds last 3 to 5 minutes. Respect reduced-motion settings.
- Order of times tables: 2, 5, 10 as warm-up, then 3 and 4, then 6 to 9.
- "3 × 4" always means 3 rows of 4.
