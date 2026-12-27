# Plan

The player is a princess restoring an enchanted kingdom. Her castle is the home screen, and each game is a place in the kingdom.

## Sessions

- [x] **1. Foundation:** plan, project rules, title screen, tests, automatic checks
- [ ] **2. Windows installer:** Tauri app; GitHub builds the installer on Windows, installs it and confirms the app starts
- [ ] **3. Home screen:** game menu, player profile, saved progress, game registry
- [ ] **4. Maths engine:** question selection, answer choices, adaptive practice, tests
- [ ] **5. Magic Garden, part 1:** one playable level
- [ ] **6. Magic Garden, part 2:** all levels, rewards, fairies and unicorns, sound (split if large)
- [ ] **7. Updates:** signed automatic updates, tested from one version to the next
- [ ] **8. Release:** parent progress page, "how to add a game" guide, version 1.0

To start a session, open a new Claude session on this repository and say: "Do session N from docs/PLAN.md".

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
- Tested in Chromium on Linux only. Nothing has run on Windows yet.
- The content security policy in `index.html` allows the dev server's websocket; session 2 should move the policy into the Tauri config and drop that entry from release builds.
