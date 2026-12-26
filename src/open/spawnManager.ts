import type { CollisionMap } from './collision';
import { WILD_SPECIES } from './registry';
import type { OpenSpiritDef, SpawnZoneId, WildSpawn } from './types';
import { SPAWN_ZONES, inTown, type SpawnZoneDef } from './worldData';
import type { SpawnWeightConfig } from '../content/types';

export interface SpawnOptions {
  maxActive?: number;
  initialSpawns?: number;
  intervalMinMs?: number;
  intervalMaxMs?: number;
  minPlayerDist?: number;
  minSpawnDist?: number;
}
const DEFAULT_OPTS: Required<SpawnOptions> = { maxActive: 4, initialSpawns: 3, intervalMinMs: 7000, intervalMaxMs: 13000, minPlayerDist: 150, minSpawnDist: 68 };

/**
 * Random wild-spirit spawner. Pure logic (no Phaser / timers): the scene calls startDay / tick / remove with a clock.
 * - Picks a habitat zone by weight, then a species by its per-species weight within that zone's habitat list.
 * - Places it on a random walkable, *reachable* tile (flood-filled from the player's start), never inside the town, lake,
 *   trees/buildings, on top of another wild spirit, or right next to the player.
 * - High-rarity species carry much lower weights (legendary ~0.9% overall) and higher level ranges.
 * - Removed spawns (capture, defeat, or running away) wait for the next random spawn interval before a new one appears.
 */
export class SpawnManager {
  active: WildSpawn[] = [];
  private nextId = 1;
  private nextSpawnAt = 0;
  private readonly opts: Required<SpawnOptions>;
  private weights: SpawnWeightConfig = { species: {}, zones: {} };
  constructor(
    private readonly collision: CollisionMap,
    private readonly rng: () => number = Math.random,
    private readonly catalog: OpenSpiritDef[] = WILD_SPECIES,
    private readonly zones: SpawnZoneDef[] = SPAWN_ZONES,
    opts: SpawnOptions = {},
  ) { this.opts = { ...DEFAULT_OPTS, ...opts }; }

  /** Parent-configured weight overrides (empty = built-in defaults). Safe to call live during exploration. */
  setSpawnWeights(weights?: SpawnWeightConfig | null): void {
    this.weights = { species: { ...(weights?.species ?? {}) }, zones: { ...(weights?.zones ?? {}) } };
  }
  private zoneWeight(zone: SpawnZoneDef): number {
    const v = Number(this.weights.zones[zone.id]);
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : zone.weight;
  }
  private speciesWeight(sp: OpenSpiritDef): number {
    const base = sp.spawn?.weight ?? 0;
    const v = Number(this.weights.species[sp.id]);
    return Number.isFinite(v) && v >= 0 && v <= 100 ? v : base;
  }

  private randomBetween(min: number, max: number): number { return min + this.rng() * (max - min); }
  private nextInterval(): number { return this.randomBetween(this.opts.intervalMinMs, this.opts.intervalMaxMs); }

  reset() { this.active = []; this.nextId = 1; this.nextSpawnAt = 0; }

  /** Choose a zone by weight (exported behaviour verified by tests). */
  pickZone(): SpawnZoneDef {
    let total = this.zones.reduce((s, z) => s + this.zoneWeight(z), 0);
    let useOverrides = total > 0;
    if (!useOverrides) total = this.zones.reduce((s, z) => s + z.weight, 0);
    let roll = this.rng() * total;
    for (const z of this.zones) { roll -= useOverrides ? this.zoneWeight(z) : z.weight; if (roll <= 0) return z; }
    return this.zones[this.zones.length - 1];
  }

  /** Weighted species pick restricted to those whose spawn habitat includes the chosen zone. */
  pickSpecies(zoneId: SpawnZoneId): OpenSpiritDef {
    const pool = this.catalog.filter(s => s.spawn && s.spawn.habitat.includes(zoneId));
    if (!pool.length) throw new Error('这个区域没有可刷新的星灵：' + zoneId);
    let total = pool.reduce((s, sp) => s + this.speciesWeight(sp), 0);
    let useOverrides = total > 0;
    if (!useOverrides) total = pool.reduce((s, sp) => s + (sp.spawn?.weight ?? 0), 0);
    let roll = this.rng() * total;
    for (const sp of pool) { roll -= useOverrides ? this.speciesWeight(sp) : (sp.spawn?.weight ?? 0); if (roll <= 0) return sp; }
    return pool[pool.length - 1];
  }

  private randomLevel(species: OpenSpiritDef): number { const r = species.spawn?.levelRange ?? [1, 1]; return Math.max(r[0], Math.min(r[1], Math.floor(this.randomBetween(r[0], r[1] + 0.999999)))); }

