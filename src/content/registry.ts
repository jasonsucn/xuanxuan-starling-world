import packJson from './packs/rongrong-meadow/pack.json';
import mapJson from './packs/rongrong-meadow/maps/rongrong-meadow.json';
import builtinQuestionsJson from './packs/rongrong-meadow/questions/builtin.json';
import luluJson from './packs/rongrong-meadow/spirits/lulu.json';
import windbellJson from './packs/rongrong-meadow/spirits/windbell-sparrow.json';
import yayaJson from './packs/rongrong-meadow/spirits/yaya.json';
import linglingRabbitJson from './packs/rongrong-meadow/spirits/lingling-rabbit.json';
import starlampOwlJson from './packs/rongrong-meadow/spirits/starlamp-owl.json';
import modelManifestJson from './packs/rongrong-meadow/model-manifest.json';
import type { PlayMode, QuestionRecord, SpiritDefinition } from './types';
import type { ActorModel, ModelManifest } from './modelTypes';

export interface MapRegion {
  id: string; index: number; name: string; kicker: string; chapter: string;
  xMin: number; xMax: number; subtitle: string; objective: string; musicTheme: string;
}
export interface MapInteractable {
  id: string; kind: 'wild' | 'landmark'; spiritId?: string; x: number; yOffset?: number; radius: number;
  nearLabel: string; farLabel?: string; bubbleName: string; bubble: string; bubbleHeight?: number; message?: string;
  /** Optional copy used once this interactable's spirit has become a friend (falls back to nearLabel / bubble). */
  friendLabel?: string; friendBubble?: string;
}
export interface WorldMapDef {
  id: string; name: string; packId: string; size: [number, number]; viewSize: [number, number];
  start: { x: number; offsetY: number }; pathKeys: [number, number][];
  walk: { xMin: number; xMax: number; offsetMin: number; offsetMax: number };
  regions: MapRegion[]; interactables: MapInteractable[];
  wildSpiritSpawns: { id: string; spiritId: string; x: number; yOffset: number }[];
  ambient: Record<string, unknown>;
}

export const PACK = packJson;
export const WORLD_MAP = mapJson as unknown as WorldMapDef;
export const BUILTIN_QUESTIONS = builtinQuestionsJson as unknown as QuestionRecord[];
export const SPIRITS: SpiritDefinition[] = [luluJson, windbellJson, yayaJson, linglingRabbitJson, starlampOwlJson] as unknown as SpiritDefinition[];
export const SPIRITS_BY_ID: Record<string, SpiritDefinition> = Object.fromEntries(SPIRITS.map(s => [s.id, s]));

export const LULU = SPIRITS_BY_ID.lulu;
export const YAYA = SPIRITS_BY_ID.yaya;
export const WINDBELL = SPIRITS_BY_ID['windbell-sparrow'];
export const LINGLING = SPIRITS_BY_ID['lingling-rabbit'];
export const STARLAMP = SPIRITS_BY_ID['starlamp-owl'];

/** Actor/asset manifest: the single source of truth for textures, animations and character placement. */
export const MODEL_MANIFEST = modelManifestJson as unknown as ModelManifest;
export const ACTORS_BY_ID: Record<string, ActorModel> = Object.fromEntries(MODEL_MANIFEST.actors.map(a => [a.id, a]));

export function actorModel(actorId: string): ActorModel {
  const actor = ACTORS_BY_ID[actorId];
  if (!actor) throw new Error(`Unknown actor model: ${actorId}`);
  return actor;
}

/** Resolve the visual actor of a spirit via its content-pack `model` id (defaults to the spirit id). */
export function actorModelForSpirit(spirit: SpiritDefinition): ActorModel {
  return actorModel(spirit.model ?? spirit.id);
}

/** Path centreline used by ExploreScene (logical world y for a given x). */
export function pathY(x: number, map: WorldMapDef = WORLD_MAP): number {
  const keys = map.pathKeys; const xx = Math.max(0, Math.min(map.size[0], x));
  for (let i = 1; i < keys.length; i++) {
    if (xx <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i]; const t = (xx - a[0]) / (b[0] - a[0]); const s = t * t * (3 - 2 * t);
      return a[1] + (b[1] - a[1]) * s;
    }
  }
  return keys[keys.length - 1][1];
}

export function regionAt(x: number, map: WorldMapDef = WORLD_MAP): MapRegion {
  for (const r of map.regions) if (x >= r.xMin && x < r.xMax) return r;
  return map.regions[map.regions.length - 1];
}

export function skillNeedsQuiz(mode: PlayMode, kind: 'basic' | 'enhanced' | 'invite'): boolean {
  if (kind === 'invite') return true;
  if (mode === 'relaxed') return false;
  if (mode === 'strict') return true;
  return kind === 'enhanced';
}

export const MODE_LABELS: Record<PlayMode, string> = {
  energy: '星能模式', strict: '严格模式', relaxed: '轻松模式',
};
