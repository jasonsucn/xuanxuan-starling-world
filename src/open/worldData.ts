import type { SpawnZoneId } from './types';

/** Layout constants shared with tools/art/world-open.js (validated by tests/open-world.test.ts). */
export const OPEN_WORLD = { width: 1600, height: 960, tile: 32, viewW: 480, viewH: 270, cameraZoom: 0.72 } as const;
export const OPEN_START_POS = { x: 1232, y: 844 } as const;
export const TOWN_RECT = { x: 1050, y: 632, w: 498, h: 286 } as const;
export const LAKE = { x: 258, y: 232, rx: 174, ry: 122 } as const;

export type BuildingId = 'home' | 'shop' | 'clinic';
export interface TownServiceDef {
  id: 'shop' | 'clinic';
  name: string;
  exterior: string;
  /** Extension hook: future increments can set `available: true` and register an openService(id) handler without touching world rendering. */
  available: false;
  placeholder: string;
}
export const TOWN_SERVICES: Record<'shop' | 'clinic', TownServiceDef> = {
  shop: { id: 'shop', name: '星芽杂货铺', exterior: '杂货铺门前的风铃叮叮当当，橱窗里摆满了可爱的小罐子。', available: false, placeholder: '杂货铺正在装修中，以后再来看看吧～' },
  clinic: { id: 'clinic', name: '晨风小医馆', exterior: '小医馆的窗户亮亮的，窗台上晒着清香的药草。', available: false, placeholder: '白羽医生正在整理药草，小医馆以后会开放哦～' },
};

export interface BuildingDef {
  id: BuildingId; name: string; x: number; y: number; w: number; h: number;
  /** Interaction point in front of the door (must be on a walkable tile). */
  door: { x: number; y: number };
  nearLabel: string;
  exterior: string;
  service?: TownServiceDef;
}
export const BUILDINGS: BuildingDef[] = [
  { id: 'home', name: '我们的家', x: 1080, y: 644, w: 120, h: 132, door: { x: 1140, y: 816 }, nearLabel: '回家休息', exterior: '暖黄色的小屋，屋顶下挂着星星风铃。这是萱萱和星灵伙伴们的家。' },
  { id: 'shop', name: '星芽杂货铺', x: 1250, y: 664, w: 102, h: 112, door: { x: 1301, y: 816 }, nearLabel: '看看杂货铺', exterior: TOWN_SERVICES.shop.exterior, service: TOWN_SERVICES.shop },
  { id: 'clinic', name: '晨风小医馆', x: 1388, y: 664, w: 102, h: 112, door: { x: 1437, y: 816 }, nearLabel: '看看小医馆', exterior: TOWN_SERVICES.clinic.exterior, service: TOWN_SERVICES.clinic },
];

export interface SpawnZoneDef { id: SpawnZoneId; name: string; x: number; y: number; w: number; h: number; weight: number; }
/** Spawn zones are deliberately broad regions; the spawner picks random walkable, reachable, unoccupied tiles inside them. */
export const SPAWN_ZONES: SpawnZoneDef[] = [
  { id: 'meadow', name: '绒绒原野', x: 66, y: 388, w: 916, h: 512, weight: 0.52 },
  { id: 'lakeside', name: '镜月湖畔', x: 70, y: 76, w: 420, h: 340, weight: 0.10 },
  { id: 'forest', name: '星露林', x: 704, y: 64, w: 820, h: 532, weight: 0.38 },
];
export const SPAWN_ZONE_BY_ID: Record<SpawnZoneId, SpawnZoneDef> = Object.fromEntries(SPAWN_ZONES.map(z => [z.id, z])) as Record<SpawnZoneId, SpawnZoneDef>;

export interface RegionDef { id: string; name: string; kicker: string; subtitle: string; }
export const REGIONS: Record<string, RegionDef> = {
  town: { id: 'town', name: '晨风镇', kicker: '星芽世界 · 晨风镇', subtitle: '暖融融的小镇，有我们的家' },
  meadow: { id: 'meadow', name: '绒绒原野', kicker: '星芽世界 · 绒绒原野', subtitle: '开阔的草地上，星灵会随机来散步' },
  lakeside: { id: 'lakeside', name: '镜月湖畔', kicker: '星芽世界 · 镜月湖', subtitle: '湖水像一面圆圆的小镜子' },
  forest: { id: 'forest', name: '星露林', kicker: '星芽世界 · 星露林', subtitle: '林子深处住着更稀有的星灵' },
};

export function inTown(x: number, y: number): boolean { return x >= TOWN_RECT.x && x <= TOWN_RECT.x + TOWN_RECT.w && y >= TOWN_RECT.y && y <= TOWN_RECT.y + TOWN_RECT.h; }
export function inLake(x: number, y: number, scale = 1): boolean { const nx = (x - LAKE.x) / (LAKE.rx * scale), ny = (y - LAKE.y) / (LAKE.ry * scale); return nx * nx + ny * ny <= 1; }
export function regionAt(x: number, y: number): RegionDef {
  if (inTown(x, y)) return REGIONS.town;
  if (y < 622 && x > 676) return REGIONS.forest;
  if (inLake(x, y, 1.5)) return REGIONS.lakeside;
  return REGIONS.meadow;
}

/** Interaction radius around the player's feet. */
export const NEAR_RADIUS = 48;
