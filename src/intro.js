// One-time "how to play" intro (CONFIG.tutorial). The PubScene pauses while it runs: the screen
// dims except for the step's target, a pixel speech bubble points at it, tap anywhere to go on.
// Seen once per device (localStorage); the title screen's HOW TO PLAY clears the flag.
import Phaser from 'phaser';
import { CONFIG } from './config.js';
import { pixelText } from './ui.js';
import { sfx } from './sfx.js';

const T = CONFIG.tutorial;
const L = CONFIG.layout;
const C = CONFIG.display.colors;
const DEPTH = 400;

export function introSeen() {
  try { return localStorage.getItem(T.storageKey) === '1'; } catch { return false; }
}

export function setIntroSeen(seen) {
  try {
    if (seen) localStorage.setItem(T.storageKey, '1');
    else localStorage.removeItem(T.storageKey);
  } catch { /* private mode: it just shows again */ }
}

export class Intro {
  /** @param {PubScene} scene  needs mates[], coinPos(mate) */
  constructor(scene, onDone) {
    this.scene = scene;
    this.onDone = onDone;
    this.steps = T.steps.map((s) => ({ ...s, mate: this.findMate(s) })).filter((s) => s.target === 'bar' || s.mate);
    this.i = -1;
    this.active = true;
    const { width, height } = scene.scale;
    this.dim = scene.add.graphics().setDepth(DEPTH);
    this.ring = scene.add.graphics().setDepth(DEPTH + 1);
    this.arrow = scene.add.graphics().setDepth(DEPTH + 2);
    this.text = pixelText(scene, 0, 0, '', 'medium', {
      color: C.bubbleText, backgroundColor: C.bubble, padding: { x: 10, y: 10 }, wordWrap: { width: T.wrap },
      lineSpacing: 8,
    }).setDepth(DEPTH + 3);
    this.counter = pixelText(scene, 0, 0, '', 'small', { color: C.signText, stroke: '#000', strokeThickness: 4 })
      .setDepth(DEPTH + 3);
    this.demoCoin = null;
    // Eats every tap while the intro is up.
    this.zone = scene.add.zone(0, 0, width, height).setOrigin(0).setInteractive().setDepth(DEPTH + 10);
    this.zone.on('pointerdown', () => this.next());
    this.next();
  }

  /** Mate for a step: the one named by `mate` if he's in the registry, else the first one here. */
  findMate(step) {
    const mates = this.scene.mates;
    if (step.mate) return mates.find((m) => m.id === step.mate) ?? null;
    return step.target === 'bar' ? null : mates.find((m) => m.present) ?? null;
  }

  next() {
    if (this.i >= 0) sfx.play('tap');
    this.leaveStep();
    this.i++;
    if (this.i >= this.steps.length) return this.finish();
    const step = this.steps[this.i];
    if (step.demo && step.mate) step.mate.introDemo(step.demo, true);
    this.show(step, this.targetRect(step));
  }

  leaveStep() {
    const step = this.steps[this.i];
    if (step?.demo && step.mate) step.mate.introDemo(step.demo, false);
    if (this.demoCoin) {
      this.demoCoin.destroy();
      this.demoCoin = null;
    }
  }

  /** Rectangle {x, y, w, h} (top-left) to leave undimmed. */
  targetRect(step) {
    const m = step.mate;
    const pad = T.pad;
    const box = (cx, cy, w, h) => ({ x: cx - w / 2 - pad, y: cy - h / 2 - pad, w: w + pad * 2, h: h + pad * 2 });
    switch (step.target) {
      case 'pint':
        return box(m.seat.x, m.seat.y + L.pint.offsetY, L.pint.w, L.pint.h);
      case 'coin': {
        const { x, y } = this.scene.coinPos(m);
        this.demoCoin = this.scene.drawCoin(x, y, CONFIG.kitty.chipIn.amounts[0]);
        this.demoCoin.setDepth(DEPTH + 1);
        return box(x, y - 12, L.coin.size + 24, L.coin.size + 30);
      }
      case 'body':
        return box(m.bodyX, m.bodyY, m.bodyW, m.bodyH);
      case 'bar':
        return box(L.bar.x + L.bar.w / 2, L.bar.y + L.bar.h / 2, L.bar.w, L.bar.h);
      case 'door':
      default:
        return box(L.door.x + L.door.w / 2, L.door.y + L.door.h / 2, L.door.w, L.door.h);
    }
  }

  show(step, r) {
    const { width, height } = this.scene.scale;
    // Clamp the hole to the screen.
    const x0 = Math.max(0, r.x);
    const y0 = Math.max(0, r.y);
    const x1 = Math.min(width, r.x + r.w);
    const y1 = Math.min(height, r.y + r.h);
    const g = this.dim.clear().fillStyle(0x000000, T.dim);
    g.fillRect(0, 0, width, y0);
    g.fillRect(0, y1, width, height - y1);
    g.fillRect(0, y0, x0, y1 - y0);
    g.fillRect(x1, y0, width - x1, y1 - y0);
    this.ring.clear().lineStyle(4, 0xffd27f, 1).strokeRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);

    // Bubble below the target if there's room, else above it.
    const last = this.i === this.steps.length - 1;
    this.text.setText(step.text);
    const bw = this.text.width;
    const bh = this.text.height;
    const gap = 26; // arrow length
    const cx = (x0 + x1) / 2;
    const below = y1 + gap + bh + 28 <= height;
    const by = below ? y1 + gap : y0 - gap - bh;
    const bx = Math.max(8, Math.min(width - bw - 8, cx - bw / 2));
    this.text.setOrigin(0, 0).setPosition(bx, by);
    this.counter.setText(`${T.counter.replace('{i}', this.i + 1).replace('{n}', this.steps.length)}   ${last ? T.last : T.next}`);
    this.counter.setPosition(width / 2, below ? by + bh + 14 : by - 14);

    // Arrow from the bubble edge to the target edge.
    const ax = Math.max(bx + 14, Math.min(bx + bw - 14, cx));
    const baseY = below ? by : by + bh;
    const tipY = below ? y1 + 2 : y0 - 2;
    this.arrow.clear().fillStyle(Phaser.Display.Color.HexStringToColor(C.bubble).color, 1)
      .fillTriangle(ax - 10, baseY, ax + 10, baseY, cx, tipY);
  }

  finish() {
    this.active = false;
    setIntroSeen(true);
    for (const o of [this.dim, this.ring, this.arrow, this.text, this.counter, this.zone]) o.destroy();
    this.onDone?.();
  }
}
