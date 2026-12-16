// "How did the game go?" Hearts win / Draw / Hibs win. Picks the CONFIG.results modifier for the night.
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { sfx } from '../sfx.js';
import { pixelText, button } from '../ui.js';
import { newCrawl, clearCrawl } from '../crawl.js';

export default class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }

  create() {
    const { width, height } = this.scale;
    const C = CONFIG.display.colors;
    const R = CONFIG.results;
    this.add.rectangle(width / 2, height / 2, width, height, C.wall);
    this.add.rectangle(width / 2, height - 60, width, 120, C.floor);
    pixelText(this, width / 2, 92, R.question, 'large', { color: C.signText, stroke: '#000', strokeThickness: 6 });

    const ids = R.order.filter((id) => R[id]);
    const top = 200;
    const gap = 128;
    ids.forEach((id, i) => {
      const r = R[id];
      const y = top + i * gap;
      button(this, width / 2, y, r.label, () => {
        sfx.unlock();
        sfx.play(id === 'hibs' ? 'splash' : 'till');
        clearCrawl(); // a fresh crawl (saved after pub 1)
        this.scene.start('Pub', { crawl: newCrawl(id) });
      }, { w: 300, h: 84, color: r.color ?? C.button, size: 'large' });
      if (r.blurb) pixelText(this, width / 2, y + 56, r.blurb, 'small', { color: C.text, wordWrap: { width: 320 } });
    });
  }
}
