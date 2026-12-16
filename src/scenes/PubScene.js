// One pub of the crawl (~60s). Generic over the mate registry and the pub rules: no per-mate or
// per-pub code here. Gets the crawl object (src/crawl.js) and hands it on: to the Walk scene after
// each pub (saved), or to the End scene after the last pub / when mood hits zero.
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { GameState } from '../state.js';
import { newCrawl, saveCrawl, clearCrawl } from '../crawl.js';
import { computeSeats } from '../seats.js';
import { createMates } from '../mates/index.js';
import { spriteOrPlaceholder, pubBackground, backgroundZoom } from '../sprites.js';
import { sfx } from '../sfx.js';
import { pixelText, pick, tapHighlight } from '../ui.js';
import { EventDirector } from '../events.js';
import { DevCameo } from '../dev.js';
import { collectTitles } from '../titles.js';
import { Intro, introSeen } from '../intro.js';

const D = CONFIG.display;
const C = D.colors;
const L = CONFIG.layout;
const T = CONFIG.text;

const statMap = (stats) => Object.fromEntries(stats.map((st) => [st.key, st.value]));
const money = (v) => `£${Number.isInteger(Math.round(v * 100) / 100) ? Math.round(v) : v.toFixed(2)}`;

export default class PubScene extends Phaser.Scene {
  constructor() { super('Pub'); }

  init(data) {
    this.crawl = data?.crawl ?? newCrawl(data?.resultId);
    this.pubIndex = this.crawl.pubIndex;
    this.resultId = this.crawl.resultId;
  }

  create() {
    this.pub = CONFIG.pubs[this.pubIndex];
    const s = this.state = new GameState({ pub: this.pub, pubIndex: this.pubIndex, resultId: this.resultId, crawl: this.crawl });
    this.coins = [];
    this.nextChipIn = CONFIG.kitty.chipIn.firstDelaySec;
    this.ruleTicker = s.rules.length ? T.ruleTicker.replace('{rules}', s.rules.map((r) => r.name).join(' + ')) : '';

    const { seats, tables } = computeSeats(CONFIG.mates.length, { mirror: s.has('mirror') });
    this.drawPub(tables);
    this.drawHud();
    this.mates = createMates(this, s, seats, this.pubIndex > 0 ? this.crawl.carry : null);
    // Baselines for this pub's tally on the walk screen.
    this.startStats = this.mates.map((m) => statMap(m.getStats()));
    this.startGroup = { ...s.stats };
    this.events = new EventDirector(this);
    // Developer cameo: code and config kept, hidden until CONFIG.layout.dev.show (end of the bar).
    this.dev = L.dev.show ? new DevCameo(this) : null;
    // Lay everything out once (icons, meters) so the paused intro shows a real-looking pub.
    for (const m of this.mates) m.update(0);
    this.updateHud();
    // One-time intro on tutorial pubs: the round is paused until it's done.
    // Pub 1 of a fresh crawl only.
    const ruleBanner = () => { const b = s.rules.map((r) => r.banner).filter(Boolean)[0]; if (b) this.showBanner(b, 2400); };
    this.intro = this.pub.tutorial && this.pubIndex === 0 && !introSeen()
      ? new Intro(this, () => { this.intro = null; ruleBanner(); }) : null;
    if (!this.intro) ruleBanner();
    this.setTicker(this.ruleTicker, C.dim);
  }

  setTicker(text, color = C.text) {
    if (this.ticker.text !== text) this.ticker.setText(text);
    this.ticker.setColor(color).setVisible(!!text);
  }

  // ------------------------------------------------------------------ scenery

