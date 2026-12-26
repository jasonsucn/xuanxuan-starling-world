import type { CollisionGrid } from './types';
import { BUILDINGS } from './worldData';

/** Nearest safe reachable tile centre at home; prefer the south side on ties. */
export function findHomeArrivalPoint(collision: CollisionMap): { x: number; y: number } {
  const door = BUILDINGS[0].door, [cx, cy] = collision.tileOf(door.x, door.y);
  const candidates: { x: number; y: number }[] = [];
  for (let ty = cy - 3; ty <= cy + 3; ty++) for (let tx = cx - 3; tx <= cx + 3; tx++) {
    const p = collision.centerOf(tx, ty);
    if (Math.hypot(p.x - door.x, p.y - door.y) <= 46 && collision.isReachablePoint(p.x, p.y) && !collision.circleBlocked(p.x, p.y, 7)) candidates.push(p);
  }
  candidates.sort((a, b) => Math.hypot(a.x - door.x, a.y - door.y) - Math.hypot(b.x - door.x, b.y - door.y) || Number(b.y >= door.y) - Number(a.y >= door.y) || Math.abs(a.x - door.x) - Math.abs(b.x - door.x));
  if (!candidates.length) throw new Error('家门附近没有安全的落脚点');
  return candidates[0];
}

/** Tile collision grid with circle-vs-tile tests and a reachability flood-fill from the player's start tile. */
export class CollisionMap {
  readonly cols: number; readonly rows: number; readonly tile: number; readonly width: number; readonly height: number;
  private readonly blocked: Uint8Array; private readonly reachable: Uint8Array;
  constructor(data: CollisionGrid) {
    this.cols = data.cols; this.rows = data.rows; this.tile = data.tile; this.width = data.width; this.height = data.height;
    if (data.blocked.length !== this.rows) throw new Error('碰撞网格行数不匹配');
    this.blocked = new Uint8Array(this.cols * this.rows); this.reachable = new Uint8Array(this.cols * this.rows);
    for (let ty = 0; ty < this.rows; ty++) { const row = data.blocked[ty]; if (row.length !== this.cols) throw new Error('碰撞网格列数不匹配'); for (let tx = 0; tx < this.cols; tx++) this.blocked[ty * this.cols + tx] = row.charCodeAt(tx) === 49 ? 1 : 0; }
  }
  isBlockedTile(tx: number, ty: number): boolean { if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true; return this.blocked[ty * this.cols + tx] === 1; }
  tileOf(x: number, y: number): [number, number] { return [Math.floor(x / this.tile), Math.floor(y / this.tile)]; }
  centerOf(tx: number, ty: number): { x: number; y: number } { return { x: tx * this.tile + this.tile / 2, y: ty * this.tile + this.tile / 2 }; }
  /** True when a character of radius r (feet circle) would overlap a blocked tile or leave the map. */
  circleBlocked(x: number, y: number, r: number): boolean {
    if (x - r < 0 || y - r < 0 || x + r > this.width || y + r > this.height) return true;
    const tx0 = Math.floor((x - r) / this.tile), tx1 = Math.floor((x + r) / this.tile), ty0 = Math.floor((y - r) / this.tile), ty1 = Math.floor((y + r) / this.tile);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!this.isBlockedTile(tx, ty)) continue;
      const rx = tx * this.tile, ry = ty * this.tile; const nx = Math.max(rx, Math.min(x, rx + this.tile)), ny = Math.max(ry, Math.min(y, ry + this.tile));
      const dx = x - nx, dy = y - ny; if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }
  /** Flood-fill all open tiles reachable from the tile under (x,y). Passability uses open tile adjacency (4-neighbour). */
  computeReachable(x: number, y: number): this {
    this.reachable.fill(0); const [sx, sy] = this.tileOf(x, y); if (this.isBlockedTile(sx, sy)) return this;
    const q: number[] = [sy * this.cols + sx]; this.reachable[q[0]] = 1; let head = 0;
    while (head < q.length) {
      const idx = q[head++], tx = idx % this.cols, ty = (idx - tx) / this.cols;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = tx + dx, ny = ty + dy; if (this.isBlockedTile(nx, ny)) continue; const ni = ny * this.cols + nx; if (this.reachable[ni]) continue; this.reachable[ni] = 1; q.push(ni);
      }
    }
    return this;
  }
  isReachableTile(tx: number, ty: number): boolean { if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return false; return this.reachable[ty * this.cols + tx] === 1; }
  isReachablePoint(x: number, y: number): boolean { const [tx, ty] = this.tileOf(x, y); return this.isReachableTile(tx, ty); }
  /** Number of reachable open tiles (useful for diagnostics/tests). */
  reachableCount(): number { let n = 0; for (const v of this.reachable) n += v; return n; }

  /** A swept feet circle, not just endpoint checks; prevents diagonal wall/corner cutting. */
  segmentOpen(a: { x: number; y: number }, b: { x: number; y: number }, radius = 7): boolean {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
    for (let i = 0; i <= steps; i++) if (this.circleBlocked(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps, radius)) return false;
    return true;
  }
  nearestWalkable(x: number, y: number, radius = 7): { x: number; y: number } | null {
    if (Number.isFinite(x) && Number.isFinite(y) && this.isReachablePoint(x, y) && !this.circleBlocked(x, y, radius)) return { x, y };
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let best: { x: number; y: number } | null = null, distance = Infinity;
    for (let ty = 0; ty < this.rows; ty++) for (let tx = 0; tx < this.cols; tx++) {
      if (!this.isReachableTile(tx, ty)) continue;
      const p = this.centerOf(tx, ty); if (this.circleBlocked(p.x, p.y, radius)) continue;
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < distance) { distance = d; best = p; }
    }
    return best;
  }
  /** Four-neighbour BFS, then swept-circle line-of-sight smoothing. Blocked clicks snap to the nearest reachable tile. */
  findPath(from: { x: number; y: number }, click: { x: number; y: number }, radius = 7): { x: number; y: number }[] {
    const target = this.nearestWalkable(click.x, click.y, radius);
    if (!target || this.circleBlocked(from.x, from.y, radius) || !this.isReachablePoint(from.x, from.y)) return [];
    if (this.segmentOpen(from, target, radius)) return [target];
    const [sx, sy] = this.tileOf(from.x, from.y), [gx, gy] = this.tileOf(target.x, target.y);
    const start = sy * this.cols + sx, end = gy * this.cols + gx;
    const parents = new Int32Array(this.cols * this.rows).fill(-1), queue = [start]; parents[start] = start;
    for (let head = 0; head < queue.length && parents[end] === -1; head++) {
      const id = queue[head], tx = id % this.cols, ty = Math.floor(id / this.cols);
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nx = tx + dx, ny = ty + dy, ni = ny * this.cols + nx;
        const center = this.centerOf(nx, ny);
        if (!this.isReachableTile(nx, ny) || parents[ni] !== -1 || this.circleBlocked(center.x, center.y, radius)) continue;
        parents[ni] = id; queue.push(ni);
      }
    }
    if (parents[end] === -1) return [];
    const reverse: { x: number; y: number }[] = [target];
    for (let id = end; ; id = parents[id]) { reverse.push(this.centerOf(id % this.cols, Math.floor(id / this.cols))); if (id === start) break; }
    const points = reverse.reverse(), out: { x: number; y: number }[] = []; let anchor = from;
    for (let i = 0; i < points.length;) {
      let next = i; for (let j = i; j < points.length; j++) { if (this.segmentOpen(anchor, points[j], radius)) next = j; }
      out.push(points[next]); anchor = points[next]; i = next + 1;
    }
    return out;
  }
}
