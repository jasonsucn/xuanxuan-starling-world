import Phaser from 'phaser';
import { bus } from '../../app/bus';
import { MODEL_MANIFEST } from '../../content/registry';

/**
 * Loads every texture and animation declared in model-manifest.json. This file contains no per-character keys, frame
 * sizes or animation ranges: tuning a model or adding a new actor is a manifest + art-bake change, not a scene change.
 */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    for (const asset of MODEL_MANIFEST.assets) {
      if (asset.kind === 'spritesheet') {
        if (!asset.frameWidth || !asset.frameHeight) throw new Error(`Spritesheet ${asset.key} is missing frameWidth/frameHeight`);
        this.load.spritesheet(asset.key, asset.src, { frameWidth: asset.frameWidth, frameHeight: asset.frameHeight });
      } else {
        this.load.image(asset.key, asset.src);
      }
    }
  }

  create() {
    for (const anim of MODEL_MANIFEST.animations) {
      this.anims.create({
        key: anim.key,
        frames: this.anims.generateFrameNumbers(anim.texture, { start: anim.start, end: anim.end }),
        frameRate: anim.frameRate, repeat: anim.repeat,
      });
    }
    // Tiny procedural ambient textures (not character models): a sunlit mote and a drifting petal.
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xfff2b0, 1).fillRect(0, 0, 2, 2); g.generateTexture('mote', 2, 2); g.clear();
    g.fillStyle(0xffd6df, 1).fillRect(0, 0, 2, 1).fillRect(1, 1, 1, 1); g.generateTexture('petal', 3, 2); g.destroy();
    this.time.delayedCall(0, () => bus.emit('game:ready', undefined));
  }
}
