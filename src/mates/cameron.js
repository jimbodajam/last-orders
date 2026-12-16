// Cameron: the wanderer. Every so often he wanders to the strangers' table; while he's there a "!"
// fight meter rises (yellow -> orange -> red). Tap him to bring him back. Maxed = fight: dust cloud,
// bouncer, big mood hit, barred for a while, then he sheepishly comes back.
// Fight rate reads state.mult('fightChance') (football result, Hibs-fans event, pub rules).
import Mate from './Mate.js';
import { CONFIG } from '../config.js';
import { pick, pixelText } from '../ui.js';
import { sfx } from '../sfx.js';
import { spriteOrPlaceholder } from '../sprites.js';
import { rand } from '../fx.js';

export default class Cameron extends Mate {
  constructor(scene, cfg, seat, state) {
    super(scene, cfg, seat, state);
    const w = cfg.wander;
    this.meter = 0;
    this.wandering = false; // at (or walking to) the strangers' table
    this.fighting = false; // scrap + bouncer sequence running
    this.fightTimer = 0;
    this.barredTimer = 0;
    this.fights = 0;
    this.rescues = 0;
    this.nextWander = rand(w.firstMinSec, w.firstMaxSec);
    this.look = 'idle';
    this.drawStrangers();

    this.bang = pixelText(scene, 0, 0, '!', 'large', { color: cfg.fight.colors.yellow, stroke: '#000', strokeThickness: 6 })
      .setDepth(105).setVisible(false);
    this.cloud = scene.add.container(w.spot.x, w.spot.y).setDepth(115).setVisible(false);
    for (const [x, y, r] of [[-24, 4, 22], [20, 0, 24], [0, -18, 22], [-8, 20, 20], [26, 20, 16]]) {
      this.cloud.add(scene.add.circle(x, y, r, 0xcfc3a8).setStrokeStyle(3, 0x000000));
    }
    this.powText = pixelText(scene, 0, -4, '', 'medium', { color: '#ff3b2e', stroke: '#000', strokeThickness: 5 });
    this.cloud.add(this.powText);
    this.bouncer = null;
  }

  drawStrangers() {
    const { spot, strangers: s, table: t } = this.cfg.wander;
    const sc = this.scene;
    const tw = t.w + s.dx * 2;
    const strangers = [-1, 1].map((side) =>
      spriteOrPlaceholder(sc, spot.x + side * s.dx, s.y, 'stranger', { w: s.w, h: s.h, color: s.color, label: '' }).setDepth(5));
    strangers[1].list.forEach((o) => o.type === 'Image' && o.setFlipX(true)); // facing each other
    // Table in front of the strangers (and Cameron when he's over): above every mate's body depth.
    const g = sc.add.graphics().setDepth(40);
    g.fillStyle(t.edge);
    for (const lx of [spot.x - tw / 2 + 8, spot.x + tw / 2 - 8]) {
      g.fillRect(lx - t.legW / 2, t.topY + t.h, t.legW, t.legY - t.topY - t.h);
      g.lineStyle(2, 0x000000).strokeRect(lx - t.legW / 2, t.topY + t.h, t.legW, t.legY - t.topY - t.h);
    }
    g.fillStyle(t.color).fillRect(spot.x - tw / 2, t.topY, tw, t.h);
    g.lineStyle(3, 0x000000).strokeRect(spot.x - tw / 2, t.topY, tw, t.h);
    g.fillStyle(0x8a5a36).fillRect(spot.x - tw / 2 + 3, t.topY + 3, tw - 6, 3);
    this.scenery = [...strangers, g];
    for (const o of strangers) for (const p of o.list || []) if (p.type === 'Text') p.setVisible(false);
  }

  get barred() { return this.barredTimer > 0; }

