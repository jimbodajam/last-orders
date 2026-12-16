// Shared game state for one pub: kitty, group mood, clock, difficulty, active modifiers, stats.
// Mates read difficulty and modifiers from here, so pub rules / results / pizza buffs are
// composable modifiers (mult(key)) and flags (has(flag)) instead of special cases.
// On a crawl, kitty / mood / stats come in from the crawl save (src/crawl.js) and the clock and
// difficulty ramp run over the whole night, not just this pub.
import { CONFIG } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Minutes since midnight -> "5:00PM" / "12:45AM" (5-minute steps, like a pub clock). */
export function clockText(min) {
  const total = Math.floor(min / 5) * 5;
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')}${h24 < 12 ? 'AM' : 'PM'}`;
}

/** Clock (minutes) at a point in the night: pub index + progress through that pub (0..1). */
export function nightClockMin(pubIndex, pubProgress = 0) {
  const { clockStartMin, clockEndMin } = CONFIG.round;
  return clockStartMin + (clockEndMin - clockStartMin) * clamp((pubIndex + pubProgress) / CONFIG.pubs.length, 0, 1);
}

/** Rule objects for a pub (ids looked up in CONFIG.rules; unknown ids skipped). */
export function pubRules(pub) {
  return (pub?.rules || []).map((id) => CONFIG.rules[id] && { id, ...CONFIG.rules[id] }).filter(Boolean);
}

export class GameState {
  /**
   * @param {object} opts
   * @param {object} [opts.pub]       entry from CONFIG.pubs (defaults to the first)
   * @param {number} [opts.pubIndex]  its place in the crawl (0-based)
   * @param {string} [opts.resultId]  key of CONFIG.results (defaults to CONFIG.results.default)
   * @param {object} [opts.crawl]     crawl save (src/crawl.js): kitty / mood / stats carried in
   */
  constructor({ pub = CONFIG.pubs[0], pubIndex = 0, resultId = CONFIG.results.default, crawl = null } = {}) {
    this.pub = pub;
    this.pubIndex = pubIndex;
    this.pubCount = CONFIG.pubs.length;
    this.durationSec = pub.durationSec ?? CONFIG.round.durationSec;
    this.elapsed = 0; // real seconds into this pub
    this.kitty = crawl?.kitty ?? CONFIG.kitty.start;
    this.over = false;
    this.outcome = null; // 'closing' | 'mood'

    // Modifiers: plain objects { id, <multKey>: number, ... }. Result and pub rules are pushed here.
    this.modifiers = [];
    const result = CONFIG.results[resultId];
    if (result) this.addModifier(result);
    this.rules = pubRules(pub);
    this.flags = new Set();
    for (const rule of this.rules) {
      if (rule.modifier) this.addModifier({ id: `rule_${rule.id}`, ...rule.modifier });
      for (const f of rule.flags || []) this.flags.add(f);
    }
    this.difficulty = this.rampAt(this.progress);

    this.mood = clamp(crawl?.mood ?? result?.moodStart ?? CONFIG.mood.start, 0, CONFIG.mood.max);
    this.stats = { kittySpent: 0, kittyCollected: 0, pintsBought: 0, roundsBought: 0, coinsMissed: 0, ...crawl?.stats };
  }

  addModifier(mod) { this.modifiers.push(mod); }
  removeModifier(id) { this.modifiers = this.modifiers.filter((m) => m.id !== id); }
  hasModifier(id) { return this.modifiers.some((m) => m.id === id); }
  /** A pub-rule flag is on (e.g. 'noNames', 'roundsOnly'): see CONFIG.rules. */
  has(flag) { return this.flags.has(flag); }

  /** Product of every active modifier's value for `key` (1 if none set it). */
  mult(key) {
    let m = 1;
    for (const mod of this.modifiers) if (typeof mod[key] === 'number') m *= mod[key];
    return m;
  }

  /** 0..1 progress through this pub. */
  get pubProgress() { return clamp(this.elapsed / this.durationSec, 0, 1); }
  /** 0..1 progress through the whole night (the crawl). Drives the clock and the difficulty ramp. */
  get progress() { return clamp((this.pubIndex + this.pubProgress) / this.pubCount, 0, 1); }
  get timeLeft() { return Math.max(0, this.durationSec - this.elapsed); }
  get isLastPub() { return this.pubIndex >= this.pubCount - 1; }

  /** In-game clock, minutes since midnight. */
  get clockMin() { return nightClockMin(this.pubIndex, this.pubProgress); }
  get clockText() { return clockText(this.clockMin); }

  rampAt(p) {
    const { start, end, curve } = CONFIG.ramp;
    return start + (end - start) * Math.pow(p, curve);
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

  /** Advance the clock and difficulty. Returns the outcome string the frame the pub ends. */
  update(dt) {
    if (this.over) return null;
    this.elapsed += dt;
    this.difficulty = this.rampAt(this.progress);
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
