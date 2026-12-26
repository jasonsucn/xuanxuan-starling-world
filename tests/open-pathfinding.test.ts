import { describe, expect, it } from 'vitest';
import { CollisionMap, findHomeArrivalPoint } from '../src/open/collision';
import { BUILDINGS, LAKE, OPEN_START_POS } from '../src/open/worldData';
import { makeCollision, seededRng } from './open-fixtures';

describe('click-to-walk BFS and swept-circle smoothing', () => {
  it('home arrival uses real baked collision and stays safely outside every building', () => {
    const c = makeCollision(), p = findHomeArrivalPoint(c), door = BUILDINGS[0].door;
    expect(c.isReachablePoint(p.x, p.y)).toBe(true);
    expect(c.circleBlocked(p.x, p.y, 7)).toBe(false);
    expect(Math.hypot(p.x - door.x, p.y - door.y)).toBeLessThanOrEqual(46);
    for (const b of BUILDINGS) expect(p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h).toBe(false);
    expect(findHomeArrivalPoint(c)).toEqual(p);
  });
  it('home arrival fails safely when no reachable landing exists', () => {
    const c = new CollisionMap({ width: 32, height: 32, tile: 32, cols: 1, rows: 1, blocked: ['1'] });
    expect(() => findHomeArrivalPoint(c)).toThrow('家门附近没有安全的落脚点');
  });
  it('straight walk returns the exact click and never adds a needless detour', () => { const c = makeCollision(), target = { x: 1328, y: 844 }; expect(c.findPath(OPEN_START_POS, target)).toEqual([target]); });
  it.each(BUILDINGS)('$id obstacle click snaps to the nearest reachable safe point', b => { const c = makeCollision(), click = { x: b.x + b.w / 2, y: b.y + b.h / 2 }; const p = c.nearestWalkable(click.x, click.y)!; expect(c.circleBlocked(p.x, p.y, 7)).toBe(false); expect(c.isReachablePoint(p.x, p.y)).toBe(true); const path = c.findPath(OPEN_START_POS, click); expect(path.at(-1)).toEqual(p); });
  it('clicking across the real lake routes around it without stepping through water', () => { const c = makeCollision(), from = c.nearestWalkable(LAKE.x - LAKE.rx - 15, LAKE.y)!, target = c.nearestWalkable(LAKE.x + LAKE.rx + 30, LAKE.y)!; const path = c.findPath(from, target); expect(path.length).toBeGreaterThan(1); let previous = from; for (const p of path) { expect(c.segmentOpen(previous, p)).toBe(true); previous = p; } expect(path.at(-1)).toEqual(target); });
  it('500 seeded arbitrary clicks always resolve to reachable safe segments', () => { const c = makeCollision(), rng = seededRng(345); for (let i = 0; i < 500; i++) { const click = { x: rng() * 1800 - 100, y: rng() * 1160 - 100 }; const path = c.findPath(OPEN_START_POS, click); expect(path.length).toBeGreaterThan(0); let previous: { x: number; y: number } = OPEN_START_POS; for (const p of path) { expect(c.segmentOpen(previous, p), JSON.stringify({ previous, p })).toBe(true); expect(c.isReachablePoint(p.x, p.y)).toBe(true); previous = p; } } });
  it('rejects invalid coordinates and blocks corner cutting', () => { const c = new CollisionMap({ width: 96, height: 96, tile: 32, cols: 3, rows: 3, blocked: ['010', '100', '000'] }).computeReachable(16, 16); expect(c.segmentOpen({ x: 16, y: 16 }, { x: 48, y: 48 })).toBe(false); expect(c.findPath({ x: 16, y: 16 }, { x: NaN, y: 0 })).toEqual([]); expect(c.nearestWalkable(Infinity, 0)).toBeNull(); });
});
