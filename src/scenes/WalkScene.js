// Between pubs: the lads trudging along a snowy street. Shows the last pub's tally, then the next
// pub's name and rule card. Tap to go in. Also where CONTINUE on the title screen lands.
// Uses `street_walk` art if it exists, else a code-drawn street. Generic over the mate registry.
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { sfx } from '../sfx.js';
import { pixelText } from '../ui.js';
import { spriteOrPlaceholder, hasSprite, backgroundOrPlaceholder } from '../sprites.js';
import { clockText, nightClockMin, pubRules } from '../state.js';

const D = CONFIG.display;
const C = D.colors;
const T = CONFIG.text;
const W = CONFIG.crawl.walk;

const money = (v) => `£${Number.isInteger(Math.round(v * 100) / 100) ? Math.round(v) : v.toFixed(2)}`;
const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => String(o[k] ?? ''));

export default class WalkScene extends Phaser.Scene {
  constructor() { super('Walk'); }

  init(data) { this.crawl = data.crawl; }

  /** Pavement line the mates walk along: matches the street art's wall when it exists. */
  get streetY() { return hasSprite(this, 'street_walk') ? W.artStreetY : W.streetY; }

  create() {
    const crawl = this.crawl;
    const pub = CONFIG.pubs[crawl.pubIndex];
    this.drawStreet();
    this.drawWalkers();
    this.drawTally(crawl.tally);
    this.drawCard(pub, crawl.pubIndex);

    const { width, height } = this.scale;
    pixelText(this, width / 2, height - 52, fill(T.walkKitty, { kitty: money(crawl.kitty ?? 0), mood: Math.round(crawl.mood ?? 0) }),
      'small', { color: C.text, stroke: '#000', strokeThickness: 4 });
    const go = pixelText(this, width / 2, height - 24, T.tapToGo, 'medium', { color: C.signText, stroke: '#000', strokeThickness: 5 })
      .setAlpha(0);
    this.time.delayedCall(W.tapDelaySec * 1000, () => {
      go.setAlpha(1);
      this.tweens.add({ targets: go, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      const zone = this.add.zone(0, 0, width, height).setOrigin(0).setInteractive();
      zone.once('pointerdown', () => {
        sfx.unlock();
        sfx.play('creak');
        this.scene.start('Pub', { crawl });
      });
    });
  }

  drawStreet() {
    const { width, height } = this.scale;
    if (hasSprite(this, 'street_walk')) {
      backgroundOrPlaceholder(this, 'street_walk');
    } else {
      const g = this.add.graphics();
      g.fillStyle(W.sky).fillRect(0, 0, width, height);
      // Tenements along the street, lit windows (a fixed pattern, so it doesn't flicker on replay)
      const base = W.streetY - 18;
      let x = -10;
      let i = 0;
      while (x < width) {
        const w = 70 + ((i * 37) % 40);
        const h = 120 + ((i * 53) % 70);
        g.fillStyle(W.buildings[i % W.buildings.length]).fillRect(x, base - h, w, h);
        g.lineStyle(2, 0x000000).strokeRect(x, base - h, w, h);
        for (let wy = base - h + 14; wy < base - 24; wy += 26) {
          for (let wx = x + 10; wx < x + w - 14; wx += 20) {
            const lit = ((wx * 7 + wy * 3 + i) % 5) < 2;
            g.fillStyle(lit ? W.window : 0x141020).fillRect(wx, wy, 10, 14);
          }
        }
        g.fillStyle(0xffffff, 0.85).fillRect(x, base - h - 4, w, 5); // snow on the roof
        x += w;
        i++;
      }
      // Street lamps
      for (const lx of [70, 250]) {
        g.fillStyle(0x222222).fillRect(lx - 2, base - 110, 4, 110);
        g.fillStyle(W.window, 0.18).fillCircle(lx, base - 110, 30);
        g.fillStyle(W.window).fillCircle(lx, base - 110, 6);
      }
      // Snowy pavement + kerb, then the road
      g.fillStyle(W.ground).fillRect(0, base, width, height - base);
      g.fillStyle(0x9aa8b8).fillRect(0, W.streetY + 28, width, 4);
      g.fillStyle(0x3a3f4a).fillRect(0, W.streetY + 32, width, height - W.streetY - 32);
    }
    // Falling snow
    for (let k = 0; k < W.snow; k++) {
      const flake = this.add.rectangle(Phaser.Math.Between(0, width), Phaser.Math.Between(-height, height), 3, 3, 0xffffff, 0.85)
        .setDepth(20);
      const dur = Phaser.Math.Between(4000, 8000);
      this.tweens.add({
        targets: flake, y: height + 10, x: flake.x + Phaser.Math.Between(-30, 30), duration: dur, repeat: -1,
        onRepeat: () => { flake.y = -10; flake.x = Phaser.Math.Between(0, width); },
      });
    }
  }

  /** Everyone still with the group walks left to right, bobbing (getCarry().withUs !== false). */
  drawWalkers() {
    const carry = this.crawl.carry || {};
    const M = CONFIG.layout.mate;
    this.walkers = CONFIG.mates.filter((m) => carry[m.id]?.withUs !== false).map((cfg, i) => {
      const w = M.w * W.mateScale;
      const h = M.h * W.mateScale;
      const body = spriteOrPlaceholder(this, 0, this.streetY - h / 2 + 8, `${cfg.id}_idle`, {
        w, h, color: cfg.color, label: cfg.name, scale: M.spriteScale * W.mateScale, showState: false,
      }).setDepth(10);
      return { body, x: 40 + i * W.gap, phase: i * 1.7, baseY: body.y };
    });
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.1);
    const span = this.scale.width + 80;
    for (const w of this.walkers || []) {
      w.x += W.speed * dt;
      if (w.x > this.scale.width + 40) w.x -= span;
      const t = time / 220 + w.phase;
      w.body.setPosition(w.x, w.baseY - Math.abs(Math.sin(t)) * 4).setAngle(Math.sin(t) * 4);
    }
  }

  panel(y, h, color = 0x000000, alpha = 0.72) {
    const { width } = this.scale;
    return this.add.rectangle(width / 2, y + h / 2, width - 20, h, color, alpha).setStrokeStyle(3, 0x000000).setDepth(30);
  }

  /** Top panel: how the last pub went. */
  drawTally(t) {
    if (!t) return;
    const { width } = this.scale;
    const lines = [
      { text: fill(T.walkPints, { pints: Math.round(t.pints), spent: money(t.spent) }), color: C.text },
      ...t.lines.map((l) => ({ text: l, color: C.dim })),
      { text: fill(T.walkFresh, { n: t.freshAir }), color: '#7fe04a' },
    ];
    const h = 66 + lines.length * 16;
    this.panel(10, h);
    pixelText(this, width / 2, 28, fill(T.walkDone, { n: t.pubIndex + 1 }), 'medium', { color: C.signText }).setDepth(31);
    pixelText(this, width / 2, 48, t.pubName.toUpperCase(), 'small', { color: C.dim }).setDepth(31);
    lines.forEach((l, i) => pixelText(this, width / 2, 70 + i * 16, l.text, 'small', { color: l.color }).setDepth(31));
  }

  /** Bottom card: the next pub and its rule(s). */
  drawCard(pub, index) {
    const { width } = this.scale;
    const rules = pubRules(pub);
    const wrap = { width: width - 56 };
    const top = this.streetY + 46;
    const parts = [];
    let y = top + 18;
    const add = (str, size, color, gap) => {
      const t = pixelText(this, width / 2, y, str, size, { color, wordWrap: wrap, lineSpacing: 6 }).setOrigin(0.5, 0).setDepth(31);
      parts.push(t);
      y += t.height + gap;
    };
    const time = clockText(nightClockMin(index));
    add(fill(T.walkNext, { n: index + 1, total: CONFIG.pubs.length, time }), 'small', C.dim, 10);
    add(pub.name.toUpperCase(), 'medium', C.signText, 16);
    if (!rules.length) add(T.walkNoRules, 'small', C.text, 10);
    for (const r of rules) {
      add(`RULE: ${r.name}`, 'small', '#ffffff', 8);
      if (r.card) add(r.card, 'small', C.text, 12);
    }
    this.panel(top, y - top + 4, C.button, 0.92);
  }
}
