# Plan

The player is a princess restoring an enchanted kingdom. Her castle is the home screen, and each game is a place in the kingdom.

The game runs in the browser at https://dhoomphatash-droid.github.io/sparkle-academy/. Merging to `main` publishes a new version.

## Sessions

- [x] **1. Foundation:** plan, project rules, title screen, tests, automatic checks
- [x] **2. Browser version:** automatic publishing, offline play, tests in the Chrome, Safari and Firefox engines
- [x] **3. Home screen and saving:** game menu, player profile, automatic saving, save file (see below), game registry
- [x] **4. Maths engine:** question selection, answer choices, adaptive practice, tests
- [x] **5. Magic Garden, part 1:** one playable level
- [x] **6. Magic Garden, part 2:** levels, celebrations, friends to collect, sound
- [x] **7. Release:** parents' page, "how to add a game" guide, version 1.0

Everything planned is built. Next: changes from play tests, or a new game following [Adding a game](ADDING-A-GAME.md).

## Saving progress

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

Each takes about one or two sessions: first a playable round, then rewards and polish.

- **Treasure Trail:** skip counting along a path

## Handover notes

### Session 1
- The Play button only shows a "come back soon" message. Session 3 replaces it with the home screen.

### Session 2
- The project changed from a Windows app to browser only. The unfinished Windows version was on a branch that has since been deleted; nothing here depends on it.
- Publishing needs GitHub Pages switched on once: repository Settings, Pages, Source: "GitHub Actions".
- Offline play is tested in Chromium only. Real Safari on a Mac and Edge on Windows still need a quick try by hand.
- Confirmed by hand in Safari on a Mac. Edge or Chrome on Windows is still to be tried.

### Session 3
- Magic Garden is on the menu as "coming soon". Session 5 replaces `src/games/magic-garden/index.ts` with a `PlayableGame`.
- Pressing Play returns to the game that was open, or to the castle. There is one player per browser; a save file is the way to switch between children.
- The home screen shows a reminder a week after the last saved file. A stored save that can't be read is copied to `sparkle-academy-rescued-save` in the browser's storage before anything replaces it.
- If two tabs are open, a save in one restarts the other, so old progress can't overwrite new.
- Not tested by hand: saving and loading a file in real Safari and on Windows.
- Merged and published. The owner's hands-on check was still to come when session 4 began.

### Session 4
- The maths engine is in `src/core/maths/`. Nothing on screen uses it yet; session 5 connects it to Magic Garden.
- How a game uses it: keep a `Practice` in the game's progress (`newPractice`, and `readPractice` inside `readProgress`). Call `nextQuestion`, show it according to its `step`, then `recordAnswer` with whether the **first** try was right, and save.
- 2, 5 and 10 start as quick recall. A miss sends the fact back to the picture. Other tables always start with the picture.
- Missed facts return after 3 questions; known ones after 25, then 60, then 120. After two misses running, the next question is an easy one.
- In a simulation of 200 children who mostly know 2, 5 and 10, about 88% of the first 300 answers were right, and the 3 times table began around question 59. Real play may need the numbers at the top of `practice.ts` adjusted.

### Session 5
- Magic Garden is playable: gardens of 10 questions, chosen by the maths engine from every table. Session 6 adds levels, rewards, unicorns and sound.
- `progress.ts` is the saved data, `plot.ts` draws the rows, `play.ts` runs the game. `allFlowers` and `gardensFinished` are saved but not shown yet, ready for rewards.
- The question on screen is saved with whether it was missed, so closing the game can't skip it or hide a miss.
- The planting button and "Next" stay away from the answers, so quick extra clicks can't choose one. Keep it that way.
- Still to learn from a real child: is ten questions the right length, is the wording clear, and is the pace right?

### Session 6
- First play test: ten questions in a row felt boring, and she'd like fireworks, flowers and thumbs-up animations. So every right answer now gets a celebration, and a hidden visitor breaks up the sums after questions 3 and 7.
- `src/core/celebrate.ts` (five celebrations) and `src/core/sound.ts` (sounds made in code, no files) are shared, so later games should use them too.
- Celebrations never block clicks, are removed when done, and become a still thumbs-up when reduced motion is on. Nothing may flash.
- There are four gardens. Each opens when half of the one before is known. Later gardens also review facts already met earlier.
- There are 16 friends, two per garden grown. Friend ids and garden order are used by save files, so only add at the end.
- Older saves without levels carry on in the first garden.
- To find out next: is it still boring? If so, try shorter gardens (`QUESTIONS_PER_GARDEN`) or more kinds of break. Read-aloud messages are an idea not yet built.
- Sound levels were measured but not heard. Not tried by hand in real Safari or on Windows.

