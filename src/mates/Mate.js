import Phaser from 'phaser';
// Shared base for every mate: seat, pint (visibly draining), happiness, bevvy, sprite, big tap
// areas, speech bubbles, away/absent state. A mate module (src/mates/<id>.js) extends this and adds
// only its own meter + tap behaviour, overriding the hooks marked HOOK below.
import { CONFIG } from '../config.js';
import { spriteOrPlaceholder, hasSprite } from '../sprites.js';
import { sfx } from '../sfx.js';
import { burst } from '../fx.js';
import { pixelText, pick } from '../ui.js';

const L = CONFIG.layout;
const C = CONFIG.display.colors;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default class Mate {
  /**
   * @param {Phaser.Scene} scene  the PubScene (exposes buyPint(mate), mates[])
   * @param {object} cfg          this mate's CONFIG.mates entry (per-mate tuning lives here)
   * @param {object} seat         { index, row, col, x, y } from computeSeats
   * @param {GameState} state     shared state (kitty, mood, difficulty, mult())
   */
  constructor(scene, cfg, seat, state) {
    this.scene = scene;
    this.cfg = cfg;
    this.id = cfg.id;
    this.name = cfg.name;
    this.seat = seat;
    this.state = state;

    this.pint = 1; // 0..1, full at the start
    this.happiness = CONFIG.happiness.start;
    this.bevvy = 0; // pints' worth drunk (fractional)
    this.pintsDrunk = 0; // whole pints finished
    this.pintsBought = 0;
    this.emptyFor = 0; // seconds the pint has been empty
    this.present = cfg.startsPresent !== false; // false = not arrived / gone home (empty seat)
    this.away = false; // true = temporarily off the table (toilets, shop, wandering, barred)
    this.drinkMult = 1; // subclasses / effects can tweak this
    this.awayAlpha = 0.3; // body alpha while away (set 1 to keep him fully visible, e.g. wandering)
    this.walk = null; // active walkBodyTo() move
    // Sickness (shared): see updateSick()
    this.drunk = 0; // pints of bevvy towards being sick (risk = drunk / CONFIG.sick.limit)
    this.sickCount = 0;
    this.freshAirTimer = 0;
    this.uselessTimer = 0;
    this.greenBubbleTimer = 0;
    this.sickState = null; // null | 'green' | 'sick'
    this.ownLook = 'idle'; // look the mate module asked for (sick looks override it)
    this.stain = null;

    this.depth = 10 + seat.row * 10;
    // Body box: CONFIG.layout.mate scaled by the seat (crowded rows shrink it). Use bodyW / bodyH
    // for anything placed relative to the body (bubbles, meters, icons).
    this.size = seat.scale ?? 1;
    this.bodyW = Math.round(L.mate.w * this.size);
    this.bodyH = Math.round(L.mate.h * this.size);
    this.homeX = seat.x;
    this.homeY = seat.y + L.mate.bottom - this.bodyH / 2;
    this.build();
    this.refresh();
  }

  // ---------------------------------------------------------------- visuals

  build() {
    const s = this.scene;
    const { x, y } = this.seat;
    const tap = CONFIG.display.minTap;

    // Body (real sprite `<id>_idle` if present, else coloured block)
    this.body = spriteOrPlaceholder(s, this.homeX, this.homeY, this.spriteKey('idle'), {
      w: this.bodyW,
      h: this.bodyH,
      color: this.cfg.color,
      label: '',
      scale: L.mate.spriteScale * this.size,
    }).setDepth(this.depth);
    // "Wrong hand" rule: mirrored seats, so the art is flipped too.
    if (this.seat.mirror) for (const o of this.body.list || []) if (o.type === 'Image') o.setFlipX(true);
    this.nameTag = pixelText(s, this.homeX, this.homeY - this.bodyH / 2 + 8, this.name.toUpperCase(), 'small', {
      color: '#ffffff',
      backgroundColor: '#000000aa',
      padding: { x: 2, y: 1 },
    }).setDepth(this.depth + 1);

    // Pint glass on the table, beer level drawn over it
    const px = x;
    const py = y + L.pint.offsetY;
    this.glass = spriteOrPlaceholder(s, px, py, 'pint_empty', { w: L.pint.w, h: L.pint.h, color: C.glass, label: '' })
      .setDepth(this.depth + 3);
    // The glass is too small for a placeholder label ("empty"): hide it.
    for (const o of this.glass.list || []) if (o.type === 'Text') o.setVisible(false);
    // Beer level: over the placeholder block, or inside the glass art (glass multiplied over the beer).
    const art = this.glass.isPlaceholder() ? null : L.pint.art;
    const beerW = art ? art.beerW : L.pint.w - 6;
    const beerBottom = art ? py + art.beerBottom : py + L.pint.h / 2 - 3;
    this.beerMaxH = art ? art.beerH : L.pint.h - 6;
    const beerDepth = art ? this.depth + 2 : this.depth + 4;
    if (art) {
      for (const o of this.glass.list) if (o.type === 'Image') o.setScale(art.scale).setBlendMode(Phaser.BlendModes.MULTIPLY);
    }
    this.beer = s.add.rectangle(px, beerBottom, beerW, this.beerMaxH, C.beer).setOrigin(0.5, 1).setDepth(beerDepth);
    this.foam = s.add.rectangle(px, 0, beerW, 4, C.foam).setOrigin(0.5, 1).setDepth(beerDepth);

    // Happiness bar under the table edge
    const hb = L.happinessBar;
    this.happyBg = s.add.rectangle(x, y + hb.offsetY, hb.w, hb.h, 0x000000).setDepth(this.depth + 3);
    this.happyFill = s.add.rectangle(x - hb.w / 2 + 1, y + hb.offsetY, hb.w - 2, hb.h - 2, C.good)
      .setOrigin(0, 0.5).setDepth(this.depth + 4);

    // Tap zones (never smaller than minTap). Body -> onTap(); pint -> onPintTap().
    this.bodyZone = s.add.zone(this.homeX, this.homeY, Math.max(this.bodyW + 16, tap), Math.max(this.bodyH - 8, tap))
      .setInteractive().setDepth(this.depth + 5);
    this.bodyZone.on('pointerdown', () => this.handleBodyTap());
    this.pintZone = s.add.zone(px, py + 4, tap, tap).setInteractive().setDepth(this.depth + 6);
    this.pintZone.on('pointerdown', () => { if (!this.state.over) this.onPintTap(); });

    // Empty-seat marker for absent mates
    this.seatMarker = pixelText(s, this.homeX, this.homeY, 'EMPTY\nSEAT', 'small', { color: C.dim })
      .setDepth(this.depth);

    this.bubble = null;
    this.bubbleTimer = 0;
    this.bubbleSticky = false;
  }

  spriteKey(state) { return `${this.id}_${state}`; }

  /** Swap body art, e.g. this.setLook('stinky') -> '<id>_stinky'. Falls back to the block. */
  setLook(state) {
    this.ownLook = state;
    this.applyLook();
  }

  /**
   * Shows ownLook, unless he's green / sick: then `<id>_green` / `<id>_sick` art if it exists,
   * else his own look tinted green (placeholder block goes green).
   */
  applyLook() {
    const sick = this.sickState;
    const hasArt = sick && hasSprite(this.scene, this.spriteKey(sick));
    this.body.setSpriteKey(this.spriteKey(hasArt ? sick : this.ownLook));
    this.body.setPlaceholderColor(sick ? CONFIG.sick.greenColor : this.cfg.color);
    this.body.setSpriteTint(sick && !hasArt ? CONFIG.sick.tint : null);
  }

  /** Move the body (and its tap zone, name, bubble) somewhere else, e.g. the door or another table. */
  moveBodyTo(x, y) {
    this.body.setPosition(x, y);
    this.nameTag.setPosition(x, this.bodyTop + 8);
    this.bodyZone.setPosition(x, y);
    if (this.bubble) this.positionBubble();
  }

  returnToSeat() { this.walk = null; this.moveBodyTo(this.homeX, this.homeY); }

  /**
   * Walk the body to (x, y) over `sec` game seconds, then call onDone. Driven by update(dt), not
   * tweens, so it pauses with the game and fast-sims correctly.
   */
  walkBodyTo(x, y, sec, onDone = null) {
    this.walk = { x0: this.body.x, y0: this.body.y, x, y, t: 0, sec: Math.max(sec, 0.01), onDone };
  }

  updateWalk(dt) {
    const w = this.walk;
    if (!w) return;
    w.t = Math.min(1, w.t + dt / w.sec);
    this.moveBodyTo(w.x0 + (w.x - w.x0) * w.t, w.y0 + (w.y - w.y0) * w.t);
    if (w.t >= 1) {
      this.walk = null;
      if (w.onDone) w.onDone();
    }
  }

  get bodyX() { return this.body.x; }
  get bodyY() { return this.body.y; }
  /** Top edge of the body box (heads, bubbles, coins, meters hang off this). */
  get bodyTop() { return this.body.y - (this.bodyH * this.body.scaleY) / 2; }
  /** Body box width as drawn (a module may shrink the body, e.g. Cameron across the room). */
  get bodyDrawW() { return this.bodyW * this.body.scaleX; }

  // ---------------------------------------------------------------- speech bubbles

  /** Show a speech bubble. sec = null keeps it until clearBubble(). */
  say(text, sec = L.bubble.sec) {
    this.clearBubble();
    this.bubble = pixelText(this.scene, 0, 0, text, 'small', {
      color: C.bubbleText,
      backgroundColor: C.bubble,
      padding: { x: 6, y: 6 },
      wordWrap: { width: Math.min(L.bubble.wrap, (this.seat.spacing ?? L.bubble.wrap) - 16) },
    }).setOrigin(0.5, 1).setDepth(100);
    this.bubbleSticky = sec == null;
    this.bubbleTimer = sec ?? 0;
    this.bubbleText = text;
    this.positionBubble();
    return this.bubble;
  }

  positionBubble() {
    if (!this.bubble) return;
    const w = this.bubble.width;
    const x = clamp(this.body.x, w / 2 + 4, CONFIG.display.width - w / 2 - 4);
    // Empty seat (e.g. Rossi's "there in 20"): sit it in the seat, clear of the table in front.
    this.bubble.setPosition(x, this.present ? this.bodyTop + L.bubble.dy : this.homeY + L.bubble.emptyDy);
  }

  clearBubble() {
    if (this.bubble) this.bubble.destroy();
    this.bubble = null;
    this.bubbleText = null;
    this.bubbleSticky = false;
  }

  // ---------------------------------------------------------------- state

  /** At the table and drinking (present and not away). */
  get atTable() { return this.present && !this.away; }
  get isEmpty() { return this.pint <= CONFIG.pints.emptyAt; }
  /** Empty pint left too long: drains group mood (PubScene sums these). */
  get isNeglected() { return this.atTable && this.isEmpty && this.emptyFor >= CONFIG.mood.emptyGraceSec; }

  /** Temporarily off the table (toilets, shop, wandering, barred). Pint stops draining. */
  setAway(away) {
    this.away = away;
    this.refresh();
  }

  /** Arrived (true) or gone / not here yet (false). absentText shows as a sticky bubble on the empty seat. */
  setPresent(present, absentText = null) {
    this.present = present;
    this.clearBubble();
    if (!present && absentText) this.say(absentText, null);
    this.refresh();
  }

  /** Fill the pint (called by PubScene after the kitty pays). */
  givePint(fromRound = false) {
    this.pint = 1;
    this.emptyFor = 0;
    this.pintsBought++;
    if (this.bubbleText && CONFIG.text.emptyPint.includes(this.bubbleText)) this.clearBubble();
    if (!fromRound) this.say(pick(CONFIG.text.thanks), 1.2);
    this.onPintBought(fromRound);
    this.refresh();
  }

  changeHappiness(delta) { this.happiness = clamp(this.happiness + delta, 0, 100); }

  /** Rate multiplier for anything that should get harder through the night. */
  get pressure() { return this.state.difficulty; }

  // ---------------------------------------------------------------- per-frame

  /** HOOK: subclasses override and call super.update(dt) first. dt in seconds. */
  update(dt) {
    if (this.bubble && !this.bubbleSticky) {
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0) this.clearBubble();
    }
    this.updateWalk(dt);
    const bevvyBefore = this.bevvy;
    if (this.atTable) this.updateDrinking(dt);
    this.updateSick(dt, this.bevvy - bevvyBefore);
    this.refresh();
  }

  updateDrinking(dt) {
    if (!this.isEmpty) {
      const rate = (this.cfg.drinkSpeed ?? 1) * this.drinkMult * this.state.difficulty * this.state.mult('drinkSpeed');
      const sip = Math.min(this.pint, (dt / CONFIG.pints.drainSec) * rate);
      this.pint -= sip;
      this.bevvy += sip * CONFIG.pints.bevvyPerPint * this.state.mult('bevvy');
      this.changeHappiness(CONFIG.happiness.drinkingPerSec * dt);
      if (this.isEmpty) {
        this.pint = 0;
        this.pintsDrunk++;
        this.emptyFor = 0;
      }
    } else {
      this.emptyFor += dt;
      this.changeHappiness(CONFIG.happiness.emptyPerSec * dt);
      if (this.isNeglected && !this.bubble) this.say(pick(CONFIG.text.emptyPint), null);
    }
  }

  // ---------------------------------------------------------------- sickness (every mate)
  // Risk rises with the bevvy he sips. Green = wobble + a tap sends him out for fresh air (this
  // overrides his own tap). Risk 1 = sick on himself: splat, mood hit, useless for a while.

  get sickRisk() { return this.drunk / CONFIG.sick.limit; }
  get freshAir() { return this.freshAirTimer > 0; }
  get useless() { return this.uselessTimer > 0; }
  /** Green and at the table: a tap now sends him outside. */
  get isGreen() { return this.atTable && !this.useless && this.sickRisk >= CONFIG.sick.greenAt; }

  updateSick(dt, sipped) {
    const k = CONFIG.sick;
    this.drunk += Math.max(0, sipped) * (this.cfg.sickProne ?? 1) * this.state.mult('sickRisk');
    if (this.freshAir) {
      this.freshAirTimer -= dt;
      if (this.freshAirTimer <= 0) this.backFromFreshAir();
    } else if (this.useless) {
      this.uselessTimer -= dt;
      if (this.uselessTimer <= 0) this.recoverFromSick();
    } else if (this.atTable) {
      this.drunk = Math.max(0, this.drunk - k.soberPerSec * dt);
      if (this.sickRisk >= 1) this.beSick();
      else if (this.isGreen) {
        this.greenBubbleTimer -= dt;
        if (this.greenBubbleTimer <= 0) {
          const near = this.neighbours().filter((m) => m.atTable);
          (near.length ? pick(near) : this).say(pick(k.text.green), 1.6);
          this.greenBubbleTimer = k.greenBubbleEverySec;
        }
      } else this.greenBubbleTimer = 0; // remark straight away next time he turns
    }
    this.body.setAngle(this.isGreen ? Math.sin(this.scene.time.now / 160) * k.wobbleDeg : 0);
    const sickState = this.useless ? 'sick' : this.isGreen ? 'green' : null;
    if (sickState !== this.sickState) {
      this.sickState = sickState;
      this.applyLook();
    }
    if (this.stain) this.stain.setVisible(this.present && this.useless);
  }

  sendForFreshAir() {
    const k = CONFIG.sick;
    this.freshAirTimer = k.freshAirSec;
    this.setAway(true);
    sfx.play('tap');
    this.say(pick(k.text.freshAir), k.freshAirSec);
  }

  backFromFreshAir() {
    this.freshAirTimer = 0;
    this.drunk = Math.max(0, this.drunk - CONFIG.sick.freshAirSobers);
    this.setAway(false);
    this.say(pick(CONFIG.sick.text.back), 1.4);
  }

  beSick() {
    const k = CONFIG.sick;
    this.sickCount++;
    this.uselessTimer = k.uselessSec;
    this.drunk = k.limit * k.resetTo;
    this.awayAlpha = 1; // stays in his seat, covered in it
    this.setAway(true);
    this.clearBubble();
    sfx.play('splash');
    this.state.changeMood(k.moodPenalty);
    this.scene.cameras.main.shake(250, 0.008);
    burst(this.scene, this.homeX, this.homeY - 8, { colors: [k.splatColor, 0xc8e86a, 0x6fae3a], count: 16, radius: 50, size: 7, duration: 800 });
    this.scene.floatText?.(this.homeX, this.homeY - 50, k.text.sickFloat, '#8fd14f');
    if (!this.stain) this.stain = this.scene.add.graphics().setDepth(this.depth + 2);
    const g = this.stain.clear();
    g.fillStyle(k.splatColor, 0.9);
    for (const [x, y, r] of [[0, 4, 10], [-12, 14, 7], [10, 16, 8], [-4, 24, 6], [14, 2, 5], [-16, 0, 4]]) {
      g.fillCircle(this.homeX + x, this.homeY + y, r);
    }
    for (const m of this.neighbours().filter((n) => n.atTable)) m.say(pick(k.text.react), 2);
  }

  recoverFromSick() {
    this.uselessTimer = 0;
    this.awayAlpha = 0.3;
    this.setAway(false);
    this.say(pick(CONFIG.sick.text.recovered), 1.6);
  }

  /** Body tap router: being sick / green beats the mate's own tap action. */
  handleBodyTap() {
    if (this.state.over) return;
    if (this.present && this.useless) return this.say(pick(CONFIG.sick.text.notNow), 1.2);
    if (this.isGreen) return this.sendForFreshAir();
    this.onTap();
  }

  /** Redraw pint level, happiness bar, visibility. Cheap; called every frame. */
  refresh() {
    const here = this.present;
    const dim = this.away ? this.awayAlpha : 1;
    this.body.setVisible(here).setAlpha(dim);
    this.nameTag.setVisible(here && !this.state.has('noNames')).setAlpha(dim);
    this.seatMarker.setVisible(!here);
    for (const o of [this.glass, this.beer, this.foam, this.happyBg, this.happyFill]) o.setVisible(here);

    this.beer.scaleY = this.pint;
    this.foam.setVisible(here && this.pint > 0.03);
    this.foam.y = this.beer.y - this.beerMaxH * this.pint;
    this.glass.setAlpha(this.isNeglected ? 0.6 + 0.4 * Math.abs(Math.sin(this.scene.time.now / 150)) : 1);

    this.happyFill.scaleX = this.happiness / 100;
    this.happyFill.fillColor = this.happiness > 60 ? C.good : this.happiness > 30 ? C.warn : C.bad;
  }

  // ---------------------------------------------------------------- hooks

  /** HOOK: tap on the mate's body. Default: buy him a pint if he's dry. */
  onTap() {
    if (this.atTable && this.isEmpty) this.scene.buyPint(this);
  }

  /** HOOK: tap on the pint glass. Default: buy a pint if it's empty. */
  onPintTap() {
    if (this.atTable && this.isEmpty) this.scene.buyPint(this);
  }

  /**
   * HOOK: one-time intro (src/intro.js) fakes a look for its step while the game is paused.
   * kind: 'empty' (dry pint) | 'green' (about to boak) | 'self' (the module's own thing).
   * on = false puts everything back. Override for 'self' and call super for the rest.
   */
  introDemo(kind, on) {
    if (kind === 'empty') {
      if (on) this.demoPint = this.pint;
      this.pint = on ? 0 : this.demoPint ?? 1;
      this.refresh();
      this.glass.setAlpha(1);
    } else if (kind === 'green') {
      this.sickState = on ? 'green' : null;
      this.applyLook();
      this.body.setAngle(on ? CONFIG.sick.wobbleDeg : 0);
    }
  }

  /** HOOK: called after he gets a fresh pint (single or round). */
  onPintBought(fromRound) {}

  // ---------------------------------------------------------------- crawl carry-over

  /**
   * HOOK: what this mate takes to the next pub (plain, JSON-safe: it's saved to localStorage).
   * Counters carry too, so getStats() at the end of the crawl is the whole night's total.
   * Subclasses return { ...super.getCarry(), <own fields> }. `withUs: false` = not walking with
   * the group (the walk screen leaves him out).
   */
  getCarry() {
    return {
      withUs: true,
      happiness: this.happiness,
      bevvy: this.bevvy,
      drunk: this.drunk,
      pintsDrunk: this.pintsDrunk,
      pintsBought: this.pintsBought,
      sickCount: this.sickCount,
    };
  }

  /**
   * HOOK: start of a new pub (not pub 1), right after construction, with the object getCarry()
   * returned at the end of the last one. Default: copies back every key that is a field on this
   * mate, then the walk sobers him up a bit. Override (call super) to react, e.g. Rossi going home.
   */
  applyCarry(carry) {
    for (const [k, v] of Object.entries(carry || {})) if (k in this && typeof v !== 'object') this[k] = v;
    this.drunk = Math.max(0, this.drunk - CONFIG.crawl.walkSobers);
    this.refresh();
  }

  /** Mates in the same row directly left/right (for e.g. Nick's stink hitting his neighbours). */
  neighbours() {
    return this.scene.mates.filter(
      (m) => m !== this && m.seat.row === this.seat.row && Math.abs(m.seat.col - this.seat.col) === 1,
    );
  }

  /**
   * HOOK: end-screen stats. Return [{ key, label, value }]. Subclasses append to super.getStats().
   */
  getStats() {
    return [
      { key: 'pints', label: 'Pints', value: this.pintsDrunk },
      { key: 'sick', label: CONFIG.sick.text.stat, value: this.sickCount },
    ];
  }

  /**
   * HOOK: banter titles earned this round, given this mate's getStats() output and the shared state.
   * Return [{ title, line, priority }]; the end screen shows the highest priority ones.
   * Subclasses start from super.getTitles(stats, state) (shared Splash Zone title).
   */
  getTitles(stats, state) {
    const t = CONFIG.sick.title;
    const sick = stats.find((s) => s.key === 'sick')?.value ?? 0;
    if (sick < t.minSick) return [];
    const fill = (str) => str.replaceAll('{name}', this.name).replaceAll('{n}', String(sick));
    return [{ title: fill(t.title), line: fill(t.line), priority: t.priority }];
  }

  destroy() {
    this.clearBubble();
    if (this.stain) this.stain.destroy();
    for (const o of [this.body, this.nameTag, this.glass, this.beer, this.foam, this.happyBg, this.happyFill,
      this.bodyZone, this.pintZone, this.seatMarker]) o.destroy();
  }
}
