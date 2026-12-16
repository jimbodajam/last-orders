# Last Orders — project guide for Claude sessions

Read BRIEF.md first. Current target: **the MVP only (one pub, ~5 min round, 5:00pm to closing)**. Phase 2 (12-pub crawl, pub rules, pizza stop, extra mates) is NOT being built yet, but the architecture must allow it.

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
- `src/config.js` exports `CONFIG`. Sections: `display` (size, font, font sizes, colours, minTap), `layout` ("layout D": top bar, mood bar, bar/door strip, table rows, mate body box 136×152 with 128×128 sprites drawn 1:1, pint/bubble/coin geometry, bottom banner strip; hidden `dev` cameo), `round` (duration, clock start/end), `kitty` (incl. `chipIn`), `pints`, `mood`, `happiness`, `ramp`, `results` (Hearts win/Draw/Hibs win modifiers), `events`, `mates` (ordered registry: `{ id, name, module, color, drinkSpeed, startsPresent?, ... per-mate tuning }`), `pubs` (level objects; MVP = list of length 1: `{ id, name, background, rules: [], durationSec }`), `text` (shared strings).
- **Mates**: `src/mates/Mate.js` is the shared base. `src/mates/index.js` builds mates from `CONFIG.mates`: entry `module: 'nick'` loads the default export of `src/mates/nick.js` (falls back to plain `Mate`). Adding a mate = one module + one entry in `CONFIG.mates`. Game loop, HUD and end screen iterate the registry; no per-mate special cases outside the mate module.
  - Constructor `(scene, cfg, seat, state)`; per-mate tuning is `this.cfg`. Fields: `pint` (0..1), `happiness` (0..100), `bevvy`, `pintsDrunk`, `pintsBought`, `emptyFor`, `present`, `away`, `drinkMult`, `body` (from `spriteOrPlaceholder`), `nameTag`, `homeX/homeY`, `seat {index,row,col,x,y,spacing}`.
  - Hooks to override: `update(dt)` (call `super.update(dt)` first; dt in seconds), `onTap()` (body tap; default buys a pint if dry), `onPintTap()`, `onPintBought(fromRound)`, `getStats()` → `[{key,label,value}]` (append to `super.getStats()`), `getTitles(stats, state)` → `[{title, line, priority}]`.
  - Body size: `this.size` (seat scale), `bodyW`/`bodyH`, getters `bodyTop`, `bodyDrawW`. Place overlays from these, never from `CONFIG.layout.mate` directly.
  - `introDemo(kind, on)` hook: fakes a look for the one-time intro ('empty', 'green', 'self' = module's own; Nick stink, Rossi door peek).
  - Helpers: `say(text, sec)` (sec `null` = sticky until `clearBubble()`), `setAway(bool)` (off table, pint paused), `setPresent(bool, absentText)` (empty seat), `moveBodyTo(x,y)` / `returnToSeat()`, `walkBodyTo(x,y,sec,onDone)` (update-driven walk, fast-sim safe), `awayAlpha` (body alpha while away; 1 = stay fully visible), `setLook('stinky')` → sprite key `<id>_stinky`, `changeHappiness(d)`, `neighbours()`, getters `atTable`, `isEmpty`, `isNeglected`.
  - Effects on the group go through `this.state.changeMood(d)`; scale rates by `this.state.difficulty` and `this.state.mult(key)`.
- **Seats**: `computeSeats(n)` in `src/seats.js` → balanced rows of front-on tables: rows = min(`maxRows` 2, ceil(n / `maxPerRow` 2)), so 4 → 2+2, 5 → 3+2, 7 → 4+3; `seat.scale` shrinks bodies in crowded rows. Never hard-coded to 4.
- **Shared game state** `src/state.js` `GameState`: `kitty`, `mood`, `elapsed`, `progress`, `clockText`, `difficulty` (CONFIG.ramp), `modifiers` (plain objects `{ id, <key>: multiplier }`; football result and pub rules are pushed here), `mult(key)` = product over modifiers (default 1), `spend()`, `addKitty()`, `changeMood()`, `stats`. Keys in use: `drinkSpeed`, `moodDrain`, `drinkPrice`, `bevvy`, `chipInInterval`, `fightChance` (Cameron), `wander` (Cameron), `stink` (Nick), `cigBurn` (Hammy), `sickRisk` (every mate), `rossiPeek` (Rossi).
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
- Scenes: Boot → Title → Result (football result; `CONFIG.results.order`) → Pub → End (data snapshot passed from `PubScene.endRound`) → AGAIN goes back to Result.
- `src/events.js` `EventDirector`: random events from `CONFIG.events.list` (optional `modifier` pushed as `event_<id>` for `durationSec`, `moodBoost`, `moodPerSec`, banner/ticker/say), plus the last orders bell (`CONFIG.events.lastOrders`); `buyRound()` asks it for the last-round bonus.
- `src/titles.js` `collectTitles(mates, state)`: every mate's `getTitles()` + general titles in `CONFIG.titles` (Babysitter uses `badKeys` summed over all mates' stats; no per-mate code).
- End screen shows one card per mate from `getStats()`, 2 columns; keep stat labels ≤ ~14 chars.
- `src/dev.js` developer cameo: hidden (`CONFIG.layout.dev.show: false`), kept for later at the end of the bar.
- `src/intro.js` one-time how-to-play intro from `CONFIG.tutorial.steps` on pubs with `tutorial: true`; pauses the round; seen-flag in localStorage, cleared by the title screen's HOW TO PLAY. No sound toggle in the pub (title screen only).
