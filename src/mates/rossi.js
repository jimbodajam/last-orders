// Rossi: the flake. Starts absent (empty seat, "Aye I'll be there in 20"). Peeks round the door
// for a moment now and then (rarer and shorter through the night): tap him to drag him in, miss and
// you get another fake text. Once in, he sometimes stands and puts his jacket on: tap him within a
// short window to sit him down, or he leaves and you're back to door-catching.
import Mate from './Mate.js';
import { CONFIG } from '../config.js';
import { pick, tapHighlight } from '../ui.js';
import { sfx } from '../sfx.js';
import { spriteOrPlaceholder, backgroundZoom } from '../sprites.js';
import { rand, lerp } from '../fx.js';

const L = CONFIG.layout;

export default class Rossi extends Mate {
  constructor(scene, cfg, seat, state) {
    super(scene, cfg, seat, state);
    const d = cfg.door;
    const door = L.door;
    this.captured = 0;
    this.walkouts = 0;
    this.peeksMissed = 0;
    this.peekTimer = rand(d.firstMinSec, d.firstMaxSec);
    this.peeking = 0;
    this.jacketTimer = this.nextJacket();
    this.jacketWindow = 0;
    this.look = 'idle';

    // Head round the door: sits at the door's left edge (the side facing the pub).
    const px = door.x + d.peek.w / 2 + d.peek.dx;
    const py = door.y + door.h / 2;
    // Peek art is cut from the background art (scripts/sprites.mjs scenes), so it's drawn at the same zoom.
    this.peek = spriteOrPlaceholder(scene, px, py, 'rossi_door_peek',
      { w: d.peek.w, h: d.peek.h, color: cfg.color, label: cfg.name, scale: backgroundZoom() }).setDepth(90).setVisible(false);
    this.peekZone = scene.add.zone(door.x + door.w / 2, py, Math.max(d.peek.tapW, CONFIG.display.minTap),
      Math.max(d.peek.tapH, CONFIG.display.minTap)).setDepth(95);
    this.doorHighlight = tapHighlight(scene, door, 91).hoverWith(this.peekZone).setOn(false);
    this.peekZone.on('pointerdown', () => { if (!this.state.over && this.peeking > 0) this.grab(); });

    if (!this.present) this.setPresent(false, cfg.text.absent);
  }

  nextJacket() {
    const j = this.cfg.jacket;
    return rand(j.minSec, j.maxSec);
  }

  update(dt) {
    super.update(dt);
    if (!this.present) {
      if (this.peeking > 0) {
        this.peeking -= dt;
        // tiny bob so he reads as a head poking in
        this.peek.y = L.door.y + L.door.h / 2 + Math.sin(this.scene.time.now / 90) * 2;
        if (this.peeking <= 0) this.missPeek();
      } else {
        this.peekTimer -= dt * this.state.mult('rossiPeek');
        if (this.peekTimer <= 0) this.startPeek();
      }
    } else if (this.jacketWindow > 0) {
      this.jacketWindow -= dt;
      this.body.setAlpha(Math.floor(this.scene.time.now / 150) % 2 ? 0.55 : 1);
      if (this.jacketWindow <= 0) this.leave();
    } else if (this.atTable) {
      this.jacketTimer -= dt * this.pressure;
      if (this.jacketTimer <= 0) this.putJacketOn();
    }
  }

  setLookOnce(look) {
    if (look === this.look) return;
    this.look = look;
    this.setLook(look);
  }

  startPeek() {
    const d = this.cfg.door;
    this.peeking = lerp(d.peekSecStart, d.peekSecEnd, this.state.progress);
    this.peek.setVisible(true);
    this.peekZone.setInteractive();
    this.doorHighlight.setOn(true);
    sfx.play('creak');
  }

  endPeek() {
    this.peeking = 0;
    this.peek.setVisible(false);
    this.peekZone.disableInteractive();
    this.doorHighlight.setOn(false);
    const d = this.cfg.door;
    this.peekTimer = rand(d.minSec, d.maxSec) * lerp(1, d.rarerMult, this.state.progress);
  }

  missPeek() {
    this.endPeek();
    this.peeksMissed++;
    this.say(pick(this.cfg.text.fake), null);
  }

  grab() {
    this.endPeek();
    this.captured++;
    this.setLookOnce('idle');
    this.setPresent(true);
    this.jacketTimer = this.nextJacket();
    this.state.changeMood(this.cfg.door.catchMoodBonus);
    sfx.play('till');
    this.scene.floatText?.(CONFIG.display.width / 2, L.door.y + L.door.h + 20, this.cfg.text.captured, '#ffd27f');
    this.say(pick(this.cfg.text.arrive), 2);
  }

  putJacketOn() {
    this.jacketWindow = this.cfg.jacket.windowSec;
    this.setLookOnce('jacket');
    sfx.play('creak');
    this.say(pick(this.cfg.text.jacket), null);
  }

  /** Intro: his head round the door (no timer, no tap) while the step is up. */
  introDemo(kind, on) {
    if (kind !== 'self') return super.introDemo(kind, on);
    this.peek.setVisible(on || this.peeking > 0);
    this.doorHighlight.setOn(on || this.peeking > 0);
  }

  onTap() {
    if (!this.present) return;
    if (this.jacketWindow > 0) return this.sitDown();
    super.onTap();
  }

  sitDown() {
    this.jacketWindow = 0;
    this.jacketTimer = this.nextJacket();
    this.setLookOnce('idle');
    this.state.changeMood(this.cfg.jacket.sitMoodBonus);
    sfx.play('tap');
    this.say(pick(this.cfg.text.sit), 1.6);
  }

  leave() {
    this.jacketWindow = 0;
    this.walkouts++;
    this.setLookOnce('idle');
    this.state.changeMood(this.cfg.jacket.leaveMoodPenalty);
    this.setPresent(false, this.cfg.text.leave);
    sfx.play('creak');
    this.peekTimer = rand(this.cfg.door.minSec, this.cfg.door.maxSec);
  }

  getStats() {
    const t = this.cfg.text;
    return [
      ...super.getStats(),
      { key: 'captured', label: t.statCaptured, value: this.captured },
      { key: 'walkouts', label: t.statWalkouts, value: this.walkouts },
      { key: 'atClosing', label: t.statAtClosing, value: this.present ? t.yes : t.no, present: this.present },
    ];
  }

  getTitles(stats, state) {
    const v = Object.fromEntries(stats.map((s) => [s.key, s]));
    const T = this.cfg.titles;
    const out = [];
    const shared = super.getTitles(stats, state);
    if (v.captured.value === 0) out.push(T.noShow);
    else if (v.atClosing.present) out.push(T.whisperer);
    if (v.walkouts.value >= T.revolvingDoor.minWalkouts) out.push(T.revolvingDoor);
    return [...shared, ...out.map(({ title, line, priority }) => ({ title, line, priority }))];
  }

  destroy() {
    this.peek.destroy();
    this.peekZone.destroy();
    this.doorHighlight.destroy();
    super.destroy();
  }
}
