import { describe, expect, it } from 'vitest';
import { SpawnManager } from '../src/open/spawnManager';
import { getSpecies, SPECIES_BY_ID, WILD_SPECIES } from '../src/open/registry';
import { OPEN_START_POS, SPAWN_ZONES, inTown } from '../src/open/worldData';
import { makeCollision, seededRng } from './open-fixtures';
import type { RarityId } from '../src/open/types';

const START = OPEN_START_POS;
describe('random habitat-aware wild spawns', () => {
  it('10000 seeded selections decrease with rarity and respect per-species ordering', () => {
    const m = new SpawnManager(makeCollision(), seededRng(23)); const counts: Record<string, number> = {}; const tiers: Record<RarityId, number> = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    for (let i = 0; i < 10000; i++) { const zone = m.pickZone(); const s = m.pickSpecies(zone.id); expect(s.spawn!.habitat).toContain(zone.id); counts[s.id] = (counts[s.id] ?? 0) + 1; tiers[s.rarity]++; }
    expect(tiers.common).toBeGreaterThan(tiers.uncommon); expect(tiers.uncommon).toBeGreaterThan(tiers.rare); expect(tiers.rare).toBeGreaterThan(tiers.legendary); expect(tiers.legendary).toBeGreaterThan(20); expect(tiers.legendary).toBeLessThan(150);
    const ordered = ['lulu', 'yunmian', 'lingling-rabbit', 'windbell-sparrow', 'starlamp-owl', 'xingpao', 'starfox', 'liliwei', 'stardeer']; for (let i = 1; i < ordered.length; i++) expect(counts[ordered[i - 1]]).toBeGreaterThan(counts[ordered[i]]);
  });
  it('initial batch, timed additions and cap all work', () => {
    const m = new SpawnManager(makeCollision(), seededRng()); expect(m.startDay(0, START.x, START.y)).toHaveLength(3); expect(m.tick(6999, true, START.x, START.y)).toHaveLength(0);
    expect(m.tick(13001, true, START.x, START.y)).toHaveLength(1); for (let t = 26000; t < 100000; t += 14000) m.tick(t, true, START.x, START.y); expect(m.active).toHaveLength(4);
  });
  it('initial count never exceeds configured capacity', () => { const m = new SpawnManager(makeCollision(), seededRng(), WILD_SPECIES, SPAWN_ZONES, { maxActive: 2, initialSpawns: 10 }); expect(m.startDay(0, START.x, START.y)).toHaveLength(2); });
  it('500 complete batches place only reachable, nonoverlapping, non-town habitat points', () => {
    const c = makeCollision(), m = new SpawnManager(c, seededRng(99)); const coords = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const list = m.startDay(i * 1000, START.x, START.y); expect(list.length).toBeGreaterThan(0);
      for (const sp of list) { const s = getSpecies(sp.speciesId); expect(c.isReachablePoint(sp.x, sp.y)).toBe(true); expect(c.circleBlocked(sp.x, sp.y, 11)).toBe(false); expect(inTown(sp.x, sp.y)).toBe(false); expect(Math.hypot(sp.x - START.x, sp.y - START.y)).toBeGreaterThanOrEqual(150); expect(s.spawn!.habitat.some(h => { const z = SPAWN_ZONES.find(a => a.id === h)!; return sp.x >= z.x && sp.x <= z.x + z.w && sp.y >= z.y && sp.y <= z.y + z.h; })).toBe(true); expect(sp.level).toBeGreaterThanOrEqual(s.spawn!.levelRange[0]); expect(sp.level).toBeLessThanOrEqual(s.spawn!.levelRange[1]); coords.add(`${sp.x},${sp.y}`); }
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) expect(Math.hypot(list[a].x - list[b].x, list[a].y - list[b].y)).toBeGreaterThanOrEqual(68);
    }
    expect(coords.size).toBeGreaterThan(1000);
  });
  it('night clears all and never refreshes until startDay', () => { const m = new SpawnManager(makeCollision(), seededRng()); m.startDay(0, START.x, START.y); m.clearAtNight(); expect(m.active).toHaveLength(0); expect(m.tick(1e8, false, START.x, START.y)).toEqual([]); expect(m.tick(1e8, true, START.x, START.y)).toEqual([]); expect(m.startDay(1e8, START.x, START.y)).toHaveLength(3); });
  it('removal waits a full interval then creates a different instance', () => {
    const m = new SpawnManager(makeCollision(), seededRng(), WILD_SPECIES, SPAWN_ZONES, { initialSpawns: 1, intervalMinMs: 1000, intervalMaxMs: 1000 }); const [sp] = m.startDay(0, START.x, START.y);
    expect(m.remove(sp.id, 900)).toEqual(sp); expect(m.active).toHaveLength(0); expect(m.tick(1899, true, START.x, START.y)).toEqual([]); const [next] = m.tick(1900, true, START.x, START.y); expect(next.id).not.toBe(sp.id); expect(m.remove('missing', 2000)).toBeNull();
  });
  it('forced QA placement still honors habitats, levels and map safety', () => { const m = new SpawnManager(makeCollision(), seededRng(8)); expect(m.forceSpawn('starfox', START.x, START.y, 0, 100, 'meadow')).toBeNull(); const fox = m.forceSpawn('starfox', START.x, START.y, 0, 100); expect(fox?.level).toBe(20); expect(fox!.y).toBeLessThan(596); expect(m.forceSpawn('missing', START.x, START.y, 0)).toBeNull(); });
  it('reset clears state and impossible placement fails without looping forever', () => {
    const m = new SpawnManager(makeCollision(), seededRng()); m.startDay(0, START.x, START.y); m.reset(); expect(m.active).toEqual([]); expect(() => m.pickSpecies('missing' as any)).toThrow();
    expect(m.pickPosition({ id: 'forest', name: 'blocked', x: -1000, y: -1000, w: 64, h: 64, weight: 1 }, START.x, START.y)).toBeNull();
  });
  it('parent spawn weight overrides steer species and zones and fall back when all zero', () => {
    const m = new SpawnManager(makeCollision(), seededRng(71));
    const zeroed = Object.fromEntries(WILD_SPECIES.map(s => [s.id, 0]));
    m.setSpawnWeights({ species: { ...zeroed, stardeer: 100 }, zones: { meadow: 0, lakeside: 0, forest: 1 } });
    for (let i = 0; i < 40; i++) {
      expect(m.pickZone().id).toBe('forest');
      expect(m.pickSpecies('forest').id).toBe('stardeer');
    }
    m.setSpawnWeights({ species: zeroed, zones: { meadow: 0, lakeside: 0, forest: 0 } });
    expect(m.pickZone().id).toBeTruthy(); expect(m.pickSpecies('forest').id).toBeTruthy();
    m.setSpawnWeights(null);
    expect(SPECIES_BY_ID[m.pickSpecies('meadow').id].spawn!.weight).toBeGreaterThan(0);
  });
});
