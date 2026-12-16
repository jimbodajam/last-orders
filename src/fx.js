// Tiny shared effects + maths helpers for mate modules (sparkles, splats, dust clouds).
// Visual-only: no tuning here beyond look-and-feel defaults.

export const rand = (lo, hi) => lo + Math.random() * (hi - lo);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Little dots flying out from (x, y) and fading. colors: array of 0xRRGGBB. */
export function burst(scene, x, y, { colors = [0xffffff], count = 10, radius = 34, size = 4, duration = 600, depth = 120 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const r = radius * (0.6 + Math.random() * 0.6);
    const dot = scene.add.rectangle(x, y, size, size, colors[i % colors.length]).setDepth(depth);
    scene.tweens.add({
      targets: dot,
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r,
      alpha: 0,
      duration,
      ease: 'Quad.Out',
      onComplete: () => dot.destroy(),
    });
  }
}

/** Gold/white sparkle (Nick after a wash). */
export function sparkle(scene, x, y) {
  burst(scene, x, y, { colors: [0xffffff, 0xffe680, 0xaef4ff], count: 12, radius: 40, size: 5, duration: 700 });
}
