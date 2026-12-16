import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import { CONFIG } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import ResultScene from './scenes/ResultScene.js';
import PubScene from './scenes/PubScene.js';
import WalkScene from './scenes/WalkScene.js';
import EndScene from './scenes/EndScene.js';

// Canvas text needs the webfont loaded first; don't wait forever if it fails.
const fontReady = Promise.race([
  document.fonts.load(`16px ${CONFIG.display.font}`),
  new Promise((r) => setTimeout(r, 2000)),
]).catch(() => {});

fontReady.then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1a0f0a',
    pixelArt: true,
    width: CONFIG.display.width,
    height: CONFIG.display.height,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 2 },
    scene: [BootScene, TitleScene, ResultScene, PubScene, WalkScene, EndScene],
  });
  if (import.meta.env.DEV) window.__game = game; // for poking at state in devtools
});
