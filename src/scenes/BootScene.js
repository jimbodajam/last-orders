import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2, 'LAST ORDERS\n(skeleton)', { fontSize: '28px', color: '#ffd27f', align: 'center' }).setOrigin(0.5);
  }
}
