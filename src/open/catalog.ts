import type { ActorModel, ModelManifest } from '../content/modelTypes';
import { ELEMENTS, RARITIES } from './rules';
import type { OpenSpiritDef } from './types';

/** Data-only extension boundary used by the JSON glob, codex, battles and spawn manager. */
export function createOpenCatalog(definitions: unknown[], manifest: ModelManifest) {
  const assets = new Set(manifest.assets.map(a => a.key));
  const actors = new Map<string, ActorModel>(manifest.actors.map(a => [a.id, a]));
  const ids = new Set<string>(), numbers = new Set<number>();
  const fail = (id: string, why: string): never => { throw new Error(`星灵内容 ${id}: ${why}`); };
  const species = definitions.map(raw => {
    const s = raw as OpenSpiritDef;
    const id = s?.id ?? '?';
    if (!s || !/^[a-z][a-z0-9-]{1,39}$/.test(id) || ids.has(id)) fail(id, 'id 缺失、重复或不合法');
    ids.add(id);
    if (!Number.isInteger(s.no) || s.no < 1 || numbers.has(s.no)) fail(id, '图鉴编号缺失或重复');
    numbers.add(s.no);
    if (!Object.hasOwn(ELEMENTS, s.element) || !Object.hasOwn(RARITIES, s.rarity)) fail(id, '属性/稀有度不合法');
    for (const key of ['name', 'title', 'description'] as const) if (typeof s[key] !== 'string' || !s[key].trim()) fail(id, `${key} 不能为空`);
    for (const stat of ['hp', 'atk', 'def', 'spd'] as const) if (!Number.isInteger(s.baseStats?.[stat]) || s.baseStats[stat] <= 0) fail(id, `${stat} 必须为正整数`);
    const actor = actors.get(s.model);
    if (!actor || actor.world?.kind !== 'wild' || !actor.battle?.textures.length || !actor.ui?.portrait) fail(id, '需要完整的世界、战斗和图鉴模型');
    const model = actor!;
    for (const texture of [model.world!.texture, ...model.battle!.textures]) if (!assets.has(texture)) fail(id, `模型引用不存在的纹理 ${texture}`);
    if (!Array.isArray(s.skills) || s.skills.length < 2 || s.skills.length > 4) fail(id, '需要 2–4 个技能');
    const skillIds = new Set<string>();
    for (const k of s.skills) {
      if (!k.id || skillIds.has(k.id) || !k.name || !k.description) fail(id, '技能名称/id/介绍缺失或重复');
      skillIds.add(k.id);
      if (!Object.hasOwn(ELEMENTS, k.element) || !['attack', 'status'].includes(k.category)) fail(id, '技能属性/类别不合法');
      if (!Number.isInteger(k.cooldown) || k.cooldown < 0 || k.cooldown > 8 || !Number.isFinite(k.power) || (k.category === 'attack' ? k.power <= 0 : k.power !== 0)) fail(id, '技能威力/冷却不合法');
      if (k.category === 'status' && !k.effect) fail(id, '辅助技能需要效果');
      if (k.effect) {
        const e = k.effect;
        if (!['heal', 'buff', 'debuff'].includes(e.kind) || !['self', 'foe'].includes(e.target)) fail(id, '技能效果不合法');
        if (e.kind === 'heal') { if (!(e.healRatio! > 0 && e.healRatio! <= 1)) fail(id, '治疗比例不合法'); }
        else if (!['atk', 'def', 'spd'].includes(e.stat!) || !Number.isInteger(e.stages) || e.stages! < 1 || e.stages! > 2 || !Number.isInteger(e.turns) || e.turns! < 1 || e.turns! > 8) fail(id, '增益/减益不合法');
      }
    }
    if (!s.skills.some(k => k.category === 'attack' && k.cooldown === 0)) fail(id, '需要一个无冷却攻击，避免无技能可用');
    if (s.starter) { if (s.spawn !== null) fail(id, '初始伙伴不能自然刷新'); }
    else {
      const p = s.spawn;
      if (!p || !Array.isArray(p.habitat) || !p.habitat.length || p.habitat.some(h => !['meadow', 'lakeside', 'forest'].includes(h)) || !Number.isFinite(p.weight) || p.weight <= 0 || p.levelRange?.length !== 2 || p.levelRange.some(l => !Number.isInteger(l) || l < 1 || l > 20) || p.levelRange[0] > p.levelRange[1]) fail(id, '刷新规则不合法');
    }
    return s;
  }).sort((a, b) => a.no - b.no);
  return { species, byId: Object.fromEntries(species.map(s => [s.id, s])) as Record<string, OpenSpiritDef>, wild: species.filter(s => s.spawn && !s.starter) };
}
