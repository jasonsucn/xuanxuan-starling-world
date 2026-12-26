import { describe, expect, it } from 'vitest';
import { CollisionMap } from '../src/open/collision';
import { BUILDINGS, OPEN_WORLD, OPEN_START_POS, SPAWN_ZONES, TOWN_RECT, inTown, regionAt } from '../src/open/worldData';
import { collisionData, makeCollision } from './open-fixtures';

describe('real baked open-world collision and navigation', () => {
  it('matches map dimensions, tile count, rows and binary columns', () => {
    expect(collisionData.width).toBe(OPEN_WORLD.width); expect(collisionData.height).toBe(OPEN_WORLD.height); expect(collisionData.tile).toBe(32);
    expect(collisionData.cols * collisionData.tile).toBe(1600); expect(collisionData.rows * collisionData.tile).toBe(960); expect(collisionData.blocked).toHaveLength(30);
    for (const row of collisionData.blocked) expect(row).toMatch(/^[01]{50}$/);
    expect(OPEN_WORLD.viewW / OPEN_WORLD.cameraZoom).toBeGreaterThan(640);
  });
  it('spawn is open, in town and connected to most of the world', () => { const c = makeCollision(); expect(c.circleBlocked(OPEN_START_POS.x, OPEN_START_POS.y, 7)).toBe(false); expect(c.isReachablePoint(OPEN_START_POS.x, OPEN_START_POS.y)).toBe(true); expect(c.reachableCount()).toBeGreaterThan(600); expect(regionAt(OPEN_START_POS.x, OPEN_START_POS.y).id).toBe('town'); });
  it.each(BUILDINGS)('$id building footprint blocks walking while its door is reachable', b => {
    const c = makeCollision(); expect(c.circleBlocked(b.x + b.w / 2, b.y + b.h / 2, 7)).toBe(true);
    expect(c.circleBlocked(b.door.x, b.door.y, 7)).toBe(false); expect(c.isReachablePoint(b.door.x, b.door.y)).toBe(true);
  });
  it.each(SPAWN_ZONES)('$id contains many reachable placement tiles and never overlaps town', z => {
    const c = makeCollision(); let n = 0;
    for (let y = 0; y < c.rows; y++) for (let x = 0; x < c.cols; x++) { const p = c.centerOf(x, y); if (p.x < z.x || p.x > z.x + z.w || p.y < z.y || p.y > z.y + z.h) continue; expect(inTown(p.x, p.y)).toBe(false); if (c.isReachableTile(x, y) && !c.circleBlocked(p.x, p.y, 11)) n++; }
    expect(n).toBeGreaterThan(30);
  });
  it('town corridor connects home to the forest', () => { const c = makeCollision(); for (const y of [620, 652, 684, 716, 748, 780, 812, 844]) expect(c.isReachablePoint(1232, y)).toBe(true); });
  it('town has no natural spawn rectangles', () => { for (const z of SPAWN_ZONES) expect(z.x + z.w < TOWN_RECT.x || z.x > TOWN_RECT.x + TOWN_RECT.w || z.y + z.h < TOWN_RECT.y || z.y > TOWN_RECT.y + TOWN_RECT.h).toBe(true); });
  it('rejects malformed row sizes and blocks map boundaries', () => {
    expect(() => new CollisionMap({ ...collisionData, blocked: [] })).toThrow(); expect(() => new CollisionMap({ ...collisionData, blocked: collisionData.blocked.map(() => '') })).toThrow();
    const c = makeCollision(); expect(c.circleBlocked(-1, 100, 7)).toBe(true); expect(c.circleBlocked(1600, 960, 7)).toBe(true); expect(c.isBlockedTile(-1, 0)).toBe(true); expect(c.isReachablePoint(-10, 0)).toBe(false);
  });
  it('circle collision stops before a blocked tile while permitting wall sliding', () => {
    const c = new CollisionMap({ width: 96, height: 96, tile: 32, cols: 3, rows: 3, blocked: ['000', '010', '000'] });
    expect(c.circleBlocked(24, 48, 7)).toBe(false); expect(c.circleBlocked(26, 48, 7)).toBe(true); expect(c.circleBlocked(24, 54, 7)).toBe(false); expect(c.circleBlocked(24, 24, 7)).toBe(false);
    c.computeReachable(16, 16); expect(c.reachableCount()).toBe(8); expect(c.isReachablePoint(48, 48)).toBe(false);
  });
});
