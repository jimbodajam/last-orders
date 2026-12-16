// Hammy: cigs & sick. A fag packet counts down; at zero he's agitated until you tap him to go to
// the shop. Every pint he drinks raises his sick risk: high = green + wobbling and a water glass
// appears (tap it to sober him up a bit); too far = sick on himself, mood hit, useless for a while.
import Mate from './Mate.js';
import { pick, pixelText } from '../ui.js';
import { sfx } from '../sfx.js';
import { spriteOrPlaceholder } from '../sprites.js';
import { burst } from '../fx.js';
import { CONFIG } from '../config.js';

const L = CONFIG.layout;

export default class Hammy extends Mate {
  constructor(scene, cfg, seat, state) {
    super(scene, cfg, seat, state);
    const c = cfg.cigs;
    const w = cfg.sick.water;
    this.cigs = c.packSize;
    this.drunk = 0; // pints of un-watered bevvy (sick risk = drunk / limit)
    this.lastBevvy = 0;
    this.shopTimer = 0;
    this.uselessTimer = 0;
    this.waterCooldown = 0;
    this.nagTimer = 0;
    this.sickCount = 0;
    this.shopRuns = 0;
    this.waters = 0;
    this.look = 'idle';

    this.icon = spriteOrPlaceholder(scene, 0, 0, 'cig_pack', { w: c.icon.w, h: c.icon.h, color: c.icon.color, label: '' })
      .setDepth(this.depth + 2);
    for (const o of this.icon.list || []) if (o.type === 'Text') o.setVisible(false);
    this.cigText = pixelText(scene, 0, 0, '', 'small', { color: '#ffffff', stroke: '#000', strokeThickness: 3 })
      .setDepth(this.depth + 2);

    const wx = seat.x + w.dx;
    const wy = seat.y + w.dy;
    this.water = spriteOrPlaceholder(scene, wx, wy, 'water', { w: w.w, h: w.h, color: w.color, label: '' })
      .setDepth(this.depth + 3).setVisible(false);
    for (const o of this.water.list || []) if (o.type === 'Text') o.setVisible(false);
    // Above the pint zone so an overlapping tap hits the water while it's showing.
    this.waterZone = scene.add.zone(wx, wy, w.tap, w.tap).setDepth(this.depth + 7);
    this.waterZone.on('pointerdown', () => { if (!this.state.over) this.drinkWater(); });

    this.stain = scene.add.graphics().setDepth(this.depth + 2).setVisible(false);
  }

  get risk() { return this.drunk / (this.cfg.sick.limit); }
  get atShop() { return this.shopTimer > 0; }
  get useless() { return this.uselessTimer > 0; }
  get showWater() {
    return this.atTable && !this.useless && this.waterCooldown <= 0 && this.risk >= this.cfg.sick.waterAt;
  }

  update(dt) {
    const before = this.bevvy;
    super.update(dt);
    const c = this.cfg.cigs;
    const k = this.cfg.sick;
    this.drunk += Math.max(0, this.bevvy - before) * this.state.mult('sickRisk');
    if (this.waterCooldown > 0) this.waterCooldown -= dt;

    if (this.atShop) {
      this.shopTimer -= dt;
      if (this.shopTimer <= 0) this.backFromShop();
    } else if (this.useless) {
      this.uselessTimer -= dt;
      if (this.uselessTimer <= 0) this.recover();
    } else if (this.atTable) {
      this.cigs = Math.max(0, this.cigs - c.perSec * this.pressure * this.state.mult('cigBurn') * dt);
      if (this.cigs <= 0) {
        this.changeHappiness(c.happinessPerSecOut * dt);
        this.state.changeMood(c.moodPerSecOut * dt);
        this.nagTimer -= dt;
        if (this.nagTimer <= 0) {
          this.say(pick(this.cfg.text.needFag), 2);
          this.nagTimer = c.nagEverySec;
        }
      }
      this.drunk = Math.max(0, this.drunk - k.soberPerSec * dt);
      if (this.risk >= 1) this.beSick();
    }
    this.drawExtras();
  }

