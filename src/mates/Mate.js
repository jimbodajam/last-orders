// Shared base for every mate: seat, pint (visibly draining), happiness, bevvy, sprite, big tap
// areas, speech bubbles, away/absent state. A mate module (src/mates/<id>.js) extends this and adds
// only its own meter + tap behaviour, overriding the hooks marked HOOK below.
import { CONFIG } from '../config.js';
import { spriteOrPlaceholder } from '../sprites.js';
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

    this.depth = 10 + seat.row * 10;
    this.homeX = seat.x;
    this.homeY = seat.y + L.mate.offsetY;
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
      w: L.mate.w,
      h: L.mate.h,
      color: this.cfg.color,
      label: '',
    }).setDepth(this.depth);
    this.nameTag = pixelText(s, this.homeX, this.homeY - L.mate.h / 2 + 8, this.name.toUpperCase(), 'small', {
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
    this.beerMaxH = L.pint.h - 6;
    this.beer = s.add.rectangle(px, py + L.pint.h / 2 - 3, L.pint.w - 6, this.beerMaxH, C.beer)
      .setOrigin(0.5, 1).setDepth(this.depth + 4);
    this.foam = s.add.rectangle(px, 0, L.pint.w - 6, 4, C.foam).setOrigin(0.5, 1).setDepth(this.depth + 4);

    // Happiness bar under the table edge
    const hb = L.happinessBar;
    this.happyBg = s.add.rectangle(x, y + hb.offsetY, hb.w, hb.h, 0x000000).setDepth(this.depth + 3);
    this.happyFill = s.add.rectangle(x - hb.w / 2 + 1, y + hb.offsetY, hb.w - 2, hb.h - 2, C.good)
      .setOrigin(0, 0.5).setDepth(this.depth + 4);

    // Tap zones (never smaller than minTap). Body -> onTap(); pint -> onPintTap().
    this.bodyZone = s.add.zone(this.homeX, this.homeY, Math.max(L.mate.w + 16, tap), Math.max(L.mate.h - 8, tap))
      .setInteractive().setDepth(this.depth + 5);
    this.bodyZone.on('pointerdown', () => { if (!this.state.over) this.onTap(); });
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
  setLook(state) { this.body.setSpriteKey(this.spriteKey(state)); }

  /** Move the body (and its tap zone, name, bubble) somewhere else, e.g. the door or another table. */
  moveBodyTo(x, y) {
    this.body.setPosition(x, y);
    this.nameTag.setPosition(x, y - L.mate.h / 2 + 8);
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
    this.bubble.setPosition(x, this.body.y + L.bubble.offsetY + L.mate.h / 2);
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
    if (!this.atTable) { this.refresh(); return; }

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
    this.refresh();
  }

  /** Redraw pint level, happiness bar, visibility. Cheap; called every frame. */
  refresh() {
    const here = this.present;
    const dim = this.away ? this.awayAlpha : 1;
    this.body.setVisible(here).setAlpha(dim);
    this.nameTag.setVisible(here).setAlpha(dim);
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

  /** HOOK: called after he gets a fresh pint (single or round). */
  onPintBought(fromRound) {}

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
    return [{ key: 'pints', label: 'Pints', value: this.pintsDrunk }];
  }

  /**
   * HOOK: banter titles earned this round, given this mate's getStats() output and the shared state.
   * Return [{ title, line, priority }]; the end screen shows the highest priority ones.
   */
  getTitles(stats, state) {
    return [];
  }

  destroy() {
    this.clearBubble();
    for (const o of [this.body, this.nameTag, this.glass, this.beer, this.foam, this.happyBg, this.happyFill,
      this.bodyZone, this.pintZone, this.seatMarker]) o.destroy();
  }
}
