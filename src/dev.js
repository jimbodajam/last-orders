// The developer cameo: alone in the corner on his laptop all night. Not a mate, no meters.
// Tap him for a random excuse (CONFIG.text.devLines).
import { CONFIG } from './config.js';
import { spriteOrPlaceholder } from './sprites.js';
import { pixelText } from './ui.js';
import { sfx } from './sfx.js';

const T = CONFIG.text;
const C = CONFIG.display.colors;

export class DevCameo {
  constructor(scene) {
    const d = CONFIG.layout.dev;
    this.scene = scene;
    this.d = d;
    this.glow = scene.add.ellipse(d.x, d.y + 6, d.w + 24, d.h + 10, d.glowColor, 0.25).setDepth(6);
    this.body = spriteOrPlaceholder(scene, d.x, d.y, 'dev_laptop', { w: d.w, h: d.h, color: 0x4a4a5a, label: T.dev, showState: false })
      .setDepth(7);
    // Placeholder laptop: a glowing screen in front of him.
    this.screen = scene.add.rectangle(d.x, d.y + d.h / 2 - 8, d.w - 16, 12, d.glowColor).setStrokeStyle(2, 0x000000)
      .setDepth(8).setVisible(this.body.isPlaceholder());
    scene.tweens.add({ targets: this.body, y: d.y - 1, duration: 140, yoyo: true, repeat: -1 }); // typing
    this.zone = scene.add.zone(d.x, d.y, d.tap, d.tap).setInteractive().setDepth(9);
    this.zone.on('pointerdown', () => this.onTap());
    this.bubble = null;
    this.bubbleLeft = 0;
    this.last = -1;
  }

  onTap() {
    sfx.play('tap');
    let i;
    do i = Math.floor(Math.random() * T.devLines.length); while (T.devLines.length > 1 && i === this.last);
    this.last = i;
    if (this.bubble) this.bubble.destroy();
    const d = this.d;
    this.bubble = pixelText(this.scene, 0, 0, T.devLines[i], 'small', {
      color: C.bubbleText, backgroundColor: C.bubble, padding: { x: 6, y: 6 }, align: 'left',
      wordWrap: { width: d.bubbleWrap },
    }).setOrigin(0, 0.5).setDepth(170);
    this.bubble.setPosition(d.x + d.w / 2 + 8, d.y); // to his right (he sits at the end of the bar)
    this.bubbleLeft = CONFIG.layout.bubble.sec;
  }

  update(dt) {
    const t = this.scene.time.now;
    const flicker = 0.18 + 0.12 * Math.sin(t / 90) + (Math.random() < 0.06 ? 0.2 : 0);
    this.glow.setAlpha(flicker);
    this.screen.setAlpha(0.7 + flicker);
    if (this.bubble && (this.bubbleLeft -= dt) <= 0) {
      this.bubble.destroy();
      this.bubble = null;
    }
  }
}