  update(dt) {
    super.update(dt);
    const f = this.cfg.fight;
    const w = this.cfg.wander;

    if (this.fighting) {
      this.updateFight(dt);
    } else if (this.barred) {
      const before = Math.ceil(this.barredTimer);
      this.barredTimer -= dt;
      if (this.barredTimer <= 0) this.comeBack();
      else if (Math.ceil(this.barredTimer) !== before) this.say(`${this.cfg.text.barred} ${Math.ceil(this.barredTimer)}s`, null);
    } else if (this.wandering) {
      this.meter += f.risePerSec * this.pressure * this.state.mult('fightChance') * dt;
      if (this.meter >= f.max) this.startFight();
    } else if (this.present) {
      this.meter = Math.max(0, this.meter - f.decayPerSec * dt);
      if (this.atTable && !this.walk) {
        this.nextWander -= dt * this.pressure * this.state.mult('wander');
        if (this.nextWander <= 0) this.wanderOff();
      }
    }
    this.drawBang();
    this.setLookOnce(this.meter >= f.angryAt || this.fighting ? 'angry' : 'idle');
  }

  setLookOnce(look) {
    if (look === this.look) return;
    this.look = look;
    this.setLook(look);
  }

  drawBang() {
    const f = this.cfg.fight;
    const show = this.present && !this.fighting && this.meter > f.showFrom;
    this.bang.setVisible(show);
    if (!show) return;
    const red = this.meter >= f.redAt;
    const col = red ? f.colors.red : this.meter >= f.orangeAt ? f.colors.orange : f.colors.yellow;
    const pulse = red ? 1 + 0.15 * Math.abs(Math.sin(this.scene.time.now / 90)) : 1;
    this.bang.setColor(col).setScale((0.8 + 0.6 * (this.meter / f.max)) * pulse);
    // Top-right corner of his body box, by his head (kept on screen).
    const k = this.body.scaleY * this.size;
    const bx = Math.min(this.bodyX + this.bodyDrawW / 2 - 14 * k, CONFIG.display.width - 14);
    this.bang.setPosition(bx, this.bodyTop + 24 * k);
  }

  wanderOff() {
    const w = this.cfg.wander;
    this.wandering = true;
    this.awayAlpha = 1; // he's off at another table, not dimmed
    this.setAway(true);
    this.say(pick(this.cfg.text.wander), 1.5);
    this.body.setScale(w.bodyScale); // smaller across the room, so the strangers stay in view
    this.walkBodyTo(w.spot.x, w.spot.y, w.walkSec);
  }

  onTap() {
    if (this.fighting || this.barred || !this.present) return;
    if (this.wandering) return this.bringBack();
    super.onTap();
  }

  bringBack() {
    const w = this.cfg.wander;
    this.wandering = false;
    this.rescues++;
    sfx.play('tap');
    this.say(pick(this.cfg.text.comeBack), 1.5);
    this.walkBodyTo(this.homeX, this.homeY, w.walkSec, () => {
      this.body.setScale(1);
      this.moveBodyTo(this.homeX, this.homeY);
      this.awayAlpha = 0.3;
      this.setAway(false);
      this.nextWander = rand(w.minSec, w.maxSec);
    });
  }

  startFight() {
    const f = this.cfg.fight;
    const w = this.cfg.wander;
    this.wandering = false;
    this.fighting = true;
    this.fightPhase = 'scrap';
    this.fightTimer = f.scrapSec;
    this.powTimer = 0;
    this.fights++;
    this.walk = null;
    this.moveBodyTo(w.spot.x, w.spot.y);
    this.state.changeMood(f.moodPenalty);
    this.scene.cameras.main.shake(300, 0.01);
    this.scene.floatText?.(w.spot.x, w.spot.y - 50, this.cfg.text.fight, '#ff3b2e');
    this.cloud.setVisible(true);
    this.clearBubble();
  }

