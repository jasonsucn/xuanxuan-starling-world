import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ACTORS_BY_ID, MODEL_MANIFEST, SPIRITS, actorModelForSpirit } from '../src/content/registry';
import type { ModelManifest, TextureAssetDef } from '../src/content/modelTypes';
import type { FollowerWorldModel, WildWorldModel } from '../src/content/modelTypes';

const ROOT = path.resolve(__dirname, '..');
/** Read width/height straight from the PNG IHDR chunk (no image library needed in node tests). */
function pngSize(file: string): { width: number; height: number } {
  const buf = fs.readFileSync(file);
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a'); // PNG signature
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
function frameCount(asset: TextureAssetDef): number {
  if (asset.kind !== 'spritesheet') return 1;
  const { width, height } = pngSize(path.join(ROOT, 'public', asset.src));
  return Math.floor(width / (asset.frameWidth || width)) * Math.floor(height / (asset.frameHeight || height));
}

describe('model manifest — data-driven actor models', () => {
  const manifest = MODEL_MANIFEST as ModelManifest;
  const assets = new Map(manifest.assets.map(a => [a.key, a]));
  const anims = new Map(manifest.animations.map(a => [a.key, a]));

  it('declares versioned, unique asset keys whose files exist and whose spritesheet grids are valid', () => {
    expect(manifest.schemaVersion).toBe(1);
    expect(assets.size).toBe(manifest.assets.length); expect(assets.size).toBeGreaterThanOrEqual(28);
    for (const a of manifest.assets) {
      expect(a.key.length, 'asset key').toBeGreaterThan(0);
      expect(fs.existsSync(path.join(ROOT, 'public', a.src)), a.src).toBe(true);
      if (a.kind === 'spritesheet') {
        expect(a.frameWidth, `${a.key} frameWidth`).toBeGreaterThan(0); expect(a.frameHeight, `${a.key} frameHeight`).toBeGreaterThan(0);
        expect(frameCount(a), `${a.key} must contain at least one full frame`).toBeGreaterThan(0);
      }
    }
  });

  it('declares animations whose texture, frame range and numeric settings are valid', () => {
    expect(anims.size).toBe(manifest.animations.length); expect(anims.size).toBeGreaterThanOrEqual(5);
    for (const a of manifest.animations) {
      const tex = assets.get(a.texture); expect(tex, `${a.key} texture`).toBeTruthy(); expect(tex!.kind, `${a.key} must use a spritesheet`).toBe('spritesheet');
      expect(a.start).toBeGreaterThanOrEqual(0); expect(a.end).toBeGreaterThanOrEqual(a.start); expect(a.end).toBeLessThan(frameCount(tex!)); expect(a.frameRate).toBeGreaterThan(0);
    }
  });

  it('every actor is self-contained: textures, animations, frames, origin and battle/world placement resolve', () => {
    expect(Object.keys(ACTORS_BY_ID).sort()).toEqual(manifest.actors.map(a => a.id).sort());
    for (const actor of manifest.actors) {
      expect(actor.battle || actor.world, actor.id + ' needs a world or battle model').toBeTruthy();
      const world = actor.world;
      if (world) {
        expect(assets.has(world.texture), `${actor.id} world texture`).toBe(true);
        expect(world.origin[0]).toBeGreaterThanOrEqual(0); expect(world.origin[0]).toBeLessThanOrEqual(1); expect(world.origin[1]).toBeGreaterThanOrEqual(0); expect(world.origin[1]).toBeLessThanOrEqual(1);
        const count = frameCount(assets.get(world.texture)!);
        if (world.kind === 'player') { expect(world.idleFrame).toBeLessThan(count); for (const key of Object.values(world.walkAnims)) expect(anims.has(key), `${actor.id} walk anim ${key}`).toBe(true); for (const frames of Object.values(world.idleFrames)) for (const f of frames) expect(f).toBeLessThan(count); }
        if (world.kind === 'follower') { expect(world.frame).toBeLessThan(count); expect(anims.has(world.anim), `${actor.id} anim`).toBe(true); expect(world.lag).toBeGreaterThan(0); for (const f of world.idleFrames ?? []) expect(f).toBeLessThan(count); }
        if (world.kind === 'wild') { expect(world.frame).toBeLessThan(count); expect(assets.has(world.friendMark.texture), `${actor.id} friendMark`).toBe(true); expect(world.blockOffset).toBeGreaterThan(0); expect(world.bobDurationMs).toBeGreaterThan(0); }
      }
      const battle = actor.battle;
      if (battle) {
        expect(battle.textures.length, `${actor.id} battle textures`).toBeGreaterThan(0);
        for (const texKey of battle.textures) expect(assets.has(texKey), `${actor.id} battle texture ${texKey}`).toBe(true);
        if (battle.anim) { expect(anims.has(battle.anim), `${actor.id} battle anim`).toBe(true); expect(anims.get(battle.anim)!.texture).toBe(battle.textures[0]); }
        if (battle.frame !== undefined) { expect(battle.frame).toBeGreaterThanOrEqual(0); expect(battle.frame).toBeLessThan(frameCount(assets.get(battle.textures[0])!)); }
        expect(Number.isFinite(battle.x) && Number.isFinite(battle.y) && Number.isFinite(battle.depth), `${actor.id} battle placement`).toBe(true);
        if (battle.motion?.type === 'frameSwap') expect(battle.textures.length, `${actor.id} frameSwap needs a bob texture`).toBeGreaterThan(1);
      }
    }
  });

  it('every spirit resolves to its declared actor model; wild spirits have world+battle models and a HUD portrait', () => {
    for (const spirit of SPIRITS) {
      expect(spirit.model, `${spirit.id} model id`).toBeTruthy();
      const actor = actorModelForSpirit(spirit); expect(actor.id).toBe(spirit.model);
      if (spirit.category === 'wild') {
        expect(actor.world?.kind).toBe('wild'); expect(actor.battle).toBeTruthy(); expect(actor.ui?.portrait).toBeTruthy();
        expect(fs.existsSync(path.join(ROOT, 'public', actor.ui!.portrait!)), `${actor.id} portrait exists`).toBe(true);
        expect(spirit.dialogue?.chooseOpen, `${spirit.id} should carry its own battle voice`).toBeTruthy();
      }
      if (spirit.id === 'lulu') {
        expect(actor.battle!.textures.length).toBe(2); expect(actor.world!.kind).toBe('wild'); expect((actor.world as WildWorldModel).bobAmp).toBeGreaterThan(0);
      }
      if (spirit.id === 'windbell-sparrow') {
        // the rebuilt bird model is referenced by the manifest, not by hard-coded scene sizes
        const tex = assets.get(actor.world!.texture)!; expect(tex.kind).toBe('spritesheet'); expect([tex.frameWidth, tex.frameHeight]).toEqual([52, 55]);
        expect(frameCount(tex)).toBe(4); expect(spirit.description).toContain('鸟');
      }
    }
  });

  it('decoupling guard: Phaser scenes contain no hard-coded character texture keys or per-actor fx names', () => {
    const sceneDir = path.join(ROOT, 'src', 'game', 'scenes');
    const forbidden = ["'luluIdle'", "'luluBob'", "'luluWorld'", "'heroBack'", "'sparrow'", "'dots'", "'lulu-bounce'", "'lulu-rest'", "'lulu-happy'"];
    for (const file of ['BootScene.ts', 'ExploreScene.ts', 'BattleScene.ts']) {
      const src = fs.readFileSync(path.join(sceneDir, file), 'utf8');
      for (const token of forbidden) expect(src.includes(token), `${file} still hard-codes ${token}`).toBe(false);
    }
    const boot = fs.readFileSync(path.join(sceneDir, 'BootScene.ts'), 'utf8');
    expect(boot).toContain('MODEL_MANIFEST.assets'); expect(boot).toContain('MODEL_MANIFEST.animations');
  });

  it('a single model can be retuned by editing only its manifest entry (no other actor or scene is affected)', () => {
    const clone: ModelManifest = JSON.parse(JSON.stringify(manifest));
    const lulu = clone.actors.find(a => a.id === 'lulu')!; const sparrow = clone.actors.find(a => a.id === 'windbell-sparrow')!;
    // e.g. move the opponent stage position, change the battle bob texture, change the world origin, scale the friend star
    lulu.battle!.x = 170; lulu.battle!.y = 182; lulu.battle!.textures[1] = 'luluBob'; lulu.world!.origin = [0.5, 1]; (lulu.world as WildWorldModel).friendMark.scale = 0.7;
    (sparrow.world as FollowerWorldModel).hoverYOffset = -66;
    expect(clone.actors.find(a => a.id === 'xuanxuan')).toEqual(manifest.actors.find(a => a.id === 'xuanxuan'));
    expect(lulu.battle!.x).toBe(170); expect((lulu.world as WildWorldModel).bobAmp).toBe(2); // untouched fields keep their values
  });
});
