// Sprite loading with placeholder fallback.
// STUB: always draws a coloured block with a label. The sprite-pipeline work replaces the internals,
// keeping these exported signatures so game code never changes.

/** Call from a scene's preload(). Queues every sprite in /public/sprites/ that exists. */
export function preloadSprites(scene) {}

/** True if a real image for `key` (e.g. 'nick_idle') loaded. */
export function hasSprite(scene, key) { return false; }

/**
 * Returns a GameObject at (x, y): the real sprite if loaded, else a placeholder block.
 * fallback: { w, h, color (0xRRGGBB), label }
 * The returned object supports setPosition / setVisible / setAlpha / destroy, and
 * setSpriteKey(key) to swap state art (e.g. 'nick_idle' -> 'nick_stinky').
 */
export function spriteOrPlaceholder(scene, x, y, key, fallback) {
  const { w = 64, h = 64, color = 0x888888, label = '' } = fallback || {};
  const c = scene.add.container(x, y);
  const rect = scene.add.rectangle(0, 0, w, h, color).setStrokeStyle(2, 0x000000);
  const txt = scene.add.text(0, 0, label, { fontSize: '12px', color: '#000', align: 'center' }).setOrigin(0.5);
  c.add([rect, txt]);
  c.setSize(w, h);
  c.setSpriteKey = () => c;
  return c;
}