  drawPub(tables) {
    const { width, height } = this.scale;
    // pub_NN art, else tinted pub_background, else a flat tinted colour (sprites.js decides).
    const bg = pubBackground(this, this.pub, this.pubIndex);
    const floorY = L.bar.y + L.bar.h; // where the wall meets the floor: bar and door stand on it
    if (bg.type === 'Rectangle') {
      // No art: add a darker floor and tinsel over the flat colour.
      this.add.rectangle(width / 2, (floorY + height) / 2, width, height - floorY, C.floor, 0.7);
      const ty = (L.moodBar.y + L.moodBar.h + L.bar.y) / 2;
      for (let x = 0; x < width; x += 24) {
        this.add.circle(x + 12, ty + (x % 48 ? 2 : -2), 3, x % 48 ? 0xd94040 : 0x40b040);
      }
    }
    const painted = bg.type === 'Rectangle' ? {} : L.backgroundArt;
    if (bg.type !== 'Rectangle') {
      // Zoom/shift the art so its wall-floor line lands on floorY, still covering the screen.
      const artFloor = L.backgroundArt.floorY;
      const s = backgroundZoom();
      bg.setDisplaySize(width * s, height * s).setPosition(-(width * s - width) / 2, floorY - artFloor * s);
    }

    // Bar (left): shelf of bottles on the wall, counter with taps standing on the floor. Tap = full round.
    const b = L.bar;
    const ct = floorY - b.counterH; // counter top
    const shelfY = b.y + 34;
    if (!painted.paintedBar) {
    const bottleCols = [0x2f6b3a, 0x8a3a1c, 0xd8c070, 0x3a4f8a, 0x6b2a4a, 0x2f6b3a];
    for (let i = 0; i < 6; i++) {
      const bx = b.x + 10 + i * 12;
      this.add.rectangle(bx, shelfY - 9, 8, 16, bottleCols[i]).setStrokeStyle(2, 0x000000);
      this.add.rectangle(bx, shelfY - 20, 4, 6, bottleCols[i]).setStrokeStyle(1, 0x000000);
    }
    this.add.rectangle(b.x + b.w / 2, shelfY + 2, b.w, 6, 0x3e2413).setStrokeStyle(2, 0x000000);
    for (let i = 0; i < 3; i++) {
      const tx = b.x + 20 + i * 20;
      this.add.rectangle(tx, ct - 14, 6, 20, 0xc0c0c0).setStrokeStyle(2, 0x000000);
      this.add.rectangle(tx, ct - 26, 10, 6, [0xd94040, 0xffd27f, 0x40b040][i]).setStrokeStyle(2, 0x000000);
    }
    this.add.rectangle(b.x + b.w / 2, (ct + floorY) / 2, b.w, b.counterH, C.bar).setStrokeStyle(3, 0x000000);
    this.add.rectangle(b.x + b.w / 2, ct + 3, b.w, 8, 0x8a5a36).setStrokeStyle(2, 0x000000); // counter top
    }
    const lbl = painted.paintedBar ? { stroke: '#000', strokeThickness: 4 } : {};
    pixelText(this, b.x + b.w / 2, ct + 30, T.barHint, 'small', { color: C.text, ...lbl });
    this.roundPriceText = pixelText(this, b.x + b.w / 2, ct + 46, '', 'small', { color: C.signText, ...lbl });
    this.barZone = this.add.zone(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, D.minTap), Math.max(b.h, D.minTap))
      .setInteractive();
    this.barHighlight = tapHighlight(this, b.highlight).hoverWith(this.barZone);
    this.barZone.on('pointerdown', () => { this.barHighlight.flash(); this.buyRound(); });

    // Door (right): frame, two panels, window, handle, step on the floor
    const d = L.door;
    const fr = d.frame;
    if (!painted.paintedDoor) {
    this.add.rectangle(d.x + d.w / 2, d.y + d.h / 2, d.w, d.h, 0x3e2413).setStrokeStyle(3, 0x000000); // frame
    this.add.rectangle(d.x + d.w / 2, d.y + fr + (d.h - fr) / 2, d.w - fr * 2, d.h - fr, C.door).setStrokeStyle(2, 0x000000);
    this.add.rectangle(d.x + d.w / 2, d.y + fr + 26, d.w - fr * 2 - 16, 36, 0x9fc6d8, 0.6).setStrokeStyle(2, 0x000000);
    this.add.rectangle(d.x + d.w / 2, d.y + fr + 86, d.w - fr * 2 - 16, 40, 0x000000, 0).setStrokeStyle(2, 0x1d2f1a);
    this.add.circle(d.x + fr + 8, d.y + d.h / 2 + 10, 4, 0xffd27f).setStrokeStyle(1, 0x000000);
    this.add.rectangle(d.x + d.w / 2, floorY - 2, d.w + 4, 5, 0x5a3720).setStrokeStyle(2, 0x000000); // step
    }

