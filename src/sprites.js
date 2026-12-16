// Sprite loading with placeholder fallback.
//
// Which sprites exist is decided at build time: import.meta.glob lists public/sprites/*.png,
// so only files that are really there get queued (no 404 noise). Drop a PNG in, restart
// `npm run dev` (or rebuild) and it's picked up. Everything works with zero sprites.
//
// Game code draws objects with spriteOrPlaceholder() and never adds a sprite key directly.

import { CONFIG } from './config.js';

// key -> URL. eager '?url' glob: Vite resolves each file to a URL (dev and build alike),
// so nothing is fetched that doesn't exist. (Vite also copies public/ as-is, so a built
// sprite ships twice; they're tiny, and the hashed copy is the one used: cache-busted.)
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('/public/sprites/*.png', { query: '?url', import: 'default', eager: true }))
    .map(([p, url]) => [p.split('/').pop().replace(/\.png$/i, ''), url]),
);
export const SPRITE_KEYS = Object.keys(URLS);

/** Call from a scene's preload(). Queues every sprite in /public/sprites/ that exists. */
export function preloadSprites(scene) {
  for (const key of SPRITE_KEYS) {
    if (!scene.textures.exists(key)) scene.load.image(key, URLS[key]);
  }
}

/** True if a real image for `key` (e.g. 'nick_idle') loaded. */
export function hasSprite(scene, key) {
  return !!key && scene.textures.exists(key);
}

// 'nick_stinky' -> 'stinky'; idle states show no suffix on the placeholder.
const stateOf = (key) => {
  const s = (key || '').split('_').slice(1).join(' ');
  return s === 'idle' ? '' : s;
};

/**
 * Returns a Container at (x, y): the real sprite if loaded, else a placeholder block.
 * fallback: { w, h, color (0xRRGGBB), label, scale?, showState? (false: label only, no "_state" line) }
 *   scale: optional fixed scale for the real sprite; default fits it in w x h
 *   (whole-number scale when it's bigger than 1, so pixels stay square).
 * Supports setPosition / setVisible / setAlpha / setDepth / destroy, plus:
 *   setSpriteKey(key)  swap state art (e.g. 'nick_idle' -> 'nick_stinky'); a missing
 *                      file falls back to '<id>_idle' tinted by CONFIG.spriteFallbackTints,
 *                      else keeps the placeholder, its label showing the state.
 *   setLabel(text), setPlaceholderColor(0xRRGGBB), setSpriteTint(0xRRGGBB | null)
 *   isPlaceholder()    true when no real sprite is showing
 */
export function spriteOrPlaceholder(scene, x, y, key, fallback) {
  const { w = 64, h = 64, color = 0x888888, label = '', scale, showState = true } = fallback || {};
  const c = scene.add.container(x, y);
  const rect = scene.add.rectangle(0, 0, w, h, color).setStrokeStyle(2, 0x000000);
  const txt = scene.add.text(0, 0, '', {
    fontSize: '12px', color: '#000', align: 'center', fontStyle: 'bold', wordWrap: { width: w - 4 },
  }).setOrigin(0.5);
  const img = scene.add.image(0, 0, '__MISSING').setVisible(false);
  c.add([rect, txt, img]);
  c.setSize(w, h);

  let baseLabel = label;
  let currentKey = null;
  let fallbackTint = null; // tint used when a missing state falls back to '<id>_idle'
  let explicitTint = null; // tint set by setSpriteTint() (wins over fallbackTint)
  const applyTint = () => {
    const t = explicitTint ?? fallbackTint;
    if (t == null) img.clearTint(); else img.setTint(t);
  };

  const refreshLabel = () => {
    const st = showState ? stateOf(currentKey) : '';
    txt.setText(st ? `${baseLabel}\n${st}` : baseLabel);
  };

  c.setSpriteKey = (k) => {
    currentKey = k;
    // Missing state art ('nick_stinky') falls back to that mate's idle art, tinted per state.
    let tex = k;
    fallbackTint = null;
    if (!hasSprite(scene, k) && k) {
      const [id, ...rest] = k.split('_');
      const state = rest.join('_');
      if (state !== 'idle' && hasSprite(scene, `${id}_idle`)) {
        tex = `${id}_idle`;
        fallbackTint = CONFIG.spriteFallbackTints?.[state] ?? null;
      }
    }
    if (hasSprite(scene, tex)) {
      img.setTexture(tex).setVisible(true);
      applyTint();
      const s = scale ?? (() => {
        const fit = Math.min(w / img.width, h / img.height);
        return fit >= 1 ? Math.floor(fit) : fit;
      })();
      img.setScale(s);
      rect.setVisible(false);
      txt.setVisible(false);
    } else {
      img.setVisible(false);
      rect.setVisible(true);
      txt.setVisible(true);
      refreshLabel();
    }
    return c;
  };
  c.setLabel = (t) => { baseLabel = t; refreshLabel(); return c; };
  c.setPlaceholderColor = (col) => { rect.setFillStyle(col); return c; };
  c.setSpriteTint = (t) => { explicitTint = t ?? null; applyTint(); return c; };
  c.isPlaceholder = () => !img.visible;

  c.setSpriteKey(key);
  return c;
}

// Default per-pub tints for the shared pub_background.png (index 0 = pub 1).
// A pub object can override with its own `tint` (0xRRGGBB) in CONFIG.pubs.
const PUB_TINTS = [
  0xffffff, 0xffd8b0, 0xc8d8ff, 0xffc8c8, 0xd8ffd0, 0xf0d0ff,
  0xffeaa0, 0xb8f0f0, 0xe0e0e0, 0xffb8e8, 0xd0c0a0, 0xffa890,
];
const FLAT_BG = 0x3a2416;

/**
 * Full-screen background (origin top-left at 0,0, sized to the game canvas).
 * Tries, in order: pub.background key, pub_NN (from index), pub_background tinted per pub,
 * then a flat placeholder colour (also tinted per pub). Returns the GameObject; set depth yourself.
 *   pub: the CONFIG.pubs entry (may be undefined); index: 0-based pub number in the crawl.
 */
export function pubBackground(scene, pub, index = 0) {
  const nn = `pub_${String(index + 1).padStart(2, '0')}`;
  const tint = pub?.tint ?? PUB_TINTS[index % PUB_TINTS.length];
  for (const k of [pub?.background, nn]) {
    if (hasSprite(scene, k)) return backgroundOrPlaceholder(scene, k);
  }
  if (hasSprite(scene, 'pub_background')) return backgroundOrPlaceholder(scene, 'pub_background').setTint(tint);
  return backgroundOrPlaceholder(scene, null, multiplyColor(FLAT_BG, tint));
}

/** Any full-screen background by key ('street_walk', 'pizzeria_1926'), else a flat colour. */
export function backgroundOrPlaceholder(scene, key, color = FLAT_BG) {
  const { width, height } = scene.scale;
  if (hasSprite(scene, key)) return scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(width, height);
  return scene.add.rectangle(0, 0, width, height, color).setOrigin(0);
}

function multiplyColor(a, b) {
  const ch = (c, s) => (c >> s) & 0xff;
  return [16, 8, 0].reduce((acc, s) => acc | (Math.round((ch(a, s) * ch(b, s)) / 255) << s), 0);
}

/** Zoom applied to pub background art so its floorY meets the bar's bottom edge (see PubScene.drawPub). */
export function backgroundZoom() {
  const L = CONFIG.layout;
  const H = CONFIG.display.height;
  return Math.max(1, (H - (L.bar.y + L.bar.h)) / (H - L.backgroundArt.floorY));
}
