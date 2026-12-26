import Phaser from 'phaser';
import { OPEN_COLLISION_URL, OPEN_MODEL_MANIFEST } from '../registry';

/** Loads the open-world manifest (assets + animations) and the collision grid baked by scripts/bake-art.mjs. */
export class OpenBootScene extends Phaser.Scene {
  constructor() { super('OpenBoot'); }
  preload() {
    for (const asset of OPEN_MODEL_MANIFEST.assets) {
      if (asset.kind === 'spritesheet') { if (!asset.frameWidth || !asset.frameHeight) throw new Error(`Spritesheet ${asset.key} 缺少 frameWidth/frameHeight`); this.load.spritesheet(asset.key, asset.src, { frameWidth: asset.frameWidth, frameHeight: asset.frameHeight }); }
      else this.load.image(asset.key, asset.src);
    }
    this.load.json('openCollision', OPEN_COLLISION_URL);
  }
  create() {
    for (const anim of OPEN_MODEL_MANIFEST.animations) this.anims.create({ key: anim.key, frames: this.anims.generateFrameNumbers(anim.texture, { start: anim.start, end: anim.end }), frameRate: anim.frameRate, repeat: anim.repeat });
    // procedural ambient particle textures
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xfff3b8, 1).fillRect(0, 0, 2, 2); g.generateTexture('mote', 2, 2); g.clear();
    g.fillStyle(0xffd6df, 1).fillRect(0, 0, 3, 1).fillRect(1, 1, 1, 1).generateTexture('petal', 3, 2); g.clear();
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 1, 1); g.generateTexture('px', 1, 1); g.destroy();
    this.time.delayedCall(0, () => this.game.events.emit('open:booted'));
  }
}
