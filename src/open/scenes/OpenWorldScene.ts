import Phaser from 'phaser';
import { CollisionMap, findHomeArrivalPoint } from '../collision';
import { openActor, getSpecies, speciesWorldTexture, wildWorldModel, WILD_SPECIES } from '../registry';
import { SpawnManager } from '../spawnManager';
import type { CollisionGrid, OpenSpiritDef, WildSpawn, WorldNear, WorldPublicState } from '../types';
import type { SpawnWeightConfig } from '../../content/types';
import { BUILDINGS, LAKE, NEAR_RADIUS, OPEN_START_POS, OPEN_WORLD, regionAt, TOWN_SERVICES, type BuildingDef } from '../worldData';

interface WorldInit { x?: number; y?: number; dir?: 'down' | 'up' | 'left' | 'right'; partnerId?: string; dayPhase?: 'day' | 'night'; spawnWeights?: SpawnWeightConfig; }
interface WildView { spawn: WildSpawn; species: OpenSpiritDef; sprite: Phaser.GameObjects.Sprite; }
type Dir = 'down' | 'up' | 'left' | 'right';
const DIR_VEC: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/**
 * Free-roaming open-world scene: 1600×960 pixel world viewed through a zoomed-out (wider field of view) camera that
 * follows the player in both axes. Owns movement/collision, follower rendering, wild-spawn sprites and the day/night
 * spawn lifecycle; GameApp owns the clock and battle transitions (scene is paused while OpenBattle runs).
 */
export class OpenWorldScene extends Phaser.Scene {
  private collision!: CollisionMap; private spawner!: SpawnManager;
  private hero!: Phaser.GameObjects.Sprite; private partner!: Phaser.GameObjects.Sprite; private partnerId = 'yaya';
  private wildViews = new Map<string, WildView>();
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private path: { x: number; y: number }[] = []; private destination: { x: number; y: number } | null = null;
  private targetMarker: Phaser.GameObjects.Arc | null = null;
  private pos: { x: number; y: number } = { x: OPEN_START_POS.x, y: OPEN_START_POS.y }; private dir: Dir = 'down'; private moving = false; private timeAcc = 0; private stepAcc = 0;
  private partnerPos = { x: OPEN_START_POS.x - 24, y: OPEN_START_POS.y + 6 }; private partnerFacingLeft = false;
  private dayPhase: 'day' | 'night' = 'day'; private near: WorldNear = null; private nearKey = ''; private lastStateKey = '';
  private locked = false;
  private initSpawnWeights?: SpawnWeightConfig;
  private heroModel = openActor('xuanxuan').world!; private cam!: Phaser.Cameras.Scene2D.Camera;
  private lastEmitAt = 0;
  constructor() { super('OpenWorld'); }

  init(data: WorldInit) {
    const start = { x: OPEN_START_POS.x, y: OPEN_START_POS.y };
    this.pos = { x: Number.isFinite(data?.x) ? data!.x! : start.x, y: Number.isFinite(data?.y) ? data!.y! : start.y };
    this.dir = data?.dir ?? 'down'; this.partnerId = data?.partnerId ?? 'yaya'; this.dayPhase = data?.dayPhase === 'night' ? 'night' : 'day';
    this.path = []; this.destination = null; this.targetMarker = null; this.wildViews.clear(); this.moving = false; this.timeAcc = 0; this.near = null; this.nearKey = ''; this.lastStateKey = '';
    this.locked = false;
    this.initSpawnWeights = data?.spawnWeights;
  }

