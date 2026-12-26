import type { ElementDef, ElementId, OpenSpiritDef, RarityDef, RarityId, SkillDef, StatBlock, StatKey } from './types';

/** Four child-friendly elements. Leaf > Dew > Ember > Leaf; Star is gentle & neutral to everything. */
export const ELEMENTS: Record<ElementId, ElementDef> = {
  leaf: { id: 'leaf', name: '叶', color: '#7fc96a', softColor: '#d8f3bf', strongAgainst: ['dew'], weakAgainst: ['ember'], blurb: '叶克露，却被焰克制。嫩芽与青草的温柔力量。' },
  dew: { id: 'dew', name: '露', color: '#63c7dc', softColor: '#d3f7fb', strongAgainst: ['ember'], weakAgainst: ['leaf'], blurb: '露克焰，却被叶克制。清晨露水与湖水的清凉力量。' },
  ember: { id: 'ember', name: '焰', color: '#ff9a58', softColor: '#ffe1c0', strongAgainst: ['leaf'], weakAgainst: ['dew'], blurb: '焰克叶，却被露克制。暖融融又有点淘气的火焰力量。' },
  star: { id: 'star', name: '星', color: '#bca6ef', softColor: '#eee6ff', strongAgainst: [], weakAgainst: [], blurb: '星光柔和，不克制其他属性，也不会被任何属性克制。' },
};
export const ELEMENT_ORDER: ElementId[] = ['leaf', 'dew', 'ember', 'star'];

export const RARITIES: Record<RarityId, RarityDef> = {
  common: { id: 'common', name: '常见', stars: 1, color: '#b9d6a5', softColor: '#e9f4dc', xpBonus: 0, blurb: '在星原野上比较常遇到的新朋友。' },
  uncommon: { id: 'uncommon', name: '少见', stars: 2, color: '#8cdbe1', softColor: '#dcf7f8', xpBonus: 0.25, blurb: '要多走一走、多找一找才能遇见。' },
  rare: { id: 'rare', name: '稀有', stars: 3, color: '#ffbe6a', softColor: '#ffecd0', xpBonus: 0.6, blurb: '神出鬼没的稀有星灵，喜欢藏在星露林深处。' },
  legendary: { id: 'legendary', name: '传说', stars: 4, color: '#f0b8ff', softColor: '#f9e7ff', xpBonus: 1.1, blurb: '传说中的星灵，只会在星露林里偶尔现身。' },
};
export const RARITY_ORDER: RarityId[] = ['common', 'uncommon', 'rare', 'legendary'];

export function typeMultiplier(attack: ElementId, defender: ElementId): number {
  const a = ELEMENTS[attack]; if (!a) return 1;
  if (a.strongAgainst.includes(defender)) return 1.5;
  if (a.weakAgainst.includes(defender)) return 2 / 3;
  return 1;
}
export function effectivenessLabel(mult: number): string { if (mult > 1.05) return '克制！效果很好'; if (mult < 0.95) return '效果微弱…'; return ''; }
export const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spd'];
export const STAT_LABELS: Record<StatKey, string> = { hp: '生命', atk: '攻击', def: '防御', spd: '速度' };
export function stageMultiplier(stages: number): number { const table = [0.5, 0.67, 1, 1.5, 2]; return table[Math.max(0, Math.min(4, Math.round(stages) + 2))]; }

/** Level scaling: +8.5% of base stats per level (level 1..20). Stats are rounded for readable child-friendly numbers. */
export function statsAtLevel(species: Pick<OpenSpiritDef, 'baseStats'>, level: number): StatBlock {
  const k = 1 + 0.085 * (Math.max(1, Math.min(20, level)) - 1);
  return { hp: Math.max(1, Math.round(species.baseStats.hp * k)), atk: Math.max(1, Math.round(species.baseStats.atk * k)), def: Math.max(1, Math.round(species.baseStats.def * k)), spd: Math.max(1, Math.round(species.baseStats.spd * k)) };
}
export function xpToNext(level: number): number { return 18 + (Math.max(1, level) - 1) * 12; }
export function xpReward(species: Pick<OpenSpiritDef, 'rarity'>, level: number): number { return Math.round((11 + level * 4) * (1 + RARITIES[species.rarity].xpBonus)); }

/** Apply battle XP to a roster entry, returning how many levels were gained. */
export function addBattleXp(entry: { level: number; xp: number }, gained: number): number {
  let ups = 0; entry.xp += Math.max(0, Math.round(gained));
  while (entry.level < 20 && entry.xp >= xpToNext(entry.level)) { entry.xp -= xpToNext(entry.level); entry.level++; ups++; }
  if (entry.level >= 20) entry.xp = Math.min(entry.xp, xpToNext(20) - 1);
  return ups;
}

export function rarityStars(rarity: RarityId): string { return '★'.repeat(RARITIES[rarity].stars); }

export type SkillType = 'attack' | 'defense' | 'buff' | 'heal' | 'debuff';
export const SKILL_TYPES: Record<SkillType, { label: string; color: string; dark: string }> = {
  attack: { label: '攻击', color: '#ffa18b', dark: '#542b32' },
  defense: { label: '防御', color: '#8bcaff', dark: '#183e61' },
  buff: { label: '增益', color: '#ffe180', dark: '#514423' },
  heal: { label: '恢复', color: '#92edb2', dark: '#174c3c' },
  debuff: { label: '减益', color: '#d3afff', dark: '#42305e' },
};
export function skillType(skill: SkillDef): SkillType {
  if (skill.category === 'attack') return 'attack';
  if (skill.effect?.kind === 'heal') return 'heal';
  if (skill.effect?.kind === 'debuff') return 'debuff';
  return skill.effect?.stat === 'def' ? 'defense' : 'buff';
}
