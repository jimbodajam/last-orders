// Shared game state: kitty, group mood, clock, difficulty, active modifiers, round stats.
// Mates read difficulty and modifiers from here, so pub rules / results / pizza buffs can be
// composable modifiers instead of special cases.
import { CONFIG } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class GameState {
  /**
   * @param {object} opts
   * @param {object} [opts.pub]       entry from CONFIG.pubs (defaults to the first)
   * @param {string} [opts.resultId]  key of CONFIG.results (defaults to CONFIG.results.default)
   */
  constructor({ pub = CONFIG.pubs[0], resultId = CONFIG.results.default } = {}) {
    this.pub = pub;
    this.durationSec = pub.durationSec ?? CONFIG.round.durationSec;
    this.elapsed = 0; // real seconds into this pub
    this.kitty = CONFIG.kitty.start;
    this.difficulty = CONFIG.ramp.start;
    this.over = false;
    this.outcome = null; // 'closing' | 'mood'

    // Modifiers: plain objects { id, <multKey>: number, ... }. Pub rules get pushed here too (phase 2).
    this.modifiers = [];
    const result = CONFIG.results[resultId];
    if (result) this.addModifier(result);
    for (const rule of pub.rules || []) this.addModifier(rule);

    this.mood = clamp(result?.moodStart ?? CONFIG.mood.start, 0, CONFIG.mood.max);
    this.stats = { kittySpent: 0, kittyCollected: 0, pintsBought: 0, roundsBought: 0, coinsMissed: 0 };
  }

  addModifier(mod) { this.modifiers.push(mod); }
  removeModifier(id) { this.modifiers = this.modifiers.filter((m) => m.id !== id); }
  hasModifier(id) { return this.modifiers.some((m) => m.id === id); }

  /** Product of every active modifier's value for `key` (1 if none set it). */
  mult(key) {
    let m = 1;
    for (const mod of this.modifiers) if (typeof mod[key] === 'number') m *= mod[key];
    return m;
  }

  /** 0..1 progress through the pub. */
  get progress() { return clamp(this.elapsed / this.durationSec, 0, 1); }
  get timeLeft() { return Math.max(0, this.durationSec - this.elapsed); }

  /** In-game clock, minutes since midnight. */
  get clockMin() {
    const { clockStartMin, clockEndMin } = CONFIG.round;
    return clockStartMin + (clockEndMin - clockStartMin) * this.progress;
  }

  /** e.g. "5:00PM", "12:45AM". Ticks in 5-minute steps so it reads like a pub clock. */
  get clockText() {
    const total = Math.floor(this.clockMin / 5) * 5;
    const h24 = Math.floor(total / 60) % 24;
    const m = total % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')}${h24 < 12 ? 'AM' : 'PM'}`;
  }

  get pintPrice() { return CONFIG.kitty.pintPrice * this.mult('drinkPrice'); }
  roundPrice(count) { return Math.round(this.pintPrice * count * (1 - CONFIG.kitty.roundDiscount) * 100) / 100; }
  canAfford(amount) { return this.kitty >= amount - 1e-6; }
  get skint() { return !this.canAfford(this.pintPrice); }

  spend(amount) {
    if (!this.canAfford(amount)) return false;
    this.kitty -= amount;
    this.stats.kittySpent += amount;
    return true;
  }

  addKitty(amount) {
    this.kitty += amount;
    this.stats.kittyCollected += amount;
  }

  changeMood(delta) {
    if (this.over) return;
    this.mood = clamp(this.mood + delta, 0, CONFIG.mood.max);
  }

  /** Advance the clock and difficulty. Returns the outcome string the frame the round ends. */
  update(dt) {
    if (this.over) return null;
    this.elapsed += dt;
    const { start, end, curve } = CONFIG.ramp;
    this.difficulty = start + (end - start) * Math.pow(this.progress, curve);
    if (this.mood <= 0) return this.finish('mood');
    if (this.elapsed >= this.durationSec) return this.finish('closing');
    return null;
  }

  finish(outcome) {
    this.over = true;
    this.outcome = outcome;
    return outcome;
  }
}