### Session 7, part 1: parents' page
- The owner asked to see how long is spent on each question. It's under Grown-ups, then See progress. The guide and version 1.0 are still to do.
- `src/core/maths/history.ts` keeps the last 500 answers in the game's progress; `src/core/maths/report.ts` draws the page. Any maths game can use both through `report` in its `PlayableGame`.
- Time runs from the answers appearing to the right one being chosen, including wrong tries. Planting, celebrations and time with the page hidden don't count, and one question counts for two minutes at most. Time before closing the game mid-question counts only if there was a miss.
- "Usual time" is the median. Times are never shown to the child: no timers in the game.
- Times exist only from this version on. Nothing was recorded before it.

### Second play test (difficulty)
- Finding: too simple, and it doesn't get harder even though she makes mistakes. It isn't known whether she was on the session 5 or session 6 version.
- Cause: any miss counts as "doesn't know it", so easy sums come back with more help. A simulated child who slips on 3 in 10 easy sums saw no new table until about question 226 in session 5, and about 66 before Butterfly Meadow opens in session 6. Only about 14% of Rose Garden answers are above 20.
- Changed, with the owner's agreement:
  - The first two gardens are always open. Later ones open when a quarter of the one before is known (this replaces the session 6 rule).
  - One miss on a known or warm-up fact is a slip: it returns after 3 questions without the picture. A second miss brings back counting, a third the picture. This replaces the session 4 rule.
  - Warm-up tables are mixed and start at 6 ×, 7 × and 4 ×; ×1 comes last. A new table has two facts to build, then goes to counting.
  - Recall has four closer choices. In the 5 and 10 tables, most wrong choices also end in 5 or 0.
  - Missing-number puzzles (? × 5 = 35) appear one turn in three once 8 facts are known.
  - In later gardens, easier tables get one question in four, so old misses can't crowd out new facts.
