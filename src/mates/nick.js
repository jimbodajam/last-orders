// Nick: the stink. Stink meter rises (faster through the night), green stink lines grow above him.
// High stink: neighbours lose happiness ("Christ, Nick") and mood drains. Maxed: big mood hit.
// Tap him to send him for a wash: away a few seconds (pint paused), back with a sparkle, stink reset.
import Mate from './Mate.js';
import { CONFIG } from '../config.js';
import { pick } from '../ui.js';
import { sfx } from '../sfx.js';
import { sparkle } from '../fx.js';

export default class Nick extends Mate {
  constructor(scene, cfg, seat, state) {
    super(scene, cfg, seat, state);
    this.stink = cfg.stink.start;
    this.washes = 0;
    this.maxedCount = 0;
    this.maxed = false;
    this.washTimer = 0;
    this.cleanTimer = 0;
    this.complainTimer = 0;
    this.look = 'idle';
    this.lines = scene.add.graphics().setDepth(this.depth + 2);
  }

  get washing() { return this.washTimer > 0; }

  update(dt) {
    super.update(dt);
    const k = this.cfg.stink;

    if (this.washing) {
      this.washTimer -= dt;
      if (this.washTimer <= 0) this.finishWash();
    } else if (this.atTable) {
      this.stink = Math.min(k.max, this.stink + k.risePerSec * this.pressure * this.state.mult('stink') * dt);
      if (this.cleanTimer > 0) this.cleanTimer -= dt;

      if (this.stink >= k.high) {
        const near = this.neighbours().filter((m) => m.atTable);
        for (const m of near) m.changeHappiness(k.neighbourHappinessPerSec * dt);
        this.state.changeMood(k.moodPerSecHigh * dt);
        this.complainTimer -= dt;
        if (this.complainTimer <= 0 && near.length) {
          pick(near).say(pick(this.cfg.text.complain), 1.6);
          this.complainTimer = k.complainEverySec;
        }
      }
      if (!this.maxed && this.stink >= k.max) this.maxOut();
      if (this.maxed) this.state.changeMood(k.moodPerSecMaxed * dt);
    }

    this.setLookOnce(this.cleanTimer > 0 ? 'clean' : this.stink >= k.high ? 'stinky' : 'idle');
    this.drawLines();
  }

  setLookOnce(look) {
    if (look === this.look) return;
    this.look = look;
    this.setLook(look);
  }

  maxOut() {
    const k = this.cfg.stink;
    this.maxed = true;
    this.maxedCount++;
    this.state.changeMood(k.maxedMoodPenalty);
    this.scene.floatText?.(this.bodyX, this.bodyY - 40, this.cfg.text.maxedFloat, '#7fe04a');
    this.scene.cameras.main.shake(200, 0.006);
    for (const m of this.neighbours().filter((n) => n.atTable)) m.say(pick(this.cfg.text.maxed), 2);
  }

  /** Green wavy lines above his head, more / taller / thicker as the stink rises. */
  drawLines() {
    const g = this.lines;
    const k = this.cfg.stink;
    g.clear();
    if (!this.atTable || this.stink < k.linesFrom) return;
    const f = (this.stink - k.linesFrom) / (k.max - k.linesFrom);
    const n = 1 + Math.round(f * 2);
    const h = (10 + 34 * f) * this.size;
    const amp = 2 + 4 * f;
    const t = this.scene.time.now / 180;
    const top = this.bodyTop + this.cfg.stink.linesDy * this.size; // from the top of his head, upwards
    g.lineStyle(2 + Math.round(f * 2), k.lineColor, 0.45 + 0.5 * f);
    for (let i = 0; i < n; i++) {
      const x0 = this.bodyX + (i - (n - 1) / 2) * 18 * this.size;
      g.beginPath();
      for (let s = 0; s <= 8; s++) {
        const y = top - (h * s) / 8;
        const x = x0 + Math.sin(t + s * 0.9 + i * 2) * amp;
        if (s === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
  }

  /** Intro: show him at full hum (lines + stinky look) while the step is up. */
  introDemo(kind, on) {
    if (kind !== 'self') return super.introDemo(kind, on);
    if (on) this.demoStink = this.stink;
    this.stink = on ? this.cfg.stink.high + 10 : this.demoStink ?? this.cfg.stink.start;
    this.setLookOnce(on ? 'stinky' : 'idle');
    this.drawLines();
  }

  onTap() {
    if (!this.atTable) return;
    if (this.stink >= this.cfg.stink.washMin && this.state.has('noWash')) {
      // Toilets condemned (the Tynie): no wash for him. Still buys a pint if he's dry.
      if (this.isEmpty) return super.onTap();
      sfx.play('tap');
      return this.say(pick(this.cfg.text.noWash), 1.6);
    }
    if (this.stink >= this.cfg.stink.washMin) return this.sendToWash();
    if (this.isEmpty) return super.onTap();
    this.say(pick(this.cfg.text.fresh), 1.2);
  }

  sendToWash() {
    this.washTimer = this.cfg.stink.washSec;
    this.setAway(true);
    sfx.play('tap');
    this.say(pick(this.cfg.text.offToWash), this.cfg.stink.washSec);
  }

  finishWash() {
    this.washTimer = 0;
    this.stink = 0;
    this.maxed = false;
    this.washes++;
    this.cleanTimer = this.cfg.stink.cleanLookSec;
    this.setAway(false);
    sparkle(this.scene, this.bodyX, this.bodyY);
    sfx.play('coin');
    this.say(pick(this.cfg.text.back), 1.6);
  }

  getCarry() {
    return { ...super.getCarry(), stink: this.stink, washes: this.washes, maxedCount: this.maxedCount };
  }

  applyCarry(carry) {
    super.applyCarry(carry);
    this.maxed = this.stink >= this.cfg.stink.max; // still humming from the last pub: no second penalty
  }

  getStats() {
    const t = this.cfg.text;
    return [
      ...super.getStats(),
      { key: 'washes', label: t.statWashes, value: this.washes },
      { key: 'stinkMaxed', label: t.statMaxed, value: this.maxedCount },
    ];
  }

  getTitles(stats, state) {
    const v = Object.fromEntries(stats.map((s) => [s.key, s.value]));
    const T = this.cfg.titles;
    const out = [];
    const shared = super.getTitles(stats, state);
    if (v.washes >= T.valet.minWashes) out.push(T.valet);
    if (v.stinkMaxed >= T.noseBlind.minMaxed) out.push(T.noseBlind);
    return [...shared, ...out.map(({ title, line, priority }) => ({ title, line, priority }))];
  }

  destroy() {
    this.lines.destroy();
    super.destroy();
  }
}