  create() {
    const data = this.cache.json.get('openCollision') as CollisionGrid | undefined;
    if (!data || !Array.isArray(data.blocked)) { console.error('OpenWorld: collision grid missing'); return; }
    this.collision = new CollisionMap(data);
    this.collision.computeReachable(OPEN_START_POS.x, OPEN_START_POS.y);
    // recover gracefully if a save's position is somehow blocked
    if (this.collision.circleBlocked(this.pos.x, this.pos.y, 7) || !this.collision.isReachablePoint(this.pos.x, this.pos.y)) this.pos = { x: OPEN_START_POS.x, y: OPEN_START_POS.y };
    this.collision.computeReachable(this.pos.x, this.pos.y);
    this.add.image(0, 0, 'openWorld').setOrigin(0, 0).setDepth(0);
    // drifting petals & sun motes across the meadow (world-space ambience)
    this.add.particles(0, 0, 'petal', { x: { min: 40, max: OPEN_WORLD.width - 40 }, y: { min: 40, max: OPEN_WORLD.height - 40 }, lifespan: { min: 3800, max: 6200 }, speedX: { min: 5, max: 14 }, speedY: { min: 3, max: 9 }, rotate: { min: 0, max: 360 }, scale: { min: 0.8, max: 1.3 }, alpha: { start: 0.7, end: 0.2 }, frequency: 90, quantity: 1 }).setDepth(30);
    this.add.particles(0, 0, 'mote', { x: { min: 40, max: OPEN_WORLD.width - 40 }, y: { min: 40, max: OPEN_WORLD.height - 40 }, lifespan: { min: 2600, max: 4600 }, speedY: { min: -5, max: -1 }, speedX: { min: -2, max: 5 }, scale: { min: 0.7, max: 1.3 }, alpha: { start: 0, end: 0.55 }, frequency: 110, blendMode: 'ADD' }).setDepth(29);

    // hero (player avatar) & current follower partner
    const hw = this.heroModel.kind === 'player' ? this.heroModel : null; if (!hw) throw new Error('xuanxuan 需要 player 世界模型');
    this.hero = this.add.sprite(this.pos.x, this.pos.y, hw.texture, hw.idleFrame).setOrigin(hw.origin[0], hw.origin[1]).setDepth(20 + this.pos.y * 0.01);
    this.partnerPos = { x: this.pos.x - 24, y: this.pos.y + 6 };
    this.createPartner(this.partnerId, this.partnerPos.x, this.partnerPos.y);

    this.cam = this.cameras.main; this.cam.setBounds(0, 0, OPEN_WORLD.width, OPEN_WORLD.height); this.cam.setZoom(Math.max(OPEN_WORLD.cameraZoom, this.scale.height / (OPEN_WORLD.height - 24))); this.cam.setRoundPixels(true);
    this.cam.startFollow(this.hero, true, 0.11, 0.11); this.cam.centerOn(this.pos.x, this.pos.y);
    const resizeCamera = () => { this.cam.setZoom(Math.max(OPEN_WORLD.cameraZoom, this.scale.height / (OPEN_WORLD.height - 24))); };
    this.scale.on('resize', resizeCamera);
    this.events.once('shutdown', () => this.scale.off('resize', resizeCamera));

    // keyboard movement
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.addCapture([Phaser.Input.Keyboard.KeyCodes.UP, Phaser.Input.Keyboard.KeyCodes.DOWN, Phaser.Input.Keyboard.KeyCodes.LEFT, Phaser.Input.Keyboard.KeyCodes.RIGHT, Phaser.Input.Keyboard.KeyCodes.SPACE]);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.locked || pointer.downElement !== this.game.canvas) return;
      const point = this.cam.getWorldPoint(pointer.x, pointer.y);
      // A building click walks to its actual door instead of its roof/back wall.
      const building = BUILDINGS.find(b => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h + 40);
      const target = building?.door ?? point;
      this.path = this.collision.findPath(this.pos, target);
      this.destination = this.path.at(-1) ?? null;
      this.targetMarker?.destroy(); this.targetMarker = null;
      if (this.destination) { const m = this.add.circle(this.destination.x, this.destination.y, 7, 0xffe38c, 0.12).setStrokeStyle(2, 0xffe38c, 0.9).setDepth(16); this.targetMarker = m; this.tweens.add({ targets: m, scale: 1.6, alpha: 0, duration: 900, onComplete: () => { m.destroy(); if (this.targetMarker === m) this.targetMarker = null; } }); }
    });
    const onLock = (locked: boolean) => { this.locked = locked === true; if (locked) { this.stopNavigation(); this.input.keyboard?.resetKeys(); } this.computeNear(); this.emitState(true); };
    this.game.events.on('open:lock', onLock);
    this.events.on('pause', this.stopNavigation, this);
    this.events.once('shutdown', () => { this.events.off('pause', this.stopNavigation, this); this.game.events.off('open:lock', onLock); this.stopNavigation(); this.wildViews.forEach(v => v.sprite.destroy()); this.wildViews.clear(); });

    // random wild-spirit spawner (starts a fresh batch only in daytime; night clears everything and spawns nothing)
    this.spawner = new SpawnManager(this.collision, Math.random, WILD_SPECIES);
    this.spawner.setSpawnWeights(this.initSpawnWeights);
    if (this.dayPhase === 'day') { const list = this.spawner.startDay(Date.now(), this.pos.x, this.pos.y); list.forEach(sp => this.createWildView(sp)); }
    else this.spawner.clearAtNight();
    this.computeNear(); this.emitState(true);
  }

  private createPartner(speciesId: string, x: number, y: number) {
    const species = getSpecies(speciesId); const w = speciesWorldTexture(species); const actor = openActor(species.model);
    if (this.partner) { this.partner.destroy(); }
    this.partner = this.add.sprite(x, y, w.key, w.frame ?? 0).setOrigin(w.origin[0], w.origin[1]).setDepth(19 + y * 0.01).setFlipX(this.partnerFacingLeft);
    this.partnerId = species.id; void actor;
  }
  setPartner(speciesId: string) { this.partnerId = speciesId; this.createPartner(speciesId, this.partnerPos.x, this.partnerPos.y); }

  private createWildView(spawn: WildSpawn) {
    const species = getSpecies(spawn.speciesId); const world = wildWorldModel(species);
    if (this.wildViews.has(spawn.id)) return;
    const sprite = this.add.sprite(spawn.x, spawn.y, world.texture, world.frame).setOrigin(world.origin[0], world.origin[1]).setDepth(18 + spawn.y * 0.01).setAlpha(0).setScale(0.4);
    this.tweens.add({ targets: sprite, alpha: 1, scale: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: sprite, y: spawn.y - (world.bobAmp || 2), duration: world.bobDurationMs || 720, delay: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.sparkleBurst(spawn.x, spawn.y - 18, 5, 0xffe58c);
    this.wildViews.set(spawn.id, { spawn, species, sprite });
  }

  private sparkleBurst(x: number, y: number, count: number, tint = 0xffe58c) {
    for (let i = 0; i < count; i++) { const star = this.add.image(x + (Math.random() - 0.5) * 28, y + (Math.random() - 0.5) * 14, 'pixelStar').setTint(tint).setScale(0.3 + Math.random() * 0.35).setDepth(40).setAlpha(0.95); const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 28; this.tweens.add({ targets: star, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r - 10, alpha: 0, scale: 0.15, duration: 520 + Math.random() * 350, ease: 'Cubic.out', onComplete: () => star.destroy() }); }
  }

  /** Compute the nearest interactable (wild spirit, home, or service building) around the player's feet. */
  private computeNear(): WorldNear {
    let best: WorldNear = null; let bestDist = Infinity;
    if (this.dayPhase === 'day') {
      for (const v of this.wildViews.values()) {
        const d = Math.hypot(this.pos.x - v.spawn.x, this.pos.y - (v.spawn.y - 6)); if (d <= NEAR_RADIUS && d < bestDist) { bestDist = d; best = { kind: 'wild', spawn: v.spawn, name: v.species.name, rarity: v.species.rarity, level: v.spawn.level, dist: d }; }
      }
    }
    for (const b of BUILDINGS) {
      const d = Math.hypot(this.pos.x - b.door.x, this.pos.y - b.door.y); if (d <= 46 && d < bestDist) {
        bestDist = d;
        best = b.id === 'home' ? { kind: 'home', name: b.name, dist: d } : { kind: 'building', buildingId: b.id, name: b.name, service: b.id, available: false, dist: d };
      }
    }
    this.near = best; return best;
  }

  private bubbleFor(near: WorldNear): { leftPct: number; topPct: number } | null {
    if (!near || !this.cam) return null; const view = this.cam.worldView; if (!view || !view.width) return null;
    let wx = this.pos.x, wy = this.pos.y - 46;
    if (near.kind === 'wild') { wx = near.spawn.x; wy = near.spawn.y - 46; }
    else { const b = BUILDINGS.find(x => (near.kind === 'home' ? x.id === 'home' : x.id === near.buildingId)); if (b) { wx = b.door.x; wy = b.y + 28; } }
    const leftPct = Math.round(Math.max(14, Math.min(86, ((wx - view.x) / view.width) * 100)) * 10) / 10;
    const topPct = Math.round(Math.max(20, Math.min(86, ((wy - view.y) / view.height) * 100)) * 10) / 10;
    return { leftPct, topPct };
  }

  private emitState(force = false) {
    const region = regionAt(this.pos.x, this.pos.y); const bubble = this.bubbleFor(this.near);
    const nearPub = this.near ? (this.near.kind === 'wild' ? { kind: 'wild' as const, name: this.near.name, rarity: this.near.rarity, level: this.near.level } : this.near.kind === 'home' ? { kind: 'home' as const, name: this.near.name } : { kind: 'building' as const, name: this.near.name, buildingId: this.near.buildingId }) : null;
    const state: WorldPublicState & { bubble: { leftPct: number; topPct: number } | null } = { x: Math.round(this.pos.x), y: Math.round(this.pos.y), regionId: region.id, regionName: region.name, moving: this.moving, dir: this.dir, near: nearPub, spawnCount: this.wildViews.size, bubble };
    const key = `${state.x}|${state.y}|${state.regionId}|${state.moving}|${state.dir}|${state.near?.kind ?? ''}|${state.near?.name ?? ''}|${state.spawnCount}|${bubble?.leftPct ?? ''}|${bubble?.topPct ?? ''}`;
    if (!force && key === this.lastStateKey) return; this.lastStateKey = key; this.game.events.emit('open:state', state);
  }

  override update(time: number, delta: number) {
    if (!this.hero || !this.partner || !this.collision) return;
    const dt = Math.min(0.05, delta / 1000); this.timeAcc += dt; const t = this.timeAcc;
    const k = this.keys || {} as any;
    const locked = this.locked;
    const left = !locked && (k.LEFT?.isDown || k.A?.isDown) === true; const right = !locked && (k.RIGHT?.isDown || k.D?.isDown) === true;
    const up = !locked && (k.UP?.isDown || k.W?.isDown) === true; const down = !locked && (k.DOWN?.isDown || k.S?.isDown) === true;
    let dx = (right ? 1 : 0) - (left ? 1 : 0), dy = (down ? 1 : 0) - (up ? 1 : 0);
    if (dx || dy) this.stopNavigation();
    let step = 90 * dt;
    if (!locked && !dx && !dy && this.path.length) {
      let target = this.path[0], distance = Math.hypot(target.x - this.pos.x, target.y - this.pos.y);
      while (distance < 0.1 && this.path.length) { this.path.shift(); if (!this.path.length) break; target = this.path[0]; distance = Math.hypot(target.x - this.pos.x, target.y - this.pos.y); }
      if (this.path.length) { dx = target.x - this.pos.x; dy = target.y - this.pos.y; step = Math.min(step, distance); }
      else this.destination = null;
    }
    const moving = !locked && (dx !== 0 || dy !== 0); this.moving = moving;
    if (moving) {
      const len = Math.hypot(dx, dy); dx /= len; dy /= len; const nx = this.pos.x + dx * step, ny = this.pos.y + dy * step;
      // axis-separated circle-vs-tile movement for smooth wall sliding
      if (!this.collision.circleBlocked(nx, this.pos.y, 7)) this.pos.x = nx;
      if (!this.collision.circleBlocked(this.pos.x, ny, 7)) this.pos.y = ny;
      this.pos.x = Math.max(12, Math.min(OPEN_WORLD.width - 12, this.pos.x)); this.pos.y = Math.max(12, Math.min(OPEN_WORLD.height - 12, this.pos.y));
      if (Math.abs(dx) >= Math.abs(dy)) this.dir = dx < 0 ? 'left' : 'right'; else this.dir = dy < 0 ? 'up' : 'down';
      this.partnerFacingLeft = dx < 0 ? true : dx > 0 ? false : this.partnerFacingLeft;
      this.stepAcc += dt;
    }
    // hero animation from manifest model
    const hm = this.heroModel as Extract<typeof this.heroModel, { kind: 'player' }>;
    if (moving) {
      const anim = this.dir === 'up' ? hm.walkAnims.up : this.dir === 'down' ? hm.walkAnims.down : hm.walkAnims.side;
      if (this.hero.anims.currentAnim?.key !== anim || !this.hero.anims.isPlaying) this.hero.play(anim, true);
      this.hero.setFlipX(this.dir === 'left');
    } else {
      if (this.hero.anims.isPlaying) this.hero.stop();
      const frames = this.dir === 'left' || this.dir === 'right' ? hm.idleFrames.side : this.dir === 'up' ? hm.idleFrames.up : hm.idleFrames.down;
      this.hero.setFrame(frames[Math.floor(t * hm.idleFps) % frames.length]); this.hero.setFlipX(this.dir === 'left');
    }
    this.hero.setPosition(Math.round(this.pos.x * 2) / 2, Math.round(this.pos.y)).setDepth(20 + this.pos.y * 0.01);

    // partner follows smoothly behind the player's facing direction; blocked targets stop it from entering obstacles
    const [vx, vy] = DIR_VEC[this.dir]; const tx = this.pos.x - vx * 26, ty = this.pos.y + 8 - vy * 18;
    const txSafe = !this.collision.circleBlocked(tx, ty, 8) ? tx : this.pos.x, tySafe = !this.collision.circleBlocked(txSafe, ty, 8) ? ty : this.pos.y;
    this.partnerPos.x += (txSafe - this.partnerPos.x) * Math.min(1, dt * 4.4); this.partnerPos.y += (tySafe - this.partnerPos.y) * Math.min(1, dt * 4.4);
    this.partner.setPosition(Math.round(this.partnerPos.x * 2) / 2, Math.round(this.partnerPos.y + Math.sin(t * 2.6) * 1.3)).setFlipX(this.partnerFacingLeft).setDepth(19 + this.partnerPos.y * 0.01);

    // spawn lifecycle (day: timed random spawns up to cap; night: none)
    if (this.dayPhase === 'day' && !locked) { const spawned = this.spawner.tick(Date.now(), true, this.pos.x, this.pos.y); spawned.forEach(sp => this.createWildView(sp)); }

    this.computeNear(); const nk = this.near ? (this.near.kind === 'wild' ? 'w:' + this.near.spawn.id + ':' + Math.round((this.near as any).dist ?? 0) : this.near.kind + ':' + (this.near.kind === 'building' ? this.near.buildingId : '')) : '';
    if (nk !== this.nearKey || time - this.lastEmitAt > 140) { this.nearKey = nk; this.lastEmitAt = time; this.emitState(); }
  }

  // ------------------------------- public API used by GameApp / QA -------------------------------
  getNear(): WorldNear { return this.near; }
  getPlayerPosition() { return { x: this.pos.x, y: this.pos.y, dir: this.dir }; }
  getSpawner(): SpawnManager { return this.spawner; }
  /** Apply parent weight overrides live (e.g. after saving in parent center). */
  setSpawnWeights(weights?: SpawnWeightConfig | null): void { this.spawner?.setSpawnWeights(weights); }
  stopNavigation(): void { this.path = []; this.destination = null; this.moving = false; this.targetMarker?.destroy(); this.targetMarker = null; }
  /** Instant travel only: preserve the clock, spawns and progression. */
  goHome(): { x: number; y: number } {
    const arrival = findHomeArrivalPoint(this.collision);
    this.stopNavigation(); this.input.keyboard?.resetKeys(); this.stepAcc = 0;
    this.pos = { ...arrival }; this.dir = 'down'; this.partnerFacingLeft = false;
    const hm = this.heroModel as Extract<typeof this.heroModel, { kind: 'player' }>;
    this.hero.stop().setFrame(hm.idleFrames.down[0]).setFlipX(false).setPosition(arrival.x, arrival.y).setDepth(20 + arrival.y * 0.01);
    const behind = { x: arrival.x, y: arrival.y - 10 };
    this.partnerPos = this.collision.circleBlocked(behind.x, behind.y, 8) ? { ...arrival } : behind;
    this.partner.setPosition(this.partnerPos.x, this.partnerPos.y).setFlipX(false).setDepth(19 + this.partnerPos.y * 0.01);
    this.cam.centerOn(arrival.x, arrival.y); this.computeNear(); this.emitState(true);
    return { ...arrival };
  }
  /** Force an immediate HUD snapshot (e.g. after resuming from battle, when the persisted key would otherwise suppress emission). */
  refreshState(): void { if (!this.hero || !this.collision) return; this.computeNear(); this.emitState(true); }

  /** Day→night: wild spirits all go home (clear sprites + spawner), no further spawns. */
  setDayPhase(phase: 'day' | 'night') {
    if (phase === this.dayPhase) { if (phase === 'night') { this.clearWildViews(); this.spawner.clearAtNight(); } return; }
    this.dayPhase = phase;
    if (phase === 'night') { this.clearWildViews(); this.spawner.clearAtNight(); }
    else { const list = this.spawner.startDay(Date.now(), this.pos.x, this.pos.y); list.forEach(sp => this.createWildView(sp)); }
    this.computeNear(); this.emitState(true);
  }
  private clearWildViews() { for (const v of this.wildViews.values()) v.sprite.destroy(); this.wildViews.clear(); }

  /** Remove a wild spirit because it was captured, defeated the player, or escaped. Starts the respawn wait. */
  removeWild(spawnId: string): void {
    const v = this.wildViews.get(spawnId); if (v) { this.sparkleBurst(v.spawn.x, v.spawn.y - 16, 6, 0xbfefff); v.sprite.destroy(); this.wildViews.delete(spawnId); }
    this.spawner.remove(spawnId, Date.now()); this.computeNear(); this.emitState(true);
  }
  /** Resolve a voluntary flee: wild spirit stays in place (not removed), battle partner recovers automatically. */

  /** QA/debug helpers (not reachable from normal UI): force a species spawn or teleport to a spot. */
  debugForceSpawn(speciesId: string, level?: number, zoneId?: 'meadow' | 'lakeside' | 'forest'): WildSpawn | null {
    if (this.dayPhase !== 'day') return null;
    const sp = this.spawner.forceSpawn(speciesId, this.pos.x, this.pos.y, Date.now(), level, zoneId); if (sp) { this.createWildView(sp); this.computeNear(); this.emitState(true); } return sp;
  }
  debugTeleport(x: number, y: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false; if (this.collision.circleBlocked(x, y, 7) || !this.collision.isReachablePoint(x, y)) return false;
    this.stopNavigation();
    this.pos.x = x; this.pos.y = y; this.hero.setPosition(x, y); this.partnerPos.x = x - 22; this.partnerPos.y = y + 6; this.partner.setPosition(this.partnerPos.x, this.partnerPos.y); this.cam.centerOn(x, y); this.computeNear(); this.emitState(true); return true;
  }
  /** Move the player to a reachable tile next to a given wild spawn (used by automated QA to exercise encounters deterministically). */
  debugGoToSpawn(spawnId: string): boolean {
    const v = this.wildViews.get(spawnId); if (!v) return false; const sp = v.spawn;
    for (const [ox, oy] of [[-22, 10], [22, 10], [0, 26], [-24, 0], [24, 0], [0, -22]]) { const x = sp.x + ox, y = sp.y + oy; if (!this.collision.circleBlocked(x, y, 7) && this.collision.isReachablePoint(x, y)) return this.debugTeleport(x, y); }
    return false;
  }
  debugListSpawns(): { id: string; speciesId: string; level: number; x: number; y: number }[] { return [...this.wildViews.values()].map(v => ({ id: v.spawn.id, speciesId: v.spawn.speciesId, level: v.spawn.level, x: v.spawn.x, y: v.spawn.y })); }
  debugDiagnostics() {
    const rect = (s: Phaser.GameObjects.Sprite) => { const b = s.getBounds(); return { x: (b.x - this.cam.worldView.x) * this.cam.zoom, y: (b.y - this.cam.worldView.y) * this.cam.zoom, width: b.width * this.cam.zoom, height: b.height * this.cam.zoom }; };
    return { player: { ...this.pos }, partnerId: this.partnerId, partner: { x: this.partner.x, y: this.partner.y, texture: this.partner.texture.key, frame: this.partner.frame.name }, actors: { hero: rect(this.hero), partner: rect(this.partner) }, navigation: { destination: this.destination, waypoints: [...this.path] }, locked: this.locked, phase: this.dayPhase, camera: { x: this.cam.worldView.x, y: this.cam.worldView.y, width: this.cam.worldView.width, height: this.cam.worldView.height, zoom: this.cam.zoom } };
  }
}

export { DIR_VEC };
