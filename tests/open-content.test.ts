import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createOpenCatalog } from '../src/open/catalog';
import { OPEN_MODEL_MANIFEST as manifest, SPECIES, SPECIES_BY_ID, STARTER_SPECIES, WILD_SPECIES, getSpecies, openActor, speciesPortrait, speciesWorldTexture } from '../src/open/registry';
import { SpawnManager } from '../src/open/spawnManager';
import { ELEMENTS, RARITIES, statsAtLevel } from '../src/open/rules';
import type { ModelManifest } from '../src/content/modelTypes';
import type { OpenSpiritDef } from '../src/open/types';
import { makeCollision, seededRng } from './open-fixtures';

const root = path.resolve(__dirname, '..');
function pngSize(src: string) { const b = readFileSync(path.join(root, 'public', src)); expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a'); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }; }
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('authoritative xingya-open content and extension boundary', () => {
  it('glob discovers every JSON without an explicit species list', () => {
    const files = readdirSync(path.join(root, 'src/content/packs/xingya-open/spirits')).filter(f => f.endsWith('.json'));
    expect(SPECIES).toHaveLength(10); expect(files).toHaveLength(SPECIES.length); expect(files.map(f => f.replace('.json', '')).sort()).toEqual(SPECIES.map(s => s.id).sort());
    expect(STARTER_SPECIES.id).toBe('yaya'); expect(WILD_SPECIES).toHaveLength(9); expect(Object.keys(SPECIES_BY_ID)).toHaveLength(10);
    expect(readFileSync(path.join(root, 'src/open/registry.ts'), 'utf8')).toContain("import.meta.glob('../content/packs/xingya-open/spirits/*.json'");
  });
  it.each(SPECIES)('$id validates element, rarity, stats, skills, spawn rule and model references', s => {
    expect(createOpenCatalog([s], manifest).species).toEqual([s]); expect(getSpecies(s.id)).toBe(s); expect(ELEMENTS[s.element]).toBeTruthy(); expect(RARITIES[s.rarity]).toBeTruthy();
    expect(speciesWorldTexture(s).key).toBeTruthy(); expect(existsSync(path.join(root, 'public', speciesPortrait(s)))).toBe(true);
    const scaled = statsAtLevel(s, 20); expect(scaled.hp).toBeGreaterThan(s.baseStats.hp); expect(scaled.hp).toBeLessThan(300); expect(s.skills.some(k => k.cooldown === 0 && k.category === 'attack')).toBe(true);
  });
  it('all manifest PNGs exist with valid sizes, spritesheet frames and animations', () => {
    expect(manifest.schemaVersion).toBe(1); expect(new Set(manifest.assets.map(a => a.key)).size).toBe(manifest.assets.length);
    const counts = new Map<string, number>();
    for (const a of manifest.assets) { const { width, height } = pngSize(a.src); expect(width).toBeGreaterThan(0); expect(height).toBeGreaterThan(0); if (a.key === 'openWorld') expect([width, height]).toEqual([1600, 960]); if (a.kind === 'spritesheet') { expect(width % a.frameWidth!).toBe(0); expect(height % a.frameHeight!).toBe(0); counts.set(a.key, width / a.frameWidth! * height / a.frameHeight!); } else counts.set(a.key, 1); }
    for (const a of manifest.animations) { expect(a.start).toBeGreaterThanOrEqual(0); expect(a.end).toBeLessThan(counts.get(a.texture)!); expect(a.frameRate).toBeGreaterThan(0); }
    for (const actor of manifest.actors) {
      if (actor.world) { expect(counts.has(actor.world.texture)).toBe(true); if (actor.world.kind === 'wild') expect(actor.world.frame).toBeLessThan(counts.get(actor.world.texture)!); if (actor.world.kind === 'player') { for (const frames of Object.values(actor.world.idleFrames)) for (const f of frames) expect(f).toBeLessThan(counts.get(actor.world.texture)!); for (const key of Object.values(actor.world.walkAnims)) expect(manifest.animations.some(a => a.key === key)).toBe(true); } }
      for (const t of actor.battle?.textures ?? []) expect(counts.has(t)).toBe(true);
      if (actor.ui?.portrait) pngSize(actor.ui.portrait);
    }
  });
  it('a new species needs only JSON + manifest entry; codex and spawner discover it with no engine edits', () => {
    const extra: OpenSpiritDef = { ...clone(getSpecies('lulu')), id: 'test-new-spirit', no: 99, name: '扩展测试星灵', model: 'test-new-model' };
    const m: ModelManifest = clone(manifest); m.actors.push({ ...clone(openActor('lulu')), id: extra.model });
    const c = createOpenCatalog([...SPECIES, JSON.parse(JSON.stringify(extra))], m);
    expect(c.species.map(s => s.id)).toContain(extra.id); expect(c.byId[extra.id].model).toBe(extra.model); expect(c.wild.map(s => s.id)).toContain(extra.id);
    const spawner = new SpawnManager(makeCollision(), seededRng(15), c.wild); const sp = spawner.forceSpawn(extra.id, 1232, 844, 1, 2, 'meadow'); expect(sp?.speciesId).toBe(extra.id);
  });
  it.each([
    ['duplicate id', (s: OpenSpiritDef[]) => s.push(clone(s[0]))],
    ['unknown element', (s: OpenSpiritDef[]) => { s[0].element = 'ice' as any; }],
    ['missing model', (s: OpenSpiritDef[]) => { s[0].model = 'no-model'; }],
    ['invalid stats', (s: OpenSpiritDef[]) => { s[0].baseStats.hp = -1; }],
    ['no free attack', (s: OpenSpiritDef[]) => { s[0].skills.forEach(k => k.cooldown = 1); }],
    ['invalid spawn', (s: OpenSpiritDef[]) => { s[1].spawn!.weight = 0; }],
    ['invalid skill effect', (s: OpenSpiritDef[]) => { s[0].skills[3].effect!.healRatio = 2; }],
  ] as const)('rejects %s at load time instead of silently hiding broken content', (_label, mutate) => { const s = clone(SPECIES); mutate(s); expect(() => createOpenCatalog(s, manifest)).toThrow('星灵内容'); });
  it('unknown actor/species lookup fails explicitly', () => { expect(() => getSpecies('unknown')).toThrow(); expect(() => openActor('unknown')).toThrow(); });
});
