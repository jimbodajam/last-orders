// End of the crawl: "PUBS: x/12" headline, banter title, per-mate stat cards (whole-crawl totals:
// counters carry from pub to pub), share + play again.
// Generic over the mate registry: each mate's card shows whatever its getStats() returned.
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { sfx } from '../sfx.js';
import { pixelText, button } from '../ui.js';

const D = CONFIG.display;
const C = D.colors;
const T = CONFIG.text;

export const money = (v) => `£${Number.isInteger(Math.round(v * 100) / 100) ? Math.round(v) : v.toFixed(2)}`;
const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => String(o[k] ?? ''));
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

export default class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.data_ = data; }

  create() {
    const d = this.data_;
    const { width, height } = this.scale;
    const pad = 10;
    this.add.rectangle(width / 2, height / 2, width, height, 0x120a06);

    // Headline: pubs done, then how it ended
    const won = d.outcome === 'closing';
    const total = d.pubCount ?? CONFIG.pubs.length;
    pixelText(this, width / 2, 26, fill(T.endPubs, { n: d.pubsDone ?? 0, total }), 'large', {
      color: won ? C.signText : '#ff7a6a', stroke: '#000', strokeThickness: 6,
    });
    const sub = won ? fill(T.endClosing, { total }) : fill(T.endMood, { pub: d.pubNumber, time: d.clockText });
    pixelText(this, width / 2, 50, sub, 'small', { color: C.text, lineSpacing: 4 }).setOrigin(0.5, 0);
    const result = CONFIG.results[d.resultId];
    const subH = won ? 8 : 20;
    if (result) pixelText(this, width / 2, 58 + subH + 6, T.endAfter.replace('{result}', result.name), 'small', { color: C.dim });

    // Banter title
    const [top, ...rest] = d.titles;
    let y = 82 + subH;
    const tTitle = pixelText(this, width / 2, 0, top.title.toUpperCase(), 'medium', {
      color: C.signText, wordWrap: { width: width - 40 },
    }).setOrigin(0.5, 0);
    const tLine = pixelText(this, width / 2, 0, top.line, 'small', { color: C.text, wordWrap: { width: width - 40 } })
      .setOrigin(0.5, 0);
    const boxH = 14 + tTitle.height + 8 + tLine.height + 12;
    this.add.rectangle(width / 2, y + boxH / 2, width - pad * 2, boxH, C.button).setStrokeStyle(3, 0x000000);
    tTitle.setY(y + 14).setDepth(1);
    tLine.setY(y + 14 + tTitle.height + 8).setDepth(1);
    y += boxH + 10;

    // Per-mate cards, 2 columns, height from the longest stat list.
    const cols = 2;
    const gap = 8;
    const cardW = (width - pad * 2 - gap) / cols;
    const rows = Math.ceil(d.mates.length / cols);
    const maxLines = Math.max(...d.mates.map((m) => m.stats.length));
    const bottomReserved = 170; // group stats, also-titles, dev line, buttons
    const avail = height - bottomReserved - y;
    const lineH = Math.max(10, Math.min(18, Math.floor((avail / rows - gap - 30) / maxLines)));
    const cardH = 30 + maxLines * lineH;
    d.mates.forEach((m, i) => {
      const cx = pad + (i % cols) * (cardW + gap);
      const cy = y + Math.floor(i / cols) * (cardH + gap);
      this.add.rectangle(cx, cy, cardW, cardH, 0x2a1a10).setOrigin(0).setStrokeStyle(2, m.color);
      this.add.rectangle(cx, cy, 6, cardH, m.color).setOrigin(0);
      pixelText(this, cx + 14, cy + 14, m.name.toUpperCase(), 'medium', { color: hex(m.color) }).setOrigin(0, 0.5);
      m.stats.forEach((st, j) => {
        const ly = cy + 32 + j * lineH;
        pixelText(this, cx + 14, ly, st.label, 'small', { color: C.text }).setOrigin(0, 0.5);
        pixelText(this, cx + cardW - 8, ly, String(st.value), 'small', { color: C.signText }).setOrigin(1, 0.5);
      });
    });
    y += rows * cardH + (rows - 1) * gap + 14;

    // Group stats
    const s = d.stats;
    pixelText(this, width / 2, y, `${T.endKitty} ${money(s.kittySpent)}   ${T.endRounds} ${s.roundsBought}`, 'small',
      { color: C.text });
    y += 16;
    pixelText(this, width / 2, y, `${T.endMissed} ${s.coinsMissed}`, 'small', { color: C.dim });
    y += 20;

    // Other titles
    const also = rest.slice(0, CONFIG.titles.alsoMax).map((t) => t.title);
    if (also.length) {
      pixelText(this, width / 2, y, `${T.endAlso}: ${also.join(', ')}`, 'small', {
        color: C.signText, wordWrap: { width: width - 30 },
      }).setOrigin(0.5, 0);
    }

    pixelText(this, width / 2, height - 98, T.devLine, 'small', { color: C.dim, wordWrap: { width: width - 30 } });

    // Buttons
    const bw = (width - pad * 2 - gap) / 2;
    const by = height - 46;
    button(this, pad + bw / 2, by, T.share, () => this.share(), { w: bw, h: 64, color: 0x2a5d8a, onUp: true });
    button(this, width - pad - bw / 2, by, T.playAgain, () => {
      sfx.play('tap');
      this.scene.start('Result');
    }, { w: bw, h: 64 });
  }

  shareText() {
    const d = this.data_;
    const o = { n: d.pubsDone ?? 0, total: d.pubCount ?? CONFIG.pubs.length, pub: d.pubNumber, name: d.pubName };
    const head = fill(d.outcome === 'closing' ? T.shareClosing : T.shareMood, o);
    const pints = d.mates.map((m) => `${m.name} ${m.stats.find((st) => st.key === 'pints')?.value ?? 0}`).join(', ');
    return `${T.shareTitle.toUpperCase()}. ${head}\n${d.titles[0].title}\nPints: ${pints}\n` +
      `${T.endKitty} ${money(d.stats.kittySpent)}`;
  }

  async share() {
    sfx.play('tap');
    const text = this.shareText();
    const url = `${location.origin}${location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: T.shareTitle, text, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // user closed the share sheet
      }
    }
    const ok = await copyText(`${text}\n${url}`);
    this.toast(ok ? T.copied : T.shareFail);
  }

  toast(msg) {
    const { width, height } = this.scale;
    if (this.toastObj) this.toastObj.destroy();
    const t = pixelText(this, width / 2, height - 130, msg, 'medium', {
      color: C.bubbleText, backgroundColor: C.bubble, padding: { x: 10, y: 8 },
    }).setDepth(50);
    this.toastObj = t;
    this.tweens.add({ targets: t, alpha: 0, delay: 1200, duration: 400, onComplete: () => t.destroy() });
  }
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
