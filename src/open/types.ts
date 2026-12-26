/** Open-world data contracts: species catalog, elemental/rarity rules, skills, spawns and collision. */
export type ElementId = 'leaf' | 'dew' | 'ember' | 'star';
export type RarityId = 'common' | 'uncommon' | 'rare' | 'legendary';
export type StatKey = 'hp' | 'atk' | 'def' | 'spd';
export type SpawnZoneId = 'meadow' | 'lakeside' | 'forest';
export type StatBlock = Record<StatKey, number>;

export interface ElementDef { id: ElementId; name: string; color: string; softColor: string; strongAgainst: ElementId[]; weakAgainst: ElementId[]; blurb: string; }
export interface RarityDef { id: RarityId; name: string; stars: number; color: string; softColor: string; xpBonus: number; blurb: string; }

export interface SkillEffect {
  kind: 'heal' | 'buff' | 'debuff';
  /** heal/buff target self; debuff target foe. `target` is explicit so future skills can be creative. */
  target: 'self' | 'foe';
  stat?: Exclude<StatKey, 'hp'>;
  stages?: number;
  turns?: number;
  healRatio?: number;
}

export interface SkillDef {
  id: string;
  name: string;
  element: ElementId;
  category: 'attack' | 'status';
  power: number;
  cooldown: number;
  description: string;
  effect?: SkillEffect;
}

export interface SpawnRule { habitat: SpawnZoneId[]; weight: number; levelRange: [number, number]; }

export interface OpenSpiritDef {
  id: string;
  no: number;
  name: string;
  title: string;
  rarity: RarityId;
  element: ElementId;
  model: string;
  description: string;
  baseStats: StatBlock;
  skills: SkillDef[];
  starter?: boolean;
  spawn: SpawnRule | null;
  intro?: string;
  captureLine?: string;
  faintLine?: string;
  modelingNote?: string;
}

/** One wild star spirit currently present in the open world (not persisted: random spawns re-roll each session). */
export interface WildSpawn {
  id: string;
  speciesId: string;
  level: number;
  x: number;
  y: number;
  spawnedAt: number;
}

/** Parsed collision grid (from the baked open-world map). */
export interface CollisionGrid { width: number; height: number; tile: number; cols: number; rows: number; blocked: string[]; meta?: Record<string, unknown>; }

/** What the player can interact with near their feet. */
export type WorldNear =
  | { kind: 'wild'; spawn: WildSpawn; name: string; rarity: RarityId; level: number; dist: number }
  | { kind: 'home'; name: string; dist: number }
  | { kind: 'building'; buildingId: 'shop' | 'clinic'; name: string; dist: number; service: 'shop' | 'clinic'; available: false }
  | null;

export interface WorldPublicState {
  x: number; y: number; regionId: string; regionName: string; moving: boolean; dir: string;
  near: { kind: 'wild' | 'home' | 'building'; name: string; rarity?: RarityId; level?: number; buildingId?: string } | null;
  spawnCount: number;
  /** Screen-percentage anchor for the DOM speech bubble above the nearest target (computed from the live camera). */
  bubble: { leftPct: number; topPct: number } | null;
}
