# Last Orders — project guide for Claude sessions

Read BRIEF.md first. Built: **the 12-pub crawl** (BRIEF "Phase 2"): 60-second pubs, each with 0–2 rules, a walk between pubs, 5:00pm → 1:00am over the whole crawl, saved after every pub. NOT built yet (keep the code ready for both): the pizza stop (Pizzeria 1926) and the extra mates (Simon / Iain / Paddy).

## Stack
Phaser 3 + Vite, plain JavaScript (ES modules). Static site, deployed to GitHub Pages by `.github/workflows/deploy.yml` on push to `main`. `npm run dev` serves on the LAN (`--host`) so it can be tested on a phone.

## Hard rules
- Portrait 360×640 logical canvas (`CONFIG.display`), Scale.FIT. Touch only. Tap targets ≥ 60px in logical units. No drags.
- **Every tuning number lives in `src/config.js`** (decay rates, timers, costs, prices, ramp, chances, mood deltas, text strings for mates). Game logic reads CONFIG.
- Placeholder art (coloured blocks + name labels) must always work. Draw game objects via `spriteOrPlaceholder()` from `src/sprites.js`; never `this.add.image` a sprite key directly.
- Play sounds only via `sfx.play(name)` from `src/sfx.js`.
- Text: big, pixel-style, short and punchy, affectionate Scottish slagging.
- Keep it simple. This is a throwaway joke game for 27 Dec 2026. Don't over-engineer.