- Simulated again with 3 slips in 10, over the first 60 Rose Garden questions: pictures fell from 39% to 10%, and totals above 20 rose from 14% to 50%.
- **Change garden** is on every question (owner's feedback: a wrong click meant finishing ten questions). Flowers already grown are kept, so there is no "are you sure?".
- A closed garden shows exactly what opens it ("Remember 5 sums in Butterfly Meadow, 3 of 5"), and so does the finish screen (owner's feedback). A sum counts once it has been remembered without the picture; one that is missed later stops counting until it is remembered again.
- Still unknown: whether her misses are careless (fast) or real (slow). The parents' page shows this. The numbers to adjust are at the top of `practice.ts`.

### Third play test
- Parents' page after 90 questions: 81% right first time, usually 5 seconds. That's in the 75 to 90% target, so the difficulty was left alone.
- Finding: planting rows was a little boring. It's now a treasure hunt: she picks which row to plant, a friend she has found hops along it, flowers pop up, and one row hides a golden flower. Golden flowers are saved and counted on the garden map.
- Rows can be planted in any order, so nothing may assume the planted rows are the first ones.

### Knowing or guessing
- The owner watched her play and saw a lot of guessing. Four choices give a guess one chance in four, and one lucky click used to mark a warm-up fact as known.
- A fact is now `proven` only after a right first answer on the number pad (step `prove`), at least 8 questions after it was recalled from choices. New warm-up facts go straight to the pad once 3 are proven.
- Each proven fact is a golden star. Five stars in a garden open the next. This replaces the "remember 5 sums" rule. Stars can be lost by a later miss, but `gardens` never goes down.
- Show me: the rows appear, the flower still grows, and the fact goes back for practice (`helped`). It isn't a miss.
- After a wrong answer nothing can be chosen for 2 seconds. A wrong first choice within 2.5 seconds is saved as `rushed` for the parents' page.
- Older saves keep their open gardens but start with no stars. Facts recalled before are checked on every other turn.
- Simulated over 100 questions: pure guessing proves less than 1 fact on average; knowing everything proves more than 30.

### Sound controls
- A speaker symbol turns sound on and off, beside a volume slider. Both are remembered in this browser, not in the save file, because loudness belongs to the computer.
- The middle of the slider is the volume sounds always had. Full volume is three times that signal; the loudest overlap peaks at 0.57, so nothing distorts.

### Messages where she looks
- Finding: she didn't notice "You did it! 7 rows of 2 makes 14" in the top left corner. Her eyes stay on the sum and the buttons.
- The fairy and every message now sit directly above the buttons. News about an answer is larger, coloured (gold for right, white with a purple edge for a hint) and pops up. Flowers grown, Change garden and Show me are along the top.
- Rule for new games: put anything she must read next to what she clicks.

### Session 7, part 2: version 1.0
- `docs/ADDING-A-GAME.md` is the guide. Its example is `src/games/test-games/example.ts`, a real game that the browser tests play, so it can't go out of date unnoticed.
- The number pad moved to `src/core/number-pad.ts`, so any game can use it.
- The Grown-ups page shows the version, from `package.json`. Raise it with every change the owner will want to recognise.
- Not tested by hand: the game on the Windows PC in Edge or Chrome, apart from what the owner reports from play tests.

### Security review
- No serious problems found. Malicious save files (code in every text field, prototype tricks, oversized) ran nothing.
- Fixed: a save file with extreme nesting was accepted and then broke saving until the page was reloaded. It is now refused.
- Actions are pinned to commits, npm warnings are cleared by an override, and `SECURITY.md` says how to report a problem.
- For the owner, in repository settings: Dependabot alerts, private vulnerability reporting, and requiring the `check` job before merging.

## Royal Bakery (game 2)
A shop selling cakes and flowers, for mental arithmetic with royal coins (1 bronze, 5 silver, 10 gold). All in `src/games/royal-bakery/`, with its styles inside `.bakery`.

- [x] **Part 1:** paying, adding to 10 and 20, change from 10 and 20, Help me
- [x] **Part 2:** multiplication (4 roses at 3 each), adding and change up to 100, division (12 cookies between 3 boxes), special orders
- [x] **Part 3:** spending the coins on the shop, and fuller results on the parents' page

How it works:
- Everyone starts at the bottom: the owner asked us to assume nothing. Each skill has three rungs: coins to count, in her head with choices, then the number pad. Right first time climbs one rung. The last rung is always the number pad, so guessing can't finish a skill. Paying uses real coins on every rung.
- One slip changes nothing. Two misses in a row, or asking for help, go down one rung. After three, the next customer asks something easier. Missed and helped sums return after three customers without the coins. One customer in four looks back at an earlier skill.
- Help me sits beside the fairy's words, above the answers. She does each step herself: counting on through ten, counting up from the bill, or paying with the biggest coin that fits. Help is never a miss. The fairy offers it after two misses or 25 quiet seconds.
- A day is 8 customers. A present after the 4th and 8th adds a new cake or flower to sell. Coins are saved up now for part 3.
- `SKILLS`, `GOODS` and `CUSTOMERS` are saved by position: only add to the end.
- Part 2 was built before any play test of part 1. Check how the first five skills went before changing the pace.
- `guide.ts` holds every walkthrough: count in groups, count on in tens then ones, count up to the next ten then in tens, or put one in every box. Wrong choices for multiplication are one group out; for sums to 100, often a ten out.
- After the 6th customer comes a special order, a cake or a bouquet on alternate days (`special.ts`). It has no sums and no wrong answers.
- Anyone who had finished part 1 carries on at multiplication.
- Decorations (`decor.ts`) go in five places: walls, counter, up high, left and right. Anything can be tried before buying, and nothing bought is lost. The left and right ones only show beside the counter in windows at least 1300 wide, and always in the preview. Ids are permanent.
- Prices run from 25 to 400. Simulated, the first day earns about 75 coins and later days about 190, so all 16 (2,325 coins) take around two weeks of daily play. Check it against real play.
- Each finished customer is kept in `sales` (the last 500) for the parents' page and its spreadsheet file. Earlier play has skill counts but no times.
- Idea for later: give Magic Garden's Show me the same steps, beside the answers.

### Two tabs
- A tab reloads when the browser says another tab saved. That message can be missed while the tab is still loading (seen once, in Firefox on GitHub). The tab could then save over the newest answers.
- `Store` now compares what is stored with what it last saw: on focus, on Play and before every save. If it is behind, it restarts instead of saving. Loading a file always wins.

### Phones

The owner tried the game on an iPhone: Next was off the edge of the screen, and nothing said how to decorate the cake.

- Both games and every other screen now fit phones, upright and sideways. The phone rules are at the end of each stylesheet's own section, and computer layouts are unchanged. `e2e/phone.spec.ts` taps through both games.
- Once she is right, the wrong answers disappear on phones to make room for Next.
- Special orders say what to do at each step, show a faint piece where it goes, and allow dragging. **All done!** explains what is missing instead of being switched off.
- Lesson: a switched-off button needs a visible reason.

### The cash drawer

Asked for by the owner: change from the shopkeeper's side, handed over in coins.

- It is the first step of each change skill, replacing choices with coins on show. Half of the change sums that look back at learned skills use it too, so players who already know change still meet it.
- The running total stays hidden until a miss or **Help me**, so she has to think first. A miss says what the coins add up to and leaves them on the counter to fix.
- The fewest possible coins, right first time, earn 2 extra royal coins when the change is 5 or more.
- Ideas for later: a helper gives wrong change and she spots it; a customer pays 23 for something that costs 18 to get one 5 back.
