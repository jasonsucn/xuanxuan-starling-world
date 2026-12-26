import Phaser from 'phaser';
import { bus, type ExploreSnapshot, type InteractableSnapshot } from '../../app/bus';
import { WORLD_MAP, pathY, regionAt, SPIRITS_BY_ID, LULU, actorModel, actorModelForSpirit } from '../../content/registry';
import type { MapInteractable } from '../../content/registry';
import type { FollowerWorldModel, PlayerWorldModel, WildWorldModel } from '../../content/modelTypes';
import type { SpiritDefinition } from '../../content/types';

const GRASS_POS: [number, number][] = [[160, 246], [286, 239], [402, 245], [512, 236], [590, 205], [812, 236], [1000, 241], [1058, 253], [1110, 218], [1150, 242], [1248, 260], [1320, 250], [1386, 235]];
const FLOWER_POS: [number, number][] = [[64, 233], [230, 236], [306, 238], [360, 240], [470, 245], [820, 242], [986, 246], [1084, 257], [1276, 258], [1360, 252], [1418, 224]];
const BUTTERFLY_POS: [number, number, number, number][] = [[356, 182, 0.7, 0], [248, 206, 0.5, 1], [1044, 196, 0.6, 2], [1228, 186, 0.5, 0], [886, 176, 0.7, 2]];

interface ExploreInit { x?: number; offsetY?: number; friendIds?: string[]; locked?: boolean; }
type Dir = 'left' | 'right' | 'up' | 'down';
interface WildObject { interactable: MapInteractable; spirit: SpiritDefinition; model: WildWorldModel; sprite: Phaser.GameObjects.Sprite; mark: Phaser.GameObjects.Image; friend: boolean; }

/**
 * The playable 3-screen Rongrong Meadow: camera, tile-free path-band movement, following companions, wild star spirit.
 * All character looks and frame layouts come from model-manifest.json through the typed actor models below; this scene
 * owns movement, interaction and ambience only, so re-drawing or re-rigging one model does not touch this file.
 */
