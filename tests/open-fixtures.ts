import { readFileSync } from 'node:fs';
import { CollisionMap } from '../src/open/collision';
import type { CollisionGrid } from '../src/open/types';
import { OPEN_START_POS } from '../src/open/worldData';

export function seededRng(seed = 12345678) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const collisionData: CollisionGrid = JSON.parse(readFileSync(new URL('../public/assets/pixel/open/open-world-collision.json', import.meta.url), 'utf8'));
export const makeCollision = () => new CollisionMap(collisionData).computeReachable(OPEN_START_POS.x, OPEN_START_POS.y);
