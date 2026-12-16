#!/usr/bin/env node
// npm run sprites — turn raw Nano Banana images into game-ready sprites.
//
//   sprites_raw/<key>.(png|jpg|jpeg|webp)  ->  public/sprites/<key>.png
//
// Characters & props: magenta (#FF00FF) background keyed out (with tolerance for
// near-magenta and anti-aliased fringes), trimmed, nearest-neighbour scaled to fit
// 128x128 (aspect kept, centred, transparent padding), alpha snapped to 0/255.
// Backgrounds (pub_background, pub_01..pub_12, street_walk, pizzeria_1926):
// cover-cropped to 360x640, nearest-neighbour, no keying.
//
// Options: --in <dir>  --out <dir>  --tol <0-441, default 110>  --size <px, default 128>
// The file name (lower-cased, spaces -> _) becomes the sprite key.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CONFIG } from '../src/config.js';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def;
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN_DIR = path.resolve(opt('in', path.join(ROOT, 'sprites_raw')));
const OUT_DIR = path.resolve(opt('out', path.join(ROOT, 'public', 'sprites')));
const TOL = Number(opt('tol', 110));       // RGB distance from pure magenta that counts as background
const FRINGE_TOL = TOL * 1.9;              // looser test for anti-aliased edge pixels touching background
const SIZE = Number(opt('size', 128));
const BG = { w: 360, h: 640 };
const BACKGROUND_KEYS = new Set([
  'pub_background', 'street_walk', 'pizzeria_1926',
  ...Array.from({ length: 12 }, (_, i) => `pub_${String(i + 1).padStart(2, '0')}`),
]);
// Full-body crop for mate sprites (not props, not the door peek, which includes the door).
const NOT_MATES = new Set(['pint_full', 'pint_empty', 'cig_pack', 'coin', 'water', 'pizza_box', 'bouncer', 'dev_laptop']);
const isMateSprite = (key) => key.includes('_') && !NOT_MATES.has(key) && !key.endsWith('_door_peek');
const TALL_RATIO = 1.4; // taller than this (height / width) counts as full-body
const CROP_RATIO = 1.3; // keep this much height (x width) from the top
const EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const magentaDist = (r, g, b) => Math.sqrt((255 - r) ** 2 + g ** 2 + (255 - b) ** 2);
const magentaish = (r, g, b) => r - g > 60 && b - g > 60;

/** Key out magenta in-place on an RGBA buffer. Returns number of pixels cleared. */
function keyMagenta(data, w, h) {
  let cleared = 0;
  const clear = (i) => { data[i + 3] = 0; cleared++; };
  // Pass 1: anything close to magenta (or already transparent) is background.
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    if (magentaDist(data[i], data[i + 1], data[i + 2]) <= TOL) clear(i);
  }
  // Pass 2 (x2): magenta-tinted fringe pixels next to background are background too.
  for (let pass = 0; pass < 2; pass++) {
    const kill = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] === 0) continue;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (!magentaish(r, g, b) || magentaDist(r, g, b) > FRINGE_TOL) continue;
        const touches =
          (x > 0 && data[i - 4 + 3] === 0) || (x < w - 1 && data[i + 4 + 3] === 0) ||
          (y > 0 && data[i - w * 4 + 3] === 0) || (y < h - 1 && data[i + w * 4 + 3] === 0);
        if (touches) kill.push(i);
      }
    }
    kill.forEach(clear);
    if (!kill.length) break;
  }
  // Snap remaining alpha: pixel art wants hard edges.
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < 128 ? 0 : 255;
  return cleared;
}

function alphaBBox(data, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] === 0) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

