import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { sfx } from '../sfx.js';
import { pixelText, button } from '../ui.js';
import { setIntroSeen } from '../intro.js';
import { loadCrawl, clearCrawl } from '../crawl.js';

const T = CONFIG.text;

export default class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const { width, height } = this.scale;
    const C = CONFIG.display.colors;
    this.add.rectangle(width / 2, height / 2, width, height, C.wall);
    this.add.rectangle(width / 2, height - 90, width, 180, C.floor);

    pixelText(this, width / 2, 150, T.title, 'huge', { color: C.signText, stroke: '#000', strokeThickness: 8 });
    pixelText(this, width / 2, 250, T.subtitle, 'small', { color: C.text });

    // A saved crawl (after any pub): CONTINUE goes to the walk before the next pub.
    const saved = loadCrawl();
    if (!saved) {
      // A wee pint for flavour (no room for it under the CONTINUE button)
      this.add.rectangle(width / 2, 330, 36, 52, C.glass).setStrokeStyle(2, 0x000000);
      this.add.rectangle(width / 2, 354, 30, 40, C.beer).setOrigin(0.5, 1);
      this.add.rectangle(width / 2, 314, 30, 6, C.foam).setOrigin(0.5, 1);
    } else {
      button(this, width / 2, 360, T.continueCrawl.replace('{n}', saved.pubIndex + 1), () => {
        sfx.unlock();
        sfx.play('tap');
        this.scene.start('Walk', { crawl: saved });
      }, { w: 300, h: 72, color: 0x1f6b35, size: 'medium' });
    }

    // START always begins a fresh crawl (the save is cleared once the result is picked).
    button(this, width / 2, saved ? 444 : 430, T.start, () => {
      sfx.unlock();
      sfx.play('tap');
      this.scene.start('Result');
    }, { w: 240, h: saved ? 72 : 84, size: 'large' });

    // Clears the "intro seen" flag and starts: the how-to-play intro runs again in the pub.
    button(this, width / 2, saved ? 522 : 516, T.howToPlay, () => {
      setIntroSeen(false);
      clearCrawl();
      sfx.unlock();
      sfx.play('tap');
      this.scene.start('Result');
    }, { w: 240, h: 64, size: 'small' });

    const mute = button(this, width / 2, saved ? 598 : 596, '', () => {
      sfx.setMuted(!sfx.isMuted());
      sfx.unlock();
      sfx.play('tap');
      label();
    }, { w: 240, h: 60, color: 0x333333, size: 'small' });
    const label = () => mute.label.setText(sfx.isMuted() ? T.muteOn : T.muteOff);
    label();
  }
}