export class ExploreScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Sprite;
  private yaya!: Phaser.GameObjects.Sprite;
  private sparrow!: Phaser.GameObjects.Sprite;
  private wilds: WildObject[] = [];
  private rotor!: Phaser.GameObjects.Image;
  private grass: { img: Phaser.GameObjects.Image; x: number; y: number; phase: number }[] = [];
  private flowers: { img: Phaser.GameObjects.Image; x: number; y: number; phase: number }[] = [];
  private butterflies: { img: Phaser.GameObjects.Image; x: number; y: number; sp: number; ph: number; variant: number }[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private virtualDirs = new Set<Dir>();
  private disposers: (() => void)[] = [];
  private heroX = 138; private offsetY = 0; private heroY = 0; private camX = 0;
  private dir: Dir = 'down'; private lastMoveDir: 'left' | 'right' = 'right';
  private moving = false; private stepPhase = 0; private walkTime = 0;
  private yayaX = 107; private yayaTime = 0; private sparrowX = 112;
  private friendIds = new Set<string>(); private locked = false; private autoTargetX: number | null = null;
  private snapTimer = 0; private lastSnapKey = ''; private timeAcc = 0; private lastAnimKey = '';
  private heroModel!: PlayerWorldModel; private yayaModel!: FollowerWorldModel; private sparrowModel!: FollowerWorldModel;

  constructor() { super('Explore'); }

  init(data: ExploreInit) {
    const start = WORLD_MAP.start; const x = Number.isFinite(data?.x) ? data!.x! : start.x;
    this.heroX = Math.max(WORLD_MAP.walk.xMin, Math.min(WORLD_MAP.walk.xMax, x));
    this.offsetY = Math.max(WORLD_MAP.walk.offsetMin, Math.min(WORLD_MAP.walk.offsetMax, data?.offsetY ?? start.offsetY));
    this.locked = data?.locked === true; this.friendIds = new Set(data?.friendIds ?? []);
    this.dir = 'down'; this.lastMoveDir = 'right'; this.moving = false; this.autoTargetX = null; this.virtualDirs.clear(); this.grass = []; this.flowers = []; this.butterflies = []; this.disposers = []; this.wilds = [];
  }

  private resolveModels() {
    const hero = actorModel('xuanxuan').world; if (!hero || hero.kind !== 'player') throw new Error('xuanxuan needs a player world model');
    const yaya = actorModel('yaya').world; if (!yaya || yaya.kind !== 'follower') throw new Error('yaya needs a follower world model');
    const bird = actorModel('windbell-sparrow').world; if (!bird || bird.kind !== 'follower') throw new Error('windbell-sparrow needs a follower world model');
    this.heroModel = hero; this.yayaModel = yaya; this.sparrowModel = bird;
  }

  create() {
    this.resolveModels();
    const cam = this.cameras.main;
    this.add.image(0, 0, 'world').setOrigin(0, 0).setDepth(0);
    cam.setBounds(0, 0, WORLD_MAP.size[0], WORLD_MAP.size[1]);

    // windmill rotor & swaying plants / flowers / butterflies (all baked from the approved pixel generator)
    this.rotor = this.add.image(770, 82, 'rotor0').setOrigin(36 / 72, 36 / 72).setDepth(1);
    GRASS_POS.forEach(([x, y], i) => this.grass.push({ img: this.add.image(x, y, 'grass0').setOrigin(21 / 42, 1).setDepth(2 + i * 0.0001), x, y, phase: (i * 1.37) % 6.28 }));
    FLOWER_POS.forEach(([x, y], i) => this.flowers.push({ img: this.add.image(x, y, 'flower0').setOrigin(12 / 24, 1).setDepth(2 + i * 0.0001), x, y, phase: (i * 1.1) % 6.28 }));
    BUTTERFLY_POS.forEach(([x, y, sp, variant], i) => this.butterflies.push({ img: this.add.image(x, y, `butterfly${variant}-0`).setDepth(8), x, y, sp: sp * 1.1, ph: i * 1.9 + 0.4, variant: variant % 3 }));

    // ambient screen-space motes & drifting petals
    this.add.particles(0, 0, 'mote', {
      x: { min: -10, max: 490 }, y: { min: 120, max: 258 }, lifespan: { min: 2600, max: 4800 }, speedX: { min: 2, max: 9 }, speedY: { min: -7, max: -2 },
      scale: { min: 0.55, max: 1.2 }, alpha: { start: 0, end: 0.62 }, frequency: 330, quantity: 1, blendMode: 'ADD'
    }).setScrollFactor(0).setDepth(20);
    this.add.particles(0, 0, 'petal', {
      x: { min: 0, max: 480 }, y: { min: 40, max: 190 }, lifespan: { min: 4200, max: 7000 }, speedX: { min: 8, max: 17 }, speedY: { min: 5, max: 12 },
      rotate: { min: 0, max: 360 }, scale: { min: 0.7, max: 1.25 }, alpha: { start: 0.75, end: 0.35 }, frequency: 720, quantity: 1
    }).setScrollFactor(0).setDepth(19);

    // hero + following companions (all from model-manifest actors)
    this.heroY = pathY(this.heroX) + this.offsetY; this.yayaX = this.heroX + this.yayaModel.initialOffset; this.sparrowX = this.heroX + this.sparrowModel.initialOffset;
    const hm = this.heroModel, ym = this.yayaModel, bm = this.sparrowModel;
    this.hero = this.add.sprite(this.heroX, this.heroY, hm.texture, hm.idleFrame).setOrigin(hm.origin[0], hm.origin[1]).setDepth(hm.depth);
    this.yaya = this.add.sprite(this.yayaX, pathY(this.yayaX) + (ym.groundOffsetY ?? 0), ym.texture, ym.frame).setOrigin(ym.origin[0], ym.origin[1]).setDepth(ym.depth);
    this.sparrow = this.add.sprite(this.sparrowX, this.heroY + (bm.hoverYOffset ?? -50), bm.texture, bm.frame).setOrigin(bm.origin[0], bm.origin[1]).setDepth(bm.depth);
    this.sparrow.play(bm.anim);

    // data-driven wild spirits: every map interactable with kind=wild gets its spirit's manifest model, bob tween,
    // friend-star badge and friend state from the generic progress.friendIds set.
    for (const it of WORLD_MAP.interactables) {
      if (it.kind !== 'wild' || !it.spiritId) continue;
      const spirit = SPIRITS_BY_ID[it.spiritId] ?? LULU; const world = actorModelForSpirit(spirit).world;
      if (!world || world.kind !== 'wild') throw new Error(`${spirit.id} needs a wild world model for map interactable ${it.id}`);
      const wx = it.x, wy = pathY(wx) + (it.yOffset ?? 0); const friend = this.friendIds.has(spirit.id); const fm = world.friendMark;
      const sprite = this.add.sprite(wx, wy, world.texture, world.frame).setOrigin(world.origin[0], world.origin[1]).setDepth(world.depth);
      const mark = this.add.image(wx, wy + fm.offsetY, fm.texture).setScale(fm.scale).setDepth(world.depth + 4).setVisible(friend);
      this.tweens.add({ targets: sprite, y: wy - world.bobAmp, duration: world.bobDurationMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: mark, angle: 360, duration: fm.rotateMs, repeat: -1 });
      this.wilds.push({ interactable: it, spirit, model: world, sprite, mark, friend });
    }
    this.wilds.sort((a, b) => a.interactable.x - b.interactable.x);

    // keyboard
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    const onKey = (event: KeyboardEvent) => {
      if (this.locked) return;
      const k = event.key.toLowerCase();
      if ([' ', 'e', 'enter'].includes(k)) {
        const dais = WORLD_MAP.interactables.find(i => i.id === 'star-dais');
        if (dais && this.heroY > 240 && Math.abs(this.heroX - dais.x) < 120) { const now = this.time.now; if (now - ((this as any)._lastKeyInteract ?? 0) > 600) { (this as any)._lastKeyInteract = now; bus.emit('explore:interact-request', undefined); } return; }
        const now = this.time.now; if (now - ((this as any)._lastKeyInteract ?? 0) < 220) return; (this as any)._lastKeyInteract = now; bus.emit('explore:interact-request', undefined);
      }
    };
    this.input.keyboard!.on('keydown', onKey);
    this.events.once('shutdown', () => { this.input.keyboard?.off('keydown', onKey); this.disposers.forEach(d => d()); this.disposers = []; });
    this.input.keyboard!.addCapture([Phaser.Input.Keyboard.KeyCodes.SPACE, Phaser.Input.Keyboard.KeyCodes.UP, Phaser.Input.Keyboard.KeyCodes.DOWN, Phaser.Input.Keyboard.KeyCodes.LEFT, Phaser.Input.Keyboard.KeyCodes.RIGHT]);

    // bus subscriptions (cleaned up on scene shutdown)
    this.disposers.push(bus.on('explore:virtual-dir', ({ dir, pressed }) => { if (pressed) { this.virtualDirs.add(dir); if (this.autoTargetX != null) this.autoTargetX = null; } else this.virtualDirs.delete(dir); }));
    this.disposers.push(bus.on('explore:interact-request', () => this.requestInteract()));
    this.disposers.push(bus.on('explore:lock', locked => { this.locked = locked; if (locked) { this.virtualDirs.clear(); this.autoTargetX = null; } this.emitSnapshot(true); }));
    this.disposers.push(bus.on('debug:teleport', x => { if (!Number.isFinite(x)) return; this.heroX = Math.max(WORLD_MAP.walk.xMin, Math.min(WORLD_MAP.walk.xMax, x)); this.offsetY = 0; this.heroY = pathY(this.heroX); this.yayaX = this.heroX + this.yayaModel.initialOffset; this.sparrowX = this.heroX + this.sparrowModel.initialOffset; this.camX = Math.max(0, Math.min(WORLD_MAP.size[0] - 480, this.heroX - 172)); this.cameras.main.scrollX = Math.round(this.camX); this.emitSnapshot(true); }));
    this.camX = Math.max(0, Math.min(WORLD_MAP.size[0] - 480, this.heroX - 172));
    cam.setScroll(Math.round(this.camX), 0);
    this.emitSnapshot(true);
  }

  private requestInteract() {
    if (this.locked) return;
    const near = this.nearestInteractable();
    if (near) { bus.emit('explore:interact', this.toSnapshotInteractable(near)); return; }
    // not near anything: walk automatically to the next wild spirit (nearest unfriended friend ahead, otherwise nearest known one)
    const target = this.nextWildTarget();
    if (!target) return;
    this.autoTargetX = Math.max(WORLD_MAP.walk.xMin, Math.min(WORLD_MAP.walk.xMax, target.interactable.x - target.model.autoApproachOffset));
    this.lastMoveDir = target.interactable.x >= this.heroX ? 'right' : 'left';
    bus.emit('ui:toast', { text: `朝着${target.interactable.bubbleName}走过去啦～`, tone: 'info' });
  }

  /** The wild spirit the big CTA should guide toward: first unfriended one ahead, then any unfriended one, then nearest. */
  private nextWildTarget(): WildObject | null {
    if (!this.wilds.length) return null;
    const ahead = this.wilds.find(w => !this.friendIds.has(w.spirit.id) && w.interactable.x > this.heroX + 16);
    if (ahead) return ahead;
    const anywhere = this.wilds.find(w => !this.friendIds.has(w.spirit.id));
    if (anywhere) return anywhere;
    return [...this.wilds].sort((a, b) => Math.abs(a.interactable.x - this.heroX) - Math.abs(b.interactable.x - this.heroX))[0];
  }

  private isFriend(it: MapInteractable): boolean { return it.kind === 'wild' && !!it.spiritId && this.friendIds.has(it.spiritId); }

  private nearestInteractable(): MapInteractable | null {
    let best: MapInteractable | null = null; let bestD = Infinity;
    for (const it of WORLD_MAP.interactables) {
      const wild = it.kind === 'wild' ? this.wilds.find(w => w.interactable.id === it.id) : undefined;
      const d = Math.abs(this.heroX - it.x); const r = it.radius + (wild ? wild.model.interactionRadiusBonus : 0);
      if (d <= r && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  private toSnapshotInteractable(it: MapInteractable): InteractableSnapshot {
    const friend = this.isFriend(it);
    const worldY = pathY(it.x) + (it.yOffset ?? 0);
    const screenX = it.x - this.camX;
    const bubbleTop = worldY - (it.bubbleHeight ?? 40) - 18;
    const label = friend ? (it.friendLabel ?? `再和${it.bubbleName}玩一次`) : it.nearLabel;
    const bubble = friend ? (it.friendBubble ?? it.bubble) : it.bubble;
    // Shift bubbles slightly toward the right so they do not sit on top of the hero / sparrow while still pointing at the interactable.
    return { id: it.id, kind: it.kind, spiritId: it.spiritId, name: it.bubbleName, bubble, nearLabel: label, message: it.message, x: it.x, y: worldY, screenX, screenY: worldY, bubbleLeftPct: Math.max(8, Math.min(80, ((it.x - this.camX) / 480) * 100 + 8)), bubbleTopPct: Math.max(5, Math.min(68, (bubbleTop / 270) * 100)), friend };
  }

  private emitSnapshot(force = false) {
    const near = this.locked ? null : this.nearestInteractable();
    const friendIds = [...this.friendIds].sort();
    const snap: ExploreSnapshot = {
      heroX: this.heroX, heroY: this.heroY, offsetY: this.offsetY, camX: this.camX,
      regionIndex: regionAt(this.heroX).index, regionId: regionAt(this.heroX).id, dir: this.dir, moving: this.moving,
      near: near ? this.toSnapshotInteractable(near) : null, friendIds, wishCount: 0, locked: this.locked,
    };
    const key = `${Math.round(this.heroX)}|${Math.round(this.offsetY)}|${snap.regionIndex}|${near?.id ?? ''}|${this.moving}|${this.dir}|${friendIds.join(',')}|${this.locked}|${snap.near?.bubbleLeftPct?.toFixed(1) ?? ''}`;
    if (!force && key === this.lastSnapKey) return;
    this.lastSnapKey = key; bus.emit('explore:state', snap);
  }

  override update(time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000); this.timeAcc += dt; const t = this.timeAcc;
    // always animate the world lightly even when UI modal is locked (environmental FX only)
    this.rotor.setTexture(`rotor${Math.floor(time * 0.0065) % 8}`);
    for (const g of this.grass) g.img.setTexture(`grass${Math.floor((t * 2.1 + g.phase) % 3)}`);
    for (const f of this.flowers) f.img.setTexture(`flower${Math.floor((t * 1.6 + f.phase) % 3)}`);
    for (const b of this.butterflies) {
      const wx = b.x + Math.sin(t * b.sp + b.ph) * 22 + Math.sin(t * 0.37 + b.ph) * 8;
      const wy = b.y + Math.cos(t * b.sp * 1.33 + b.ph) * 8 + Math.sin(t * 0.8 + b.ph) * 3;
      b.img.setPosition(wx, wy); b.img.setTexture(`butterfly${b.variant}-${Math.floor(t * 6 + b.ph) % 2}`).setVisible(wx > this.camX - 12 && wx < this.camX + 492);
    }
    const hm = this.heroModel, ym = this.yayaModel, bm = this.sparrowModel;

    if (this.locked) {
      this.moving = false;
      this.hero.stop(); this.setIdleFrame();
      this.snapTimer += dt; if (this.snapTimer > 0.12) { this.snapTimer = 0; this.emitSnapshot(); }
      return;
    }

    const k = this.keys;
    const left = k.LEFT.isDown || k.A.isDown || this.virtualDirs.has('left');
    const right = k.RIGHT.isDown || k.D.isDown || this.virtualDirs.has('right');
    const up = k.UP.isDown || k.W.isDown || this.virtualDirs.has('up');
    const down = k.DOWN.isDown || k.S.isDown || this.virtualDirs.has('down');
    const manual = left || right || up || down; if (manual) this.autoTargetX = null;
    let vx = 0, vy = 0; if (left) vx -= 1; if (right) vx += 1; if (up) vy -= 1; if (down) vy += 1;
    if (this.autoTargetX != null) {
      const dx = this.autoTargetX - this.heroX;
      if (Math.abs(dx) <= 2.5) this.autoTargetX = null; else { vx = Math.sign(dx); this.lastMoveDir = vx > 0 ? 'right' : 'left'; if (vy === 0) this.dir = this.lastMoveDir; }
    }
    const moving = vx !== 0 || vy !== 0;
    this.moving = moving;
    if (moving) {
      if (vx < 0) { this.dir = 'left'; this.lastMoveDir = 'left'; } else if (vx > 0) { this.dir = 'right'; this.lastMoveDir = 'right'; }
      if (vy < 0 && vx === 0) this.dir = 'up'; if (vy > 0 && vx === 0) this.dir = 'down';
      const beforeX = this.heroX;
      if (vx !== 0) this.heroX = Math.max(WORLD_MAP.walk.xMin, Math.min(WORLD_MAP.walk.xMax, this.heroX + vx * 56 * dt));
      // Unbefriended wild spirits are friendly barriers: the hero stops beside the next one instead of walking through it.
      for (const w of this.wilds) {
        if (this.friendIds.has(w.spirit.id)) continue;
        const stopX = w.interactable.x - w.model.blockOffset;
        if (beforeX <= stopX + 0.5 && this.heroX > stopX) { this.heroX = stopX; break; }
      }
      if (vy !== 0) this.offsetY = Math.max(WORLD_MAP.walk.offsetMin, Math.min(WORLD_MAP.walk.offsetMax, this.offsetY + vy * 22 * dt));
      this.walkTime += dt; this.stepPhase += dt;
    }
    const targetY = pathY(this.heroX) + this.offsetY; this.heroY += (targetY - this.heroY) * Math.min(1, dt * 10);

    // hero animation: walk rows or idle frames (all frame numbers / anim keys from the manifest model), with facing flip
    if (moving) {
      const anim = this.dir === 'up' ? hm.walkAnims.up : this.dir === 'down' ? hm.walkAnims.down : hm.walkAnims.side;
      if (this.lastAnimKey !== anim) { this.hero.play(anim, true); this.lastAnimKey = anim; }
      this.hero.setFlipX(this.dir === 'left');
    } else {
      if (this.hero.anims.isPlaying) { this.hero.stop(); this.lastAnimKey = ''; }
      this.setIdleFrame();
    }
    this.hero.setPosition(Math.round(this.heroX * 2) / 2, Math.round(this.heroY * 2) / 2).setDepth(hm.depth + this.heroY * 0.001);

    // ground follower (Yaya): lag behind on the path, hop when moving, breathe on idle frames from the model
    const yTarget = Math.max(ym.minX, Math.min(ym.maxX, this.heroX + (this.lastMoveDir === 'left' ? (ym.groundTargetLeftOffset ?? -ym.groundTargetSideOffset!) : (ym.groundTargetRightOffset ?? ym.groundTargetSideOffset!))));
    this.yayaX += (yTarget - this.yayaX) * Math.min(1, dt * ym.lag);
    const yayaMoving = moving || Math.abs(this.yayaX - yTarget) > 2.5;
    if (yayaMoving) { this.yayaTime += dt; if (!this.yaya.anims.isPlaying || this.yaya.anims.currentAnim?.key !== ym.anim) this.yaya.play(ym.anim, true); }
    else { if (this.yaya.anims.isPlaying) this.yaya.stop(); const frames = ym.idleFrames ?? [ym.frame]; this.yaya.setFrame(frames[Math.floor(t * (ym.idleFps ?? 1.6)) % frames.length]); }
    const yayaWorldY = pathY(this.yayaX) + (ym.groundOffsetY ?? 0);
    this.yaya.setPosition(Math.round(this.yayaX * 2) / 2, Math.round(yayaWorldY)).setDepth(ym.depth + yayaWorldY * 0.001);

    // hovering follower (windbell sparrow): follows at the side, bobs gently; flip direction comes from the model
    const spTarget = Math.max(bm.minX, Math.min(bm.maxX, this.heroX + (this.lastMoveDir === 'left' ? (bm.hoverTargetLeftOffset ?? 0) : (bm.hoverTargetRightOffset ?? 0))));
    this.sparrowX += (spTarget - this.sparrowX) * Math.min(1, dt * bm.lag);
    this.sparrow.setPosition(Math.round(this.sparrowX), Math.round(this.heroY + (bm.hoverYOffset ?? -50) + Math.sin(t * (bm.bobFreq ?? 2.4)) * (bm.bobAmp ?? 0))).setFlipX(bm.flipWithMoveDir === true && this.lastMoveDir === 'left').setDepth(bm.depth);
    // friend stars floating above befriended wild spirits
    for (const w of this.wilds) {
      const mark = w.model.friendMark;
      w.mark.setPosition(w.sprite.x, w.sprite.y + mark.offsetY + Math.sin(t * mark.bobFreq) * mark.bobAmp).setVisible(w.friend);
    }

    // camera look-ahead / smoothing (position rounded to logical pixels for crisp pixel art)
    const camTarget = Math.max(0, Math.min(WORLD_MAP.size[0] - 480, this.heroX - 172));
    this.camX += (camTarget - this.camX) * Math.min(1, dt * 6.0);
    this.cameras.main.setScroll(Math.round(this.camX), 0);

    this.snapTimer += dt;
    if (this.snapTimer > 0.07) { this.snapTimer = 0; this.emitSnapshot(); }
  }

  private setIdleFrame() {
    const hm = this.heroModel; const t = this.timeAcc;
    if (this.dir === 'left' || this.dir === 'right') { const f = hm.idleFrames.side; this.hero.setFrame(f[Math.floor(t * hm.idleFps) % f.length]); this.hero.setFlipX(this.dir === 'left'); }
    else if (this.dir === 'up') { const f = hm.idleFrames.up; this.hero.setFrame(f[Math.floor(t * hm.idleFps) % f.length]); }
    else { const f = hm.idleFrames.down; this.hero.setFrame(f[Math.floor(t * hm.idleFps) % f.length]); }
  }
}