async function processSprite(file, key) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const cleared = keyMagenta(data, w, h);
  const box = alphaBBox(data, w, h);
  if (!box) throw new Error('nothing left after removing magenta (is the whole image magenta? try a lower --tol)');

  // Mate sprites that came out full-body standing would have a tiny head in a seat box:
  // keep the top (head and chest) so they match the chest-up idle sprites.
  let cropNote = '';
  if (isMateSprite(key) && box.height > box.width * TALL_RATIO) {
    const keep = Math.round(box.width * CROP_RATIO);
    cropNote = `, full-body: kept top ${keep}px`;
    box.height = keep;
  }

  const scale = Math.min(SIZE / box.width, SIZE / box.height);
  const tw = Math.max(1, Math.round(box.width * scale));
  const th = Math.max(1, Math.round(box.height * scale));
  const left = Math.floor((SIZE - tw) / 2);
  const top = Math.floor((SIZE - th) / 2);

  const scaled = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract(box)
    .resize(tw, th, { kernel: 'nearest', fit: 'fill' })
    .raw()
    .toBuffer();

  await sharp(scaled, { raw: { width: tw, height: th, channels: 4 } })
    .extend({ top, left, bottom: SIZE - th - top, right: SIZE - tw - left, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(OUT_DIR, `${key}.png`));

  const pct = ((cleared / (w * h)) * 100).toFixed(0);
  return `sprite      ${w}x${h}, keyed ${pct}% magenta, trimmed to ${box.width}x${box.height}${cropNote} -> ${tw}x${th} in ${SIZE}x${SIZE}`;
}

async function processBackground(file, key) {
  const meta = await sharp(file).metadata();
  await sharp(file)
    .resize(BG.w, BG.h, { kernel: 'nearest', fit: 'cover', position: 'centre' })
    .removeAlpha()
    .png()
    .toFile(path.join(OUT_DIR, `${key}.png`));
  const ratio = (meta.width / meta.height).toFixed(2);
  const warn = Math.abs(meta.width / meta.height - BG.w / BG.h) > 0.08 ? ` (aspect ${ratio}, not 9:16: edges cropped)` : '';
  return `background  ${meta.width}x${meta.height} -> ${BG.w}x${BG.h}${warn}`;
}


// Scene edits (sprites_raw/scenes/): the pub background edited to add something, e.g. Rossi round the
// doorway. Only the pixels that differ from pub_background are kept, cropped to the door box in
// CONFIG.layout (mapped back through the same zoom the game applies), so it lays over the painted door.
const SCENES = { rossi_door_scene: { out: 'rossi_door_peek', box: 'door' } };
const DIFF_TOL = 60; // summed RGB difference that counts as changed (JPEG noise is ~10)

async function bgPixels(file) {
  return sharp(file).resize(BG.w, BG.h, { kernel: 'nearest', fit: 'cover', position: 'centre' })
    .removeAlpha().raw().toBuffer();
}

