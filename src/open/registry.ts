import manifestJson from '../content/packs/xingya-open/model-manifest.json';
import type { ActorModel, ModelManifest, WildWorldModel } from '../content/modelTypes';
import type { OpenSpiritDef } from './types';
import { createOpenCatalog } from './catalog';

/**
 * Species catalog extension interface: EVERY JSON file under `src/content/packs/xingya-open/spirits/` is auto-registered.
 * Adding a new star spirit = add `spirits/<id>.json` + its textures/actor entry in `model-manifest.json` (see docs).
 * Codex, spawner, battle, partner roster and validation all iterate this catalog; no engine switch statements to edit.
 */
const speciesModules = import.meta.glob('../content/packs/xingya-open/spirits/*.json', { eager: true, import: 'default' });
const catalog = createOpenCatalog(Object.values(speciesModules), manifestJson as unknown as ModelManifest);
export const SPECIES = catalog.species;
export const SPECIES_BY_ID = catalog.byId;
export function getSpecies(id: string): OpenSpiritDef { const s = SPECIES_BY_ID[id]; if (!s) throw new Error(`未知星灵：${id}`); return s; }
export const STARTER_SPECIES: OpenSpiritDef = getSpecies('yaya');
export const WILD_SPECIES = catalog.wild;

export const OPEN_MODEL_MANIFEST = manifestJson as unknown as ModelManifest;
export const OPEN_ACTORS_BY_ID: Record<string, ActorModel> = Object.fromEntries(OPEN_MODEL_MANIFEST.actors.map(a => [a.id, a]));
export function openActor(id: string): ActorModel { const a = OPEN_ACTORS_BY_ID[id]; if (!a) throw new Error(`缺少模型描述：${id}`); return a; }
export function speciesActor(species: OpenSpiritDef): ActorModel { return openActor(species.model); }
export function speciesPortrait(species: OpenSpiritDef): string { return speciesActor(species).ui?.portrait ?? ''; }
export function speciesWorldTexture(species: OpenSpiritDef): { key: string; frame?: number; bobAmp?: number; bobDurationMs?: number; origin: [number, number] } {
  const world = speciesActor(species).world; if (!world || world.kind !== 'wild') throw new Error(`星灵 ${species.id} 缺少野生/伙伴世界模型`);
  return { key: world.texture, frame: world.frame, bobAmp: world.bobAmp, bobDurationMs: world.bobDurationMs, origin: world.origin };
}
export function wildWorldModel(species: OpenSpiritDef): WildWorldModel {
  const world = speciesActor(species).world; if (!world || world.kind !== 'wild') throw new Error(`星灵 ${species.id} 需要 kind=wild 的世界模型`);
  return world;
}
export const OPEN_COLLISION_URL = 'assets/pixel/open/open-world-collision.json';
export const OPEN_WORLD_TEXTURE_KEY = 'openWorld';
