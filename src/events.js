// Random events (CONFIG.events): Hibs fans walk in, jukebox banger, and the last orders bell.
// Data-driven: an event can push a modifier for its duration, bump mood, and show a banner/ticker.
// Pub rules tune it via modifiers: mult('eventGap') scales the gaps, mult('weight_<id>') the odds;
// the bell rings only in a pub with the 'lastOrdersBell' flag. With nothing on, the ticker shows
// the pub's rule.
import Phaser from 'phaser';
import { CONFIG } from './config.js';
import { sfx } from './sfx.js';
import { pick } from './ui.js';

export class EventDirector {
  /** @param {PubScene} scene  needs state, mates, showBanner(text, ms), setTicker(text, color) */
  constructor(scene) {
    this.scene = scene;
    this.state = scene.state;
    const E = CONFIG.events;
    this.next = E.firstAfterSec * this.state.mult('eventGap');
    this.active = null; // { def, left }
    this.lastOrders = false; // bell rung
    this.lastRoundBought = false;
  }

  update(dt) {
    const E = CONFIG.events;
    const s = this.state;

    if (this.active) {
      const a = this.active;
      a.left -= dt;
      if (a.def.moodPerSec) s.changeMood(a.def.moodPerSec * dt);
      if (a.left <= 0) this.end();
    } else if (E.enabled && s.timeLeft > E.quietEndSec) {
      this.next -= dt * s.difficulty;
      if (this.next <= 0) {
        this.start(this.pickEvent());
        this.next = Phaser.Math.FloatBetween(E.gapMinSec, E.gapMaxSec) * s.mult('eventGap');
      }
    }

    if (!this.lastOrders && s.has('lastOrdersBell') && s.timeLeft <= E.lastOrders.secLeft) this.ringBell();
    this.updateTicker();
  }

  pickEvent() {
    const list = CONFIG.events.list;
    const w = (e) => (e.weight ?? 1) * this.state.mult(`weight_${e.id}`);
    let r = Math.random() * list.reduce((t, e) => t + w(e), 0);
    for (const e of list) if ((r -= w(e)) <= 0) return e;
    return list[list.length - 1];
  }

  start(def) {
    if (!def) return;
    this.active = { def, left: def.durationSec };
    if (def.modifier) this.state.addModifier({ id: `event_${def.id}`, ...def.modifier });
    if (def.moodBoost) this.state.changeMood(def.moodBoost);
    if (def.sfx) sfx.play(def.sfx);
    if (def.banner) this.scene.showBanner(def.banner, 1800);
    const who = this.scene.mates.filter((m) => m.atTable && !m.bubble);
    if (def.say && who.length) pick(who).say(pick(def.say), 2);
    this.state.stats.events = (this.state.stats.events ?? 0) + 1;
  }

  end() {
    const def = this.active.def;
    if (def.modifier) this.state.removeModifier(`event_${def.id}`);
    this.active = null;
  }

  ringBell() {
    this.lastOrders = true;
    if (this.active) this.end();
    sfx.play('bell');
    this.scene.showBanner(CONFIG.events.lastOrders.banner, 2200);
  }

  /** PubScene.buyRound calls this after a round: the first one after the bell gets the bonus. */
  onRound() {
    if (!this.lastOrders || this.lastRoundBought) return null;
    this.lastRoundBought = true;
    this.state.stats.lastRound = true;
    this.state.changeMood(CONFIG.events.lastOrders.bonusMood);
    return CONFIG.events.lastOrders.bonusText;
  }

  updateTicker() {
    const LO = CONFIG.events.lastOrders;
    if (this.lastOrders && !this.lastRoundBought) {
      const on = Math.floor(this.scene.time.now / 300) % 2 === 0;
      return this.scene.setTicker(LO.ticker, on ? LO.tickerColor : '#ffffff');
    }
    if (this.active?.def.ticker) {
      const d = this.active.def;
      return this.scene.setTicker(`${d.ticker} ${Math.ceil(this.active.left)}s`, d.tickerColor);
    }
    this.scene.setTicker(this.scene.ruleTicker ?? '', CONFIG.display.colors.dim);
  }
}