  updateFight(dt) {
    const f = this.cfg.fight;
    const w = this.cfg.wander;
    const d = CONFIG.layout.door;
    this.fightTimer -= dt;
    if (this.fightPhase === 'scrap') {
      // Dust cloud jiggles, POW! words flash
      const t = this.scene.time.now;
      this.cloud.setPosition(w.spot.x + Math.sin(t / 40) * 4, w.spot.y + Math.cos(t / 55) * 3);
      this.cloud.setScale(1 + 0.08 * Math.sin(t / 70));
      this.powTimer -= dt;
      if (this.powTimer <= 0) {
        this.powText.setText(pick(this.cfg.text.pow));
        sfx.play('pow');
        this.powTimer = f.powEverySec;
      }
      if (this.fightTimer <= 0) {
        // Bouncer arrives from the door
        this.fightPhase = 'bouncer';
        this.cloud.setVisible(false);
        this.bouncer = spriteOrPlaceholder(this.scene, d.x + d.w / 2, d.y + d.h / 2, 'bouncer',
          { ...f.bouncer, label: this.cfg.text.bouncer }).setDepth(this.depth + 1);
        this.bouncerFrom = { x: this.bouncer.x, y: this.bouncer.y };
        this.fightTimer = f.bouncerWalkSec;
      }
    } else if (this.fightPhase === 'bouncer') {
      const p = 1 - Math.max(0, this.fightTimer) / f.bouncerWalkSec;
      this.bouncer.setPosition(this.bouncerFrom.x + (w.spot.x + f.bouncer.standDx - this.bouncerFrom.x) * p,
        this.bouncerFrom.y + (w.spot.y - this.bouncerFrom.y) * p);
      if (this.fightTimer <= 0) {
        // Both out the door
        this.fightPhase = 'out';
        this.fightTimer = f.bouncerWalkSec;
        this.walkBodyTo(d.x + d.w / 2 - 10, d.y + d.h / 2, f.bouncerWalkSec);
        this.bouncerFrom = { x: this.bouncer.x, y: this.bouncer.y };
      }
    } else if (this.fightPhase === 'out') {
      const p = 1 - Math.max(0, this.fightTimer) / f.bouncerWalkSec;
      this.bouncer.setPosition(this.bouncerFrom.x + (d.x + d.w / 2 + 10 - this.bouncerFrom.x) * p, this.bouncerFrom.y);
      if (this.fightTimer <= 0) {
        this.bouncer.destroy();
        this.bouncer = null;
        this.fighting = false;
        this.meter = 0;
        this.barredTimer = f.barredSec;
        this.body.setScale(1);
        this.returnToSeat();
        this.awayAlpha = 0.3;
        this.away = false;
        this.setPresent(false, `${this.cfg.text.barred} ${Math.ceil(f.barredSec)}s`);
      }
    }
  }

  comeBack() {
    const w = this.cfg.wander;
    this.barredTimer = 0;
    this.meter = 0;
    this.nextWander = rand(w.minSec, w.maxSec);
    this.setPresent(true);
    this.say(pick(this.cfg.text.sheepish), 2.5);
  }

  /** Fights and rescues carry; a barring is for that pub only (new pub, new bouncer). */
  getCarry() {
    return { ...super.getCarry(), fights: this.fights, rescues: this.rescues };
  }

  getStats() {
    const t = this.cfg.text;
    return [
      ...super.getStats(),
      { key: 'fights', label: t.statFights, value: this.fights },
      { key: 'rescues', label: t.statRescues, value: this.rescues },
    ];
  }

  getTitles(stats, state) {
    const v = Object.fromEntries(stats.map((s) => [s.key, s.value]));
    const T = this.cfg.titles;
    const out = [];
    const shared = super.getTitles(stats, state);
    if (v.fights >= T.fightClub.minFights) out.push(T.fightClub);
    if (v.fights <= T.peacekeeper.maxFights && v.rescues >= T.peacekeeper.minRescues) out.push(T.peacekeeper);
    return [...shared, ...out.map(({ title, line, priority }) => ({ title, line, priority }))];
  }

  destroy() {
    for (const o of [this.bang, this.cloud, ...this.scenery]) o.destroy();
    if (this.bouncer) this.bouncer.destroy();
    super.destroy();
  }
}