async function processScene(file, key) {
  const spec = SCENES[key];
  if (!spec) throw new Error('unknown scene (add it to SCENES in scripts/sprites.mjs)');
  const bgFile = fs.readdirSync(IN_DIR).find((f) => path.basename(f, path.extname(f)).toLowerCase() === 'pub_background');
  if (!bgFile) throw new Error('needs sprites_raw/pub_background.* to diff against');
  const [base, edit] = await Promise.all([bgPixels(path.join(IN_DIR, bgFile)), bgPixels(file)]);
  // The game's background zoom (see PubScene.drawPub): art floorY lands on the bar's bottom edge.
  const L = CONFIG.layout;
  const floorY = L.bar.y + L.bar.h;
  const s = Math.max(1, (BG.h - floorY) / (BG.h - L.backgroundArt.floorY));
  const ox = -(BG.w * s - BG.w) / 2;
  const oy = floorY - L.backgroundArt.floorY * s;
  const b = L[spec.box];
  const x0 = Math.round((b.x - ox) / s), y0 = Math.round((b.y - oy) / s);
  const w = Math.round(b.w / s), h = Math.round(b.h / s);
  const changed = (x, y) => {
    const i = (y * BG.w + x) * 3;
    return Math.abs(base[i] - edit[i]) + Math.abs(base[i + 1] - edit[i + 1]) + Math.abs(base[i + 2] - edit[i + 2]) > DIFF_TOL;
  };
  const out = Buffer.alloc(w * h * 4);
  let kept = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x0 + x, sy = y0 + y;
    // keep changed pixels plus a 1px border round them (no gappy edges)
    let keep = false;
    for (let dy = -1; dy <= 1 && !keep; dy++) for (let dx = -1; dx <= 1 && !keep; dx++) {
      const nx = sx + dx, ny = sy + dy;
      if (nx >= 0 && ny >= 0 && nx < BG.w && ny < BG.h && changed(nx, ny)) keep = true;
    }
    if (!keep) continue;
    const i = (sy * BG.w + sx) * 3, o = (y * w + x) * 4;
    out[o] = edit[i]; out[o + 1] = edit[i + 1]; out[o + 2] = edit[i + 2]; out[o + 3] = 255;
    kept++;
  }
  // Keep only the biggest connected blob (drops stray snowflake specks that changed in the edit).
  const comp = new Int32Array(w * h).fill(-1);
  const sizes = [];
  for (let p = 0; p < w * h; p++) {
    if (!out[p * 4 + 3] || comp[p] >= 0) continue;
    const id = sizes.length; let n = 0; const stack = [p]; comp[p] = id;
    while (stack.length) {
      const q = stack.pop(); n++;
      const qx = q % w, qy = (q - qx) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = qx + dx, ny = qy + dy, r = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && out[r * 4 + 3] && comp[r] < 0) { comp[r] = id; stack.push(r); }
      }
    }
    sizes.push(n);
  }
  const big = sizes.indexOf(Math.max(...sizes));
  for (let p = 0; p < w * h; p++) if (comp[p] >= 0 && comp[p] !== big) { out[p * 4 + 3] = 0; kept--; }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(OUT_DIR, `${spec.out}.png`));
  return { out: spec.out, msg: `scene diff  ${kept} changed px in the ${spec.box} box (${w}x${h} at ${x0},${y0})` };
}

async function main() {
  if (!fs.existsSync(IN_DIR)) {
    console.log(`No ${path.relative(process.cwd(), IN_DIR) || IN_DIR}/ folder. Create it and drop raw images in (e.g. nick_idle.png).`);
    return;
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs.readdirSync(IN_DIR).filter((f) => EXTS.has(path.extname(f).toLowerCase())).sort();
  if (!files.length) { console.log(`Nothing to do: no .png/.jpg/.webp files in ${IN_DIR}`); return; }

  let ok = 0, failed = 0;
  for (const f of files) {
    const key = path.basename(f, path.extname(f)).toLowerCase().replace(/[\s-]+/g, '_');
    try {
      const fn = BACKGROUND_KEYS.has(key) ? processBackground : processSprite;
      const msg = await fn(path.join(IN_DIR, f), key);
      console.log(`  ok  ${f.padEnd(24)} ${msg}  => ${key}.png`);
      ok++;
    } catch (e) {
      console.log(`  !!  ${f.padEnd(24)} ${e.message}`);
      failed++;
    }
  }
  const sceneDir = path.join(IN_DIR, 'scenes');
  const scenes = fs.existsSync(sceneDir) ? fs.readdirSync(sceneDir).filter((f) => EXTS.has(path.extname(f).toLowerCase())).sort() : [];
  for (const f of scenes) {
    const key = path.basename(f, path.extname(f)).toLowerCase().replace(/[\s-]+/g, '_');
    try {
      const r = await processScene(path.join(sceneDir, f), key);
      console.log(`  ok  scenes/${f.padEnd(17)} ${r.msg}  => ${r.out}.png`);
      ok++;
    } catch (e) {
      console.log(`  !!  scenes/${f.padEnd(17)} ${e.message}`);
      failed++;
    }
  }
  console.log(`\n${ok} written to ${OUT_DIR}${failed ? `, ${failed} failed` : ''}.`);
  if (failed) process.exitCode = 1;
}

main();
