// Hammy: cigs. A fag packet counts down; at zero he's agitated until you tap him to go to the shop.
// (Sickness is shared by every mate: see the Mate base. Green beats the shop tap.)
import Mate from './Mate.js';
import { pick, pixelText } from '../ui.js';
import { sfx } from '../sfx.js';
import { spriteOrPlaceholder } from '../sprites.js';

export default class Hammy extends Mate {
  constructor(scene, cfg, seat, state) {
    super(scene, cfg, seat, state);
    const c = cfg.cigs;
    this.cigs = c.packSize;
    this.shopTimer = 0;
    this.nagTimer = 0;
    this.shopRuns = 0;

    this.icon = spriteOrPlaceholder(scene, 0, 0, 'cig_pack', { w: c.icon.w, h: c.icon.h, color: c.icon.color, label: '' })
      .setDepth(this.depth + 3);
    for (const o of this.icon.list || []) if (o.type === 'Text') o.setVisible(false);
    this.cigText = pixelText(scene, 0, 0, '', 'small', { color: '#ffffff', stroke: '#000', strokeThickness: 3 })
      .setDepth(this.depth + 3);
  }

  get atShop() { return this.shopTimer > 0; }

  update(dt) {
    super.update(dt);
    const c = this.cfg.cigs;

    if (this.atShop) {
      this.shopTimer -= dt;
      if (this.shopTimer <= 0) this.backFromShop();
    } else if (this.atTable && !this.useless) {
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
    }
    this.drawIcon();
  }

  drawIcon() {
    const c = this.cfg.cigs;
    const show = this.present && !this.atShop;
    const out = this.cigs <= 0;
    const t = this.scene.time.now;
    // On the table beside his pint.
    const ix = this.seat.x + c.icon.dx * this.size;
    const iy = this.seat.y + c.icon.dy;
    this.icon.setPosition(ix, iy).setVisible(show).setAlpha(out ? (Math.floor(t / 200) % 2 ? 0.3 : 1) : 1);
    this.cigText.setPosition(ix, iy + c.icon.h / 2 + 8).setVisible(show)
      .setText(String(Math.ceil(this.cigs))).setColor(this.cigs <= c.shopAt ? '#ff3b2e' : '#ffffff');
    // Twitch when gasping for a fag.
    this.body.x = this.homeX + (this.atTable && out ? (Math.floor(t / 60) % 2 ? 2 : -2) : 0);
  }

  onTap() {
    if (!this.atTable) return;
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

  getCarry() {
    return { ...super.getCarry(), cigs: this.cigs, shopRuns: this.shopRuns };
  }

  getStats() {
    return [...super.getStats(), { key: 'fagRuns', label: this.cfg.text.statFags, value: this.shopRuns }];
  }

  getTitles(stats, state) {
    const v = Object.fromEntries(stats.map((s) => [s.key, s.value]));
    const T = this.cfg.titles;
    const out = super.getTitles(stats, state);
    if (v.fagRuns >= T.fagMule.minRuns) out.push({ title: T.fagMule.title, line: T.fagMule.line, priority: T.fagMule.priority });
    return out;
  }

  destroy() {
    this.icon.destroy();
    this.cigText.destroy();
    super.destroy();
  }
}