## Architecture contracts (other sessions depend on these)
- `src/config.js` exports `CONFIG`. Sections: `display` (size, font, font sizes, colours, minTap), `layout` ("layout D": top bar, mood bar, bar/door strip, table rows, mate body box 136×152 with 128×128 sprites drawn 1:1, pint/bubble/coin geometry, bottom banner strip; hidden `dev` cameo), `round` (default pub duration, clock start/end over the whole crawl), `crawl` (save key, fresh-air mood top-up, walk sobering, tally, walk-scene look), `kitty` (incl. `chipIn`), `pints`, `mood`, `happiness`, `ramp`, `results` (Hearts win/Draw/Hibs win modifiers), `events`, `mates` (ordered registry: `{ id, name, module, color, drinkSpeed, startsPresent?, ... per-mate tuning }`), `rules` (pub rules table, see below), `pubs` (the crawl, in order: `{ id, name, background, rules: [ruleIds], durationSec, tutorial? }`; every pub uses the shared `pub_background`, untinted, because Rossi's door peek is cut from it), `text` (shared strings).
- **Mates**: `src/mates/Mate.js` is the shared base. `src/mates/index.js` builds mates from `CONFIG.mates`: entry `module: 'nick'` loads the default export of `src/mates/nick.js` (falls back to plain `Mate`). Adding a mate = one module + one entry in `CONFIG.mates`. Game loop, HUD and end screen iterate the registry; no per-mate special cases outside the mate module.
  - Constructor `(scene, cfg, seat, state)`; per-mate tuning is `this.cfg`. Fields: `pint` (0..1), `happiness` (0..100), `bevvy`, `pintsDrunk`, `pintsBought`, `emptyFor`, `present`, `away`, `drinkMult`, `body` (from `spriteOrPlaceholder`), `nameTag`, `homeX/homeY`, `seat {index,row,col,x,y,spacing}`.
  - Hooks to override: `update(dt)` (call `super.update(dt)` first; dt in seconds), `onTap()` (body tap; default buys a pint if dry), `onPintTap()`, `onPintBought(fromRound)`, `getStats()` → `[{key,label,value}]` (append to `super.getStats()`), `getTitles(stats, state)` → `[{title, line, priority}]`.
  - Body size: `this.size` (seat scale), `bodyW`/`bodyH`, getters `bodyTop`, `bodyDrawW`. Place overlays from these, never from `CONFIG.layout.mate` directly.
  - `introDemo(kind, on)` hook: fakes a look for the one-time intro ('empty', 'green', 'self' = module's own; Nick stink, Rossi door peek).
  - Helpers: `say(text, sec)` (sec `null` = sticky until `clearBubble()`), `setAway(bool)` (off table, pint paused), `setPresent(bool, absentText)` (empty seat), `moveBodyTo(x,y)` / `returnToSeat()`, `walkBodyTo(x,y,sec,onDone)` (update-driven walk, fast-sim safe), `awayAlpha` (body alpha while away; 1 = stay fully visible), `setLook('stinky')` → sprite key `<id>_stinky`, `changeHappiness(d)`, `neighbours()`, getters `atTable`, `isEmpty`, `isNeglected`.
  - Effects on the group go through `this.state.changeMood(d)`; scale rates by `this.state.difficulty` and `this.state.mult(key)`.
- **Seats**: `computeSeats(n, { mirror })` in `src/seats.js` → balanced rows of front-on tables: rows = min(`maxRows` 2, ceil(n / `maxPerRow` 2)), so 4 → 2+2, 5 → 3+2, 7 → 4+3; `seat.scale` shrinks bodies in crowded rows; `mirror` flips x ("wrong hand" rule; `seat.mirror`, bodies flipped, `col` unchanged). Never hard-coded to 4.
- **Shared game state** `src/state.js` `GameState({ pub, pubIndex, resultId, crawl })`, one per pub: `kitty`, `mood`, `stats` (taken from the crawl save), `elapsed`, `pubProgress` (this pub 0..1), `progress` (**the whole night** 0..1: drives `clockText`/`clockMin` and `difficulty` (CONFIG.ramp)), `timeLeft`, `isLastPub`, `rules`, `has(flag)`, `modifiers` (plain objects `{ id, <key>: multiplier }`; football result and pub rules are pushed here), `mult(key)` = product over modifiers (default 1), `spend()`, `addKitty()`, `changeMood()`, `stats`. Keys in use: `drinkSpeed`, `moodDrain`, `drinkPrice`, `bevvy`, `chipInInterval`, `eventGap`, `weight_<eventId>`, `fightChance` (Cameron), `wander` (Cameron), `stink` (Nick), `cigBurn` (Hammy), `sickRisk` (every mate), `rossiPeek` (Rossi). Helpers: `clockText(min)`, `nightClockMin(pubIndex, pubProgress)`, `pubRules(pub)`.
- **Pub rules** (`CONFIG.rules`, id → `{ name, card, banner, modifier?, flags? }`), composable, a pub lists 0–2 ids. `modifier` is pushed as `rule_<id>` (multipliers via `mult(key)`); `flags` are read with `state.has(flag)`: `noNames` (Mate base hides name tags), `mirror` (seats), `noWash` (Nick), `roundsOnly` (`PubScene.buyPint` refuses), `noPhones` (Rossi's texts), `lastOrdersBell` (EventDirector rings the bell `secLeft` before the end). New rule = an entry in `CONFIG.rules` + reading its flag in the one place it matters. No per-pub code anywhere.
- **Crawl** `src/crawl.js`: a JSON-safe object `{ v, resultId, pubIndex (next pub), kitty, mood, stats, carry: {mateId: getCarry()}, tally }`; `newCrawl(resultId)`, `saveCrawl`, `loadCrawl` (null if none / stale), `clearCrawl`. Saved (localStorage `CONFIG.crawl.storageKey`) by `PubScene.endRound` after each pub except the last; cleared at the end of the crawl, on a mood-zero loss and when a new crawl starts.
- **Carry-over hooks** (Mate base): `getCarry()` → plain object of what the mate takes to the next pub (base: `withUs`, happiness, bevvy, drunk, pints, sick count); subclasses return `{ ...super.getCarry(), ...own }`. Counters carry, so `getStats()` at the end is the crawl total. `applyCarry(carry)` runs right after construction in pubs 2+ (`createMates(scene, state, seats, carry)`): the base copies back every key that is a field on the mate and sobers him by `CONFIG.crawl.walkSobers`; override (call super) to react (Nick: still maxed; Rossi: may slip off / skip a pub). `withUs: false` leaves a mate out of the walk.
- **Sickness** is shared, in the `Mate` base: every mate has sick risk from bevvy × his `sickProne` (CONFIG.mates entry), tuned in `CONFIG.sick`. A green mate is tapped to go outside for air; ignored, he is sick. All body taps go through the base `handleBodyTap()`: while green, the fresh-air tap wins over the mate's own `onTap`. No water glass.
- `src/fx.js`: `rand`, `lerp`, `clamp`, `burst()`, `sparkle()` small visual helpers for mate modules.
- **PubScene** owns buying: `scene.buyPint(mate)`, `scene.buyRound()`, and `scene.mates`.
- `src/sprites.js`: `preloadSprites(scene)`, `hasSprite(scene,key)`, `spriteOrPlaceholder(scene,x,y,key,fallback)` returning an object with `setSpriteKey(key)`.
- `src/sfx.js`: `sfx.play(name)`, `sfx.setMuted(b)`, `sfx.isMuted()`, `sfx.unlock()`.

## Git
Work on your own branch; commit with clear messages; open a PR to `main` when done. Don't push to `main` directly.

## Mate looks (for sprites / placeholder hints)
Reference photos are in `public/images/` (gitignored, never commit or deploy them). Nick: ginger. Cameron: short. Hammy: bigger build, shaved head. Rossi: tall, a banker, dresses eccentrically (e.g. tweed blazer).

## Flow, events, end screen (MVP steps 4–8)
- Scenes: Boot → Title → Result (football result; `CONFIG.results.order`; starts a new crawl) → Pub 1 → Walk → Pub 2 … → Pub 12 → End (data snapshot from `PubScene.endRound`: `pubsDone`, `pubCount`, `pubNumber`, `pubName`, per-mate stats, titles) → AGAIN goes back to Result. Mood zero in any pub ends the crawl ("Everyone's gone home after Pub X"). Title shows CONTINUE: PUB n when a save exists (→ Walk).
- `src/scenes/WalkScene.js`: `street_walk` art if present, else a code-drawn snowy street with the mates (`<id>_idle` / placeholders) trudging; last pub's tally (pints, spend, notable stat changes from `PubScene.makeTally`), fresh-air mood, then the next pub's name, clock and rule card. Tap to go in.
- PubScene shows the rule's `banner` as the pub opens (after the intro on pub 1) and `RULE: …` in the bottom ticker when no event is on.
- `src/events.js` `EventDirector`: random events from `CONFIG.events.list` (optional `modifier` pushed as `event_<id>` for `durationSec`, `moodBoost`, `moodPerSec`, banner/ticker/say), plus the last orders bell (`CONFIG.events.lastOrders`, only in a pub with the `lastOrdersBell` flag: The Nash); `buyRound()` asks it for the last-round bonus.
- `src/titles.js` `collectTitles(mates, state)`: every mate's `getTitles()` + general titles in `CONFIG.titles` (Babysitter uses `badKeys` summed over all mates' stats; no per-mate code).
- End screen shows one card per mate from `getStats()`, 2 columns; keep stat labels ≤ ~14 chars.
- `src/dev.js` developer cameo: hidden (`CONFIG.layout.dev.show: false`), kept for later at the end of the bar.
- `src/intro.js` one-time how-to-play intro from `CONFIG.tutorial.steps` on pub 1 when it has `tutorial: true`; pauses the round; seen-flag in localStorage, cleared by the title screen's HOW TO PLAY. No sound toggle in the pub (title screen only).