    // Tables (drawn in front of the mates in their row, behind their pints)
    for (const t of tables) {
      const depth = 12 + t.row * 10;
      const th = L.tables.h;
      this.add.rectangle((t.x0 + t.x1) / 2, t.y, t.x1 - t.x0, th, C.table).setStrokeStyle(3, C.tableEdge).setDepth(depth);
      this.add.rectangle((t.x0 + t.x1) / 2, t.y - th / 2 + 4, t.x1 - t.x0 - 6, 4, 0x8a5a36).setDepth(depth);
    }
  }

  drawHud() {
    const { width } = this.scale;
    // Top bar: kitty | pub name | clock
    const tb = L.topBar;
    const y = tb.h / 2;
    this.add.rectangle(width / 2, y, width, tb.h, tb.color).setStrokeStyle(3, 0x000000).setDepth(149);
    pixelText(this, 8, 9, T.kitty, 'small', { color: C.dim }).setOrigin(0, 0.5).setDepth(150);
    this.kittyText = pixelText(this, 8, 24, '', 'medium', { color: C.text }).setOrigin(0, 0.5).setDepth(150);
    // Pub name between the kitty and the clock (long names wrap onto two lines).
    const nb = tb.name;
    pixelText(this, nb.x, y + 1, this.pub.name.toUpperCase(), 'small', { color: C.signText, wordWrap: { width: nb.wrap }, lineSpacing: 4 })
      .setDepth(150);
    this.clockText = pixelText(this, width - 8, y + 1, '', 'medium', { color: C.signText }).setOrigin(1, 0.5).setDepth(150);

    // Mood bar: full width under the top bar, label on top of it
    const mb = L.moodBar;
    const my = mb.y + mb.h / 2;
    this.moodBg = this.add.rectangle(mb.pad, my, width - mb.pad * 2, mb.h, 0x000000).setOrigin(0, 0.5)
      .setStrokeStyle(2, 0x000000).setDepth(150);
    this.moodFill = this.add.rectangle(mb.pad + 2, my, width - mb.pad * 2 - 4, mb.h - 4, C.good).setOrigin(0, 0.5).setDepth(151);
    pixelText(this, mb.pad + 6, my + 1, T.mood, 'small', { color: '#ffffff', stroke: '#000', strokeThickness: 3 })
      .setOrigin(0, 0.5).setDepth(152);

    // Event banners + ticker: the strip under the tables
    this.banner = pixelText(this, L.banner.x, L.banner.y, '', 'medium', { color: C.signText, stroke: '#000', strokeThickness: 5 })
      .setDepth(160).setVisible(false);
    this.ticker = pixelText(this, L.eventTicker.x, L.eventTicker.y, '', 'small', { stroke: '#000', strokeThickness: 4 })
      .setDepth(150).setVisible(false);
  }

  updateHud() {
    const s = this.state;
    const frac = s.mood / CONFIG.mood.max;
    this.moodFill.scaleX = frac;
    this.moodFill.fillColor = s.mood > 60 ? C.good : s.mood > CONFIG.mood.lowWarn ? C.warn : C.bad;
    if (s.mood <= CONFIG.mood.lowWarn) this.moodFill.setAlpha(0.5 + 0.5 * Math.abs(Math.sin(this.time.now / 120)));
    else this.moodFill.setAlpha(1);

    this.kittyText.setText(money(s.kitty));
    this.kittyText.setColor(s.skint ? (Math.floor(this.time.now / 250) % 2 ? '#e0453a' : C.text) : C.text);
    this.clockText.setText(s.clockText);
    const n = this.mates.filter((m) => m.atTable).length;
    this.roundPriceText.setText(money(s.roundPrice(n)));
  }

  floatText(x, y, str, color = C.text) {
    const t = pixelText(this, x, y, str, 'medium', { color, stroke: '#000', strokeThickness: 4 }).setDepth(170);
    t.x = Math.max(t.width / 2 + 4, Math.min(this.scale.width - t.width / 2 - 4, x)); // keep it on screen
    this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------------ buying

  /** Buy one pint for `mate` from the kitty. Returns true if bought. */
  buyPint(mate) {
    const s = this.state;
    if (s.over || !mate.atTable) return false;
    if (s.has('roundsOnly')) {
      // "Rounds only" rule: point them at the bar.
      sfx.play('tap');
      mate.say(pick(T.roundsOnly), 1.4);
      this.barHighlight.flash();
      return false;
    }
    if (!s.spend(s.pintPrice)) return this.skintFeedback(mate);
    s.stats.pintsBought++;
    mate.givePint(false);
    s.changeMood(CONFIG.mood.pintBonus);
    sfx.play('pour');
    this.floatText(this.kittyText.x + 64, L.moodBar.y + 24, `-${money(s.pintPrice)}`, '#e0453a');
    return true;
  }

  /** Full round from the bar for everyone at the table: discounted, with a mood bonus. */
  buyRound() {
    const s = this.state;
    if (s.over) return false;
    const drinkers = this.mates.filter((m) => m.atTable);
    if (!drinkers.length) return false;
    const cost = s.roundPrice(drinkers.length);
    if (!s.spend(cost)) return this.skintFeedback(null);
    s.stats.roundsBought++;
    s.stats.pintsBought += drinkers.length;
    for (const m of drinkers) m.givePint(true);
    s.changeMood(CONFIG.mood.roundBonus);
    sfx.play('till');
    sfx.play('pour');
    const bonus = this.events.onRound();
    this.floatText(L.bar.x + L.bar.w + 60, L.bar.y + 60, bonus ?? pick(T.roundCheer), C.signText);
    if (bonus) this.cameras.main.flash(200, 255, 210, 127);
    this.floatText(this.kittyText.x + 64, L.moodBar.y + 24, `-${money(cost)}`, '#e0453a');
    return true;
  }

  skintFeedback(mate) {
    sfx.play('tap');
    if (mate) mate.say(pick(T.skint), 1.2);
    else this.floatText(L.bar.x + L.bar.w + 60, L.bar.y + 60, pick(T.skint), '#e0453a');
    this.cameras.main.shake(120, 0.004);
    return false;
  }

  // ------------------------------------------------------------------ chip-in coins

  /** Where a chip-in coin floats over a mate's head. */
  coinPos(mate) {
    return { x: mate.bodyX + L.coin.dx * mate.size, y: mate.bodyTop + L.coin.dy * mate.size };
  }

  /** Coin + amount label as one container (also used by the intro). */
  drawCoin(x, y, amount) {
    const c = this.add.container(x, y);
    const coin = spriteOrPlaceholder(this, 0, 0, 'coin', { w: L.coin.size, h: L.coin.size, color: 0xffd23f, label: '' });
    for (const o of coin.list || []) if (o.type === 'Text') o.setVisible(false);
    const label = pixelText(this, 0, -L.coin.size / 2 - 10, money(amount), 'small', {
      color: '#ffd23f', stroke: '#000', strokeThickness: 4,
    });
    c.add([coin, label]);
    c.coin = coin;
    return c;
  }

  spawnChipIn() {
    const who = this.mates.filter((m) => m.atTable);
    if (!who.length) return;
    const mate = pick(who);
    const amount = pick(CONFIG.kitty.chipIn.amounts);
    const { x, y } = this.coinPos(mate);
    const coin = this.drawCoin(x, y, amount).setDepth(110);
    const zone = this.add.zone(x, y - 6, L.coin.tap, L.coin.tap).setInteractive().setDepth(112);
    const entry = { coin, zone, life: CONFIG.kitty.chipIn.lifetimeSec, amount };
    this.tweens.add({ targets: coin, y: '-=6', duration: 300, yoyo: true, repeat: -1 });
    zone.on('pointerdown', () => {
      if (this.state.over) return;
      this.state.addKitty(amount);
      sfx.play('coin');
      this.floatText(x, y - 20, `+${money(amount)}`, '#ffd23f');
      this.removeCoin(entry);
    });
    this.coins.push(entry);
  }

  removeCoin(entry) {
    entry.coin.destroy();
    entry.zone.destroy();
    this.coins = this.coins.filter((c) => c !== entry);
  }

  updateCoins(dt) {
    for (const c of [...this.coins]) {
      c.life -= dt;
      if (c.life < 0.8) c.coin.setAlpha(Math.floor(this.time.now / 100) % 2 ? 0.3 : 1);
      if (c.life <= 0) {
        this.state.stats.coinsMissed++;
        this.removeCoin(c);
      }
    }
    this.nextChipIn -= dt;
    if (this.nextChipIn <= 0) {
      this.spawnChipIn();
      const k = CONFIG.kitty.chipIn;
      const rampT = this.state.progress;
      const mult = 1 + (k.intervalRampMult - 1) * rampT;
      this.nextChipIn = Phaser.Math.FloatBetween(k.intervalMinSec, k.intervalMaxSec) * mult * this.state.mult('chipInInterval');
    }
  }

  // ------------------------------------------------------------------ loop

  update(time, delta) {
    const s = this.state;
    if (s.over || this.intro) return; // paused while the intro is up
    const dt = Math.min(delta / 1000, 0.1);

    for (const m of this.mates) m.update(dt);
    this.updateCoins(dt);

    // Group mood
    const M = CONFIG.mood;
    const k = s.difficulty * s.mult('moodDrain');
    const neglected = this.mates.filter((m) => m.isNeglected).length;
    const anyEmpty = this.mates.some((m) => m.atTable && m.isEmpty);
    let dMood = -neglected * M.emptyDrainPerSec * k;
    if (s.skint) dMood -= M.skintDrainPerSec * k;
    if (!anyEmpty && !s.skint) dMood += M.allFullRegenPerSec;
    s.changeMood(dMood * dt);

    this.events.update(dt);
    this.dev?.update(dt);

    const outcome = s.update(dt);
    this.updateHud();
    if (outcome) this.endRound(outcome);
  }

  showBanner(text, ms) {
    this.banner.setText(text).setVisible(true).setScale(0.5);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 250, ease: 'Back.Out' });
    this.bannerTimer?.remove();
    this.bannerTimer = this.time.delayedCall(ms, () => this.banner.setVisible(false));
  }

  // ------------------------------------------------------------------ end

  /** This pub's summary for the walk screen: pints, spend, and the notable stat changes. */
  makeTally() {
    const K = CONFIG.crawl;
    let pints = 0;
    const lines = [];
    this.mates.forEach((m, i) => {
      const before = this.startStats[i];
      for (const st of m.getStats()) {
        const d = typeof st.value === 'number' ? st.value - (before[st.key] ?? 0) : 0;
        if (st.key === 'pints') pints += d;
        else if (d > 0 && !K.tallySkip.includes(st.key)) lines.push(`${m.name}: ${st.label} +${d}`);
      }
    });
    return {
      pubIndex: this.pubIndex,
      pubName: this.pub.name,
      pints,
      spent: this.state.stats.kittySpent - (this.startGroup.kittySpent ?? 0),
      lines: lines.slice(0, K.tallyMax),
      freshAir: K.freshAirMood,
    };
  }

  endRound(outcome) {
    const s = this.state;
    const crawl = this.crawl;
    const nextPub = outcome === 'closing' && !s.isLastPub;
    for (const c of [...this.coins]) this.removeCoin(c);
    for (const m of this.mates) m.clearBubble();
    this.setTicker('');
    sfx.play(outcome === 'closing' ? 'bell' : 'splash');
    this.showBanner(nextPub ? T.pubDone : outcome === 'closing' ? T.closing : T.moodZero, 2000);
    this.add.zone(0, 0, this.scale.width, this.scale.height).setOrigin(0).setInteractive().setDepth(300); // eat taps

    if (nextPub) {
      // On to the next pub: carry everything over and save, so the crawl survives a locked phone.
      crawl.tally = this.makeTally();
      crawl.pubIndex = this.pubIndex + 1;
      crawl.kitty = s.kitty;
      crawl.mood = Math.min(CONFIG.mood.max, s.mood + CONFIG.crawl.freshAirMood);
      crawl.stats = { ...s.stats };
      crawl.carry = Object.fromEntries(this.mates.map((m) => [m.id, m.getCarry()]));
      saveCrawl(crawl);
      this.time.delayedCall(1800, () => this.scene.start('Walk', { crawl }));
      return;
    }

    clearCrawl();
    const data = {
      outcome,
      clockText: s.clockText,
      resultId: this.resultId,
      pubsDone: this.pubIndex + (outcome === 'closing' ? 1 : 0),
      pubCount: s.pubCount,
      pubNumber: this.pubIndex + 1,
      pubName: this.pub.name,
      mates: this.mates.map((m) => ({ id: m.id, name: m.name, color: m.cfg.color, stats: m.getStats(), present: m.present })),
      titles: collectTitles(this.mates, s),
      stats: { ...s.stats },
    };
    this.time.delayedCall(1800, () => this.scene.start('End', data));
  }
}
