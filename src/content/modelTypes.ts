/** Declarative model/asset manifest contracts. A single character or creature's look (texture, frame layout, anchor,
 * animation, world/battle placement) lives in model-manifest.json; Phaser scenes only interpret these descriptors. */
export type Vec2 = [number, number];

export interface TextureAssetDef {
  key: string;
  /** Path relative to the site root (public/). */
  src: string;
  kind: 'image' | 'spritesheet';
  frameWidth?: number;
  frameHeight?: number;
}

export interface AnimationDef {
  key: string;
  texture: string;
  start: number;
  end: number;
  frameRate: number;
  repeat: number;
}

export interface PlayerWorldModel {
  kind: 'player';
  texture: string;
  idleFrame: number;
  origin: Vec2;
  depth: number;
  walkAnims: { down: string; up: string; side: string };
  idleFrames: { down: number[]; up: number[]; side: number[] };
  idleFps: number;
}

/** Followers cover both ground-bound companions (Yaya) and hovering companions (the bell sparrow). */
export interface FollowerWorldModel {
  kind: 'follower';
  texture: string;
  frame: number;
  origin: Vec2;
  depth: number;
  anim: string;
  initialOffset: number;
  lag: number;
  minX: number;
  maxX: number;
  /** ground followers */
  idleFrames?: number[];
  idleFps?: number;
  groundOffsetY?: number;
  groundTargetSideOffset?: number;
  groundTargetLeftOffset?: number;
  groundTargetRightOffset?: number;
  /** hovering followers */
  hoverYOffset?: number;
  bobAmp?: number;
  bobFreq?: number;
  hoverTargetLeftOffset?: number;
  hoverTargetRightOffset?: number;
  flipWithMoveDir?: boolean;
}

export interface WildWorldModel {
  kind: 'wild';
  texture: string;
  frame: number;
  origin: Vec2;
  depth: number;
  bobAmp: number;
  bobDurationMs: number;
  interactionRadiusBonus: number;
  blockOffset: number;
  autoApproachOffset: number;
  friendMark: { texture: string; offsetY: number; bobAmp: number; bobFreq: number; rotateMs: number; scale: number };
}

export type WorldActorModel = PlayerWorldModel | FollowerWorldModel | WildWorldModel;
export type BattleMotion =
  | { type: 'frameSwap'; intervalMs: number }
  | { type: 'float'; toY: number; durationMs: number }
  | { type: 'scaleY'; scale: number; durationMs: number };

export interface BattleActorModel {
  /** First entry is the base texture; an optional second entry is the alternate "bob" frame for texture-swap idle. */
  textures: string[];
  frame?: number;
  anim?: string;
  origin: Vec2;
  x: number;
  y: number;
  depth: number;
  flipX?: boolean;
  motion?: BattleMotion;
}

export interface ActorModel {
  id: string;
  name?: string;
  world?: WorldActorModel;
  battle?: BattleActorModel;
  ui?: { portrait?: string; icon?: string };
}

export interface ModelManifest {
  schemaVersion: number;
  assets: TextureAssetDef[];
  animations: AnimationDef[];
  actors: ActorModel[];
}
