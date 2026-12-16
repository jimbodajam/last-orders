// Small shared UI helpers (pixel text, big buttons).
import { CONFIG } from './config.js';

const D = CONFIG.display;

/** Pixel-font text. size: 'small' | 'medium' | 'large' | 'huge' or a number. */
export function pixelText(scene, x, y, str, size = 'medium', style = {}) {
  const px = typeof size === 'number' ? size : D.fontSize[size];
  return scene.add
    .text(x, y, str, {
      fontFamily: D.font,
      fontSize: `${px}px`,
      color: D.colors.text,
      align: 'center',
      lineSpacing: Math.round(px / 2),
      ...style,
    })
    .setOrigin(0.5);
}

/**
 * Big rectangular button; hit area never smaller than CONFIG.display.minTap.
 * onUp: fire on release instead of press (needed for navigator.share / clipboard on touch, which
 * only count pointerup as a user gesture).
 */
export function button(scene, x, y, label, onTap, { w = 220, h = 72, color = D.colors.button, size = 'medium', onUp = false } = {}) {
  const W = Math.max(w, D.minTap);
  const H = Math.max(h, D.minTap);
  const c = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, W, H, color).setStrokeStyle(4, 0x000000);
  const shine = scene.add.rectangle(0, -H / 2 + 6, W - 8, 4, 0xffffff, 0.25);
  const txt = pixelText(scene, 0, 2, label, size, { color: D.colors.buttonText });
  c.add([bg, shine, txt]);
  c.setSize(W, H).setInteractive({ useHandCursor: true });
  let pressed = false;
  c.on('pointerdown', () => {
    c.setScale(0.94);
    pressed = true;
    if (!onUp) onTap();
  });
  c.on('pointerup', () => {
    c.setScale(1);
    if (onUp && pressed) onTap();
    pressed = false;
  });
  c.on('pointerout', () => { c.setScale(1); pressed = false; });
  c.label = txt;
  return c;
}

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Pulsing outline that says "you can tap this" (phones can't hover, so it breathes instead).
 * box: { x, y, w, h } top-left. Style from CONFIG.layout.tapHighlight. Returns the Graphics, plus:
 *   setOn(bool)  show + pulse / hide;  flash()  bright blink on tap;  hoverWith(zone)  full on mouse-over.
 */
export function tapHighlight(scene, box, depth = 50) {
  const h = CONFIG.layout.tapHighlight;
  const g = scene.add.graphics().setDepth(depth);
  g.lineStyle(h.width + 2, 0x000000, 0.8).strokeRoundedRect(box.x, box.y, box.w, box.h, h.radius);
  g.lineStyle(h.width, h.color, 1).strokeRoundedRect(box.x, box.y, box.w, box.h, h.radius);
  const tween = scene.tweens.add({
    targets: g, alpha: { from: h.alphaMin, to: h.alphaMax }, duration: h.periodSec * 500,
    yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
  });
  g.setOn = (on) => { g.setVisible(on); if (on) tween.resume(); else tween.pause(); return g; };
  g.flash = () => { g.setAlpha(1); return g; }; // the pulse eases it back down
  g.hoverWith = (zone) => {
    zone.on('pointerover', () => { tween.pause(); g.setAlpha(1); });
    zone.on('pointerout', () => { if (g.visible) tween.resume(); });
    return g;
  };
  return g;
}