  /** Pick a random reachable walkable tile center with jitter inside the zone's rect, excluding undesirable spots. */
  pickPosition(zone: SpawnZoneDef, playerX: number, playerY: number, ignoreDist = false): { x: number; y: number } | null {
    const T = this.collision.tile; const tx0 = Math.ceil((zone.x + 6) / T), tx1 = Math.floor((zone.x + zone.w - 6) / T) - 1;
    const ty0 = Math.ceil((zone.y + 6) / T), ty1 = Math.floor((zone.y + zone.h - 6) / T) - 1;
    for (let attempt = 0; attempt < 160; attempt++) {
      const tx = tx0 + Math.floor(this.rng() * (tx1 - tx0 + 1)), ty = ty0 + Math.floor(this.rng() * (ty1 - ty0 + 1));
      if (!this.collision.isReachableTile(tx, ty)) continue;
      const c = this.collision.centerOf(tx, ty); const x = c.x + Math.round((this.rng() - 0.5) * 12), y = c.y + Math.round((this.rng() - 0.5) * 10);
      if (this.collision.circleBlocked(x, y, 11) || inTown(x, y)) continue;
      if (!ignoreDist) {
        if (Math.hypot(x - playerX, y - playerY) < this.opts.minPlayerDist) continue;
        if (this.active.some(sp => Math.hypot(sp.x - x, sp.y - y) < this.opts.minSpawnDist)) continue;
      }
      return { x, y };
    }
    return null;
  }

  /** Spawn one wild spirit (by random zone/species unless forced) if capacity allows. */
  private spawnOne(playerX: number, playerY: number, now: number, forced?: { speciesId?: string; level?: number; zoneId?: SpawnZoneId }): WildSpawn | null {
    const forcedSpecies = forced?.speciesId ? this.catalog.find(s => s.id === forced.speciesId) : undefined;
    if (forced?.speciesId && !forcedSpecies?.spawn) return null;
    const suitableZones = forcedSpecies ? this.zones.filter(z => forcedSpecies.spawn!.habitat.includes(z.id)) : this.zones;
    const zone = forced?.zoneId ? suitableZones.find(z => z.id === forced.zoneId) : forcedSpecies ? suitableZones[Math.floor(this.rng() * suitableZones.length)] : this.pickZone();
    if (!zone) return null;
    const species = forcedSpecies ?? this.pickSpecies(zone.id);
    if (!species || !species.spawn) return null;
    const pos = this.pickPosition(zone, playerX, playerY); if (!pos) return null;
    const level = forced?.level != null ? Math.max(1, Math.min(20, Math.round(forced.level))) : this.randomLevel(species);
    const spawn: WildSpawn = { id: 'wild-' + this.nextId++, speciesId: species.id, level, x: pos.x, y: pos.y, spawnedAt: now };
    this.active.push(spawn); return spawn;
  }

  /** Start a fresh day: clear old wild spirits, place the initial random batch immediately, schedule subsequent spawns. */
  startDay(now: number, playerX: number, playerY: number): WildSpawn[] {
    this.active = []; const spawned: WildSpawn[] = [];
    for (let i = 0; i < Math.min(this.opts.initialSpawns, this.opts.maxActive); i++) { const sp = this.spawnOne(playerX, playerY, now); if (sp) spawned.push(sp); }
    // Gentle variety safeguard: a fresh morning always has at least one forest-edge neighbour (owl/rabbit/fox/deer),
    // so short sessions near town do not show only the two meadow species. Rarity weights still govern which one appears.
    const hasForest = (id: string) => !!this.catalog.find(s => s.id === id)?.spawn?.habitat.includes('forest');
    if (spawned.length > 0 && !spawned.some(sp => hasForest(sp.speciesId))) {
      const forest = this.spawnOne(playerX, playerY, now, { zoneId: 'forest' });
      if (forest) { const dropped = spawned.pop(); if (dropped) { const idx = this.active.findIndex(s => s.id === dropped.id); if (idx >= 0) this.active.splice(idx, 1); } spawned.push(forest); }
    }
    this.nextSpawnAt = now + this.nextInterval(); return spawned;
  }

  /** Advance the spawner while it is daytime. At night it does nothing and never spawns. */
  tick(now: number, isDay: boolean, playerX: number, playerY: number): WildSpawn[] {
    if (!isDay) return [];
    const spawned: WildSpawn[] = [];
    if (now >= this.nextSpawnAt) {
      if (this.active.length < this.opts.maxActive) { const sp = this.spawnOne(playerX, playerY, now); if (sp) spawned.push(sp); }
      this.nextSpawnAt = now + this.nextInterval();
    }
    return spawned;
  }

  /** Remove a wild spirit (captured, defeated the player, or fled). Next random spawn waits for a fresh interval. */
  remove(id: string, now: number): WildSpawn | null {
    const idx = this.active.findIndex(s => s.id === id); if (idx < 0) return null;
    const [removed] = this.active.splice(idx, 1); this.nextSpawnAt = Math.max(this.nextSpawnAt, now + this.nextInterval()); return removed;
  }

  /** Night falls: all wild spirits go home; no spawns until the next fresh day starts. */
  clearAtNight() { this.active = []; this.nextSpawnAt = Infinity; }

  /** QA/debug: force a specific species (or random) to appear now, bypassing only the interval & max cap (for deterministic tests / showcase). */
  forceSpawn(speciesId: string, playerX: number, playerY: number, now: number, level?: number, zoneId?: SpawnZoneId): WildSpawn | null {
    return this.spawnOne(playerX, playerY, now, { speciesId, level, zoneId });
  }
}
