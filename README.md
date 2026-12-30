# Sparkle Academy

A free, open-source browser game world where kids learn maths by growing magic gardens and running a royal bakery, with fairies and unicorns. No ads, no accounts, works offline after the first visit.

**[Play it now](https://dhoomphatash-droid.github.io/sparkle-academy/)** in Chrome, Edge, Safari or Firefox on a computer.

![Magic Garden: 7 rows of 2 flowers, a unicorn with a rainbow, and the message "Hooray! 7 rows of 2 makes 14."](docs/magic-garden.png)

## Royal Bakery

Serve unicorns, fairies and bunnies in a shop of cakes and flowers. Children count out royal coins, add up orders, give change, multiply and share equally in their heads, moving up as they are ready. In between, they decorate cakes and make bouquets, and the coins they earn buy decorations for the shop. A Help me button walks them through any sum, one step at a time.

## Magic Garden

Made for children around 7 who are starting their times tables.

- **See it, count it, remember it:** every sum starts as rows of flowers, and the picture fades away as she learns.
- **Practice that adapts:** missed sums come back soon, and known ones less often.
- **Knowing, not guessing:** golden stars are won on a number pad, with no answers to pick from.
- **Kind to mistakes:** no timers, no lives, and a **Show me** button when she's unsure.
- **Four gardens and 16 friends** to discover.

## For parents

Under **Grown-ups** you can:

- see how each times table is going, the time spent on each question and which sums are missed most
- save progress to a file, and load it on another computer

Progress stays in the browser and is never uploaded. Safari can clear it after about a week without a visit, so save a file now and then.

## Run it from source

Needs [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

To run every check, install the test browser once with `npx playwright install chromium`, then use `npm run check`.

## Add a game

Each game is one folder and one line in a list. See [Adding a game](docs/ADDING-A-GAME.md). The [plan](docs/PLAN.md) has ideas for the next ones.

## Licence

Code and artwork: [MIT](LICENSE). Bundled font: see [credits](docs/CREDITS.md).
