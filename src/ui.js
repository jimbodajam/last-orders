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
