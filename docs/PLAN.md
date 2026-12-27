# Plan

The player is a princess restoring an enchanted kingdom. Her castle is the home screen, and each game is a place in the kingdom.

The game runs in the browser at https://dhoomphatash-droid.github.io/sparkle-academy/ (once published). Merging to `main` publishes a new version.

## Sessions

- [x] **1. Foundation:** plan, project rules, title screen, tests, automatic checks
- [x] **2. Browser version:** automatic publishing, offline play, tests in the Chrome, Safari and Firefox engines
- [ ] **3. Home screen and saving:** game menu, player profile, automatic saving, save file (see below), game registry
- [ ] **4. Maths engine:** question selection, answer choices, adaptive practice, tests
- [ ] **5. Magic Garden, part 1:** one playable level
- [ ] **6. Magic Garden, part 2:** all levels, rewards, fairies and unicorns, sound (split if large)
- [ ] **7. Release:** parent progress page, "how to add a game" guide, version 1.0

To start a session, open a new Claude session on this repository and say: "Do session N from docs/PLAN.md".

## Saving progress (session 3)

- **Automatic:** progress saves in the browser as the child plays, and the game reopens where the player left off. Ask the browser for persistent storage.
- **Save file:** "Save to a file" downloads a small JSON file. "Load a file" restores it exactly, in any browser or on another computer.
- Both buttons sit in a grown-ups' area, with a gentle reminder to save a file now and then. Safari can delete browser data after about a week without a visit.
- The file holds a nickname, progress and a format version. Nothing is uploaded.
- Rules for reading files safely are in `CLAUDE.md`.

## Magic Garden (game 1)

Plant flowers in rows to answer multiplication questions. Correct answers attract fairies and unicorns.

1. **See it:** build 3 rows of 4 flowers.
2. **Count it:** skip count 4, 8, 12.
3. **Remember it:** quick recall with choices, once the idea is secure.

Missed facts come back more often.

## Later games

- **Royal Bakery:** pack boxes of cupcakes for a unicorn tea party (multiplication, then sharing and division)
- **Treasure Trail:** skip counting along a path

## Handover notes

### Session 1
- The Play button only shows a "come back soon" message. Session 3 replaces it with the home screen.

### Session 2
- The project changed from a Windows app to browser only. The unfinished Windows version is kept on the branch `claude/session-2-windows-installer`; nothing here depends on it.
- Publishing needs GitHub Pages switched on once: repository Settings, Pages, Source: "GitHub Actions".
- Offline play is tested in Chromium only. Real Safari on a Mac and Edge on Windows still need a quick try by hand.
