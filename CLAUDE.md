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
- `src/config.js` exports `CONFIG`. Sections: `display`, `round` (duration, clock start/end), `kitty`, `pints`, `mood`, `ramp`, `results` (Hearts win/Draw/Hibs win modifiers), `events`, `mates` (ordered registry: `{ id, name, module, color, ... per-mate tuning }`), `pubs` (level objects; MVP = list of length 1: `{ id, name, background, rules: [], durationSec }`).
- **Mates**: `src/mates/Mate.js` is the shared base (seat, pint, happiness, bevvy level, sprite, tap handling, speech bubbles, away/absent state). Each mate is one module `src/mates/<id>.js` extending it, adding only its own meter + tap behaviour, and exporting its **end-screen stats and banter titles** via `getStats()` / `getTitles(stats)`. Adding a mate = one module + one entry in `CONFIG.mates`. Game loop, HUD and end screen iterate the registry; no per-mate special cases outside the mate module.
- **Seats**: layout computed from the number of mates (4–7), never hard-coded to 4.
- **Shared game state** (`src/state.js` or equivalent): kitty, group mood, clock, difficulty factor, active modifiers. Mates read difficulty/modifiers from here so phase-2 pub rules can be composable modifiers.
- `src/sprites.js`: `preloadSprites(scene)`, `hasSprite(scene,key)`, `spriteOrPlaceholder(scene,x,y,key,fallback)` returning an object with `setSpriteKey(key)`.
- `src/sfx.js`: `sfx.play(name)`, `sfx.setMuted(b)`, `sfx.isMuted()`, `sfx.unlock()`.

## Git
Work on your own branch; commit with clear messages; open a PR to `main` when done. Don't push to `main` directly.

## Mate looks (for sprites / placeholder hints)
Reference photos are in `public/images/` (gitignored, never commit or deploy them). Nick: ginger. Cameron: short. Hammy: bigger build, shaved head. Rossi: tall, a banker, dresses eccentrically (e.g. tweed blazer).