  drawExtras() {
    const c = this.cfg.cigs;
    const k = this.cfg.sick;
    const here = this.present;
    const t = this.scene.time.now;

    // Fag packet + count by his shoulder; flashes red when he's out.
    const ix = this.homeX + c.icon.dx;
    const iy = this.homeY + c.icon.dy;
    this.icon.setPosition(ix, iy).setVisible(here && !this.atShop);
    const out = this.cigs <= 0;
    this.icon.setAlpha(out ? (Math.floor(t / 200) % 2 ? 0.3 : 1) : 1);
    this.cigText.setPosition(ix, iy + c.icon.h / 2 + 8).setVisible(here && !this.atShop)
      .setText(String(Math.ceil(this.cigs))).setColor(this.cigs <= c.shopAt ? '#ff3b2e' : '#ffffff');

    // Wobble when green, twitch when gasping for a fag.
    let angle = 0;
    let dx = 0;
    if (this.atTable && !this.useless && this.risk >= k.greenAt) angle = Math.sin(t / 160) * k.wobbleDeg;
    if (this.atTable && out) dx = Math.floor(t / 60) % 2 ? 2 : -2;
    this.body.setAngle(angle);
    this.body.x = this.homeX + dx;

    const show = this.showWater;
    this.water.setVisible(show);
    if (show) this.water.y = this.homeY - L.mate.offsetY + k.water.dy + Math.sin(t / 200) * 2;
    if (show !== this.waterOn) {
      this.waterOn = show;
      if (show) this.waterZone.setInteractive();
      else this.waterZone.disableInteractive();
    }

    this.stain.setVisible(here && this.useless);
    this.setLookOnce(this.useless ? 'sick' : this.risk >= k.greenAt ? 'green' : 'idle');
  }

  setLookOnce(look) {
    if (look === this.look) return;
    this.look = look;
    this.setLook(look);
    // Placeholder block goes green too, so it reads without art.
    this.body.setPlaceholderColor(look === 'idle' ? this.cfg.color : this.cfg.sick.greenColor);
  }

  onTap() {
    if (!this.present || this.atShop) return;
    if (this.useless) return this.say(pick(this.cfg.text.notNow), 1.2);
    if (this.cigs <= this.cfg.cigs.shopAt) return this.goToShop();
    super.onTap();
  }

  goToShop() {
    this.shopTimer = this.cfg.cigs.shopSec;
    this.setAway(true);
    sfx.play('tap');
    this.say(pick(this.cfg.text.offToShop), this.cfg.cigs.shopSec);
  }

  backFromShop() {
    this.shopTimer = 0;
    this.cigs = this.cfg.cigs.packSize;
    this.shopRuns++;
    this.nagTimer = 0;
    this.setAway(false);
    sfx.play('till');
    this.say(pick(this.cfg.text.backFromShop), 1.6);
  }

  drinkWater() {
    if (!this.showWater) return;
    const k = this.cfg.sick;
    this.drunk = Math.max(0, this.drunk - k.waterSobers);
    this.waterCooldown = k.waterCooldownSec;
    this.waters++;
    sfx.play('pour');
    this.scene.floatText?.(this.water.x, this.water.y - 20, this.cfg.text.waterFloat, '#9fd8ff');
    this.say(pick(this.cfg.text.water), 1.2);
  }

  beSick() {
    const k = this.cfg.sick;
    this.sickCount++;
    this.clearBubble();
    this.uselessTimer = k.uselessSec;
    this.drunk = k.limit * k.resetTo;
    this.awayAlpha = 1; // stays in his seat, covered in it
    this.setAway(true);
    sfx.play('splash');
    this.state.changeMood(k.moodPenalty);
    this.scene.cameras.main.shake(250, 0.008);
    burst(this.scene, this.homeX, this.homeY - 8, { colors: [k.splatColor, 0xc8e86a, 0x6fae3a], count: 16, radius: 50, size: 7, duration: 800 });
    this.scene.floatText?.(this.homeX, this.homeY - 50, this.cfg.text.sickFloat, '#8fd14f');
    // Splat stain down his front
    const g = this.stain.clear();
    g.fillStyle(k.splatColor, 0.9);
    for (const [x, y, r] of [[0, 4, 10], [-12, 14, 7], [10, 16, 8], [-4, 24, 6], [14, 2, 5], [-16, 0, 4]]) {
      g.fillCircle(this.homeX + x, this.homeY + y, r);
    }
    for (const m of this.neighbours().filter((n) => n.atTable)) m.say(pick(this.cfg.text.sick), 2);
  }

  recover() {
    this.uselessTimer = 0;
    this.awayAlpha = 0.3;
    this.setAway(false);
    this.say(pick(this.cfg.text.recovered), 1.6);
  }

  getStats() {
    const t = this.cfg.text;
    return [
      ...super.getStats(),
      { key: 'sick', label: t.statSick, value: this.sickCount },
      { key: 'fagRuns', label: t.statFags, value: this.shopRuns },
      { key: 'waters', label: t.statWater, value: this.waters },
    ];
  }

  getTitles(stats) {
    const v = Object.fromEntries(stats.map((s) => [s.key, s.value]));
    const T = this.cfg.titles;
    const out = [];
    if (v.sick >= T.splashZone.minSick) out.push(T.splashZone);
    if (v.waters >= T.waterBoy.minWater && v.sick <= T.waterBoy.maxSick) out.push(T.waterBoy);
    return out.map(({ title, line, priority }) => ({ title, line, priority }));
  }

  destroy() {
    for (const o of [this.icon, this.cigText, this.water, this.waterZone, this.stain]) o.destroy();
    super.destroy();
  }
}
