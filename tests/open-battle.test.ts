import { describe, expect, it } from 'vitest';
import { BattleEngine, calculateDamage, createCombatant, effectiveStat, grantVictoryXp } from '../src/open/battleEngine';
import { getSpecies, SPECIES, WILD_SPECIES } from '../src/open/registry';
import { addBattleXp, stageMultiplier, statsAtLevel, typeMultiplier, xpReward, xpToNext } from '../src/open/rules';
import type { OpenSpiritDef, SkillDef } from '../src/open/types';

const yaya = getSpecies('yaya'), lulu = getSpecies('lulu');
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const testSpecies = (skill: SkillDef): OpenSpiritDef => ({ ...clone(yaya), skills: [clone(yaya.skills[0]), skill], baseStats: { hp: 200, atk: 12, def: 11, spd: 100 } });
const utility = (kind: 'buff' | 'debuff' | 'heal', extra = {}): SkillDef => ({ id: 'utility', name: '辅助', element: 'leaf', category: 'status', power: 0, cooldown: 0, description: '测试', effect: { kind, target: kind === 'debuff' ? 'foe' : 'self', stat: 'atk', stages: 1, turns: 3, healRatio: 0.26, ...extra } });

describe('elemental rules and damage formula', () => {
  it.each([['leaf', 'dew'], ['dew', 'ember'], ['ember', 'leaf']] as const)('%s beats %s with a reciprocal resistance', (a, b) => { expect(typeMultiplier(a, b)).toBe(1.5); expect(typeMultiplier(b, a)).toBeCloseTo(2 / 3); });
  it('star and same-element matchups stay neutral', () => { for (const s of SPECIES) { expect(typeMultiplier('star', s.element)).toBe(1); expect(typeMultiplier(s.element, 'star')).toBe(1); expect(typeMultiplier(s.element, s.element)).toBe(1); } });
  it('matches the documented damage formula including STAB and variance', () => {
    const a = createCombatant(yaya, 1, 'player'), b = createCombatant(lulu, 1, 'enemy'), move = yaya.skills[0];
    const hit = calculateDamage(a, b, move, () => 0.5); expect(hit.amount).toBe(Math.round(11 * (12 / 12) * 0.62 * 1.5 * 1.15)); expect(hit.isStab).toBe(true); expect(hit.multiplier).toBe(1.5); expect(hit.effectiveness).toBe('strong'); expect(hit.effectivenessLabel).toContain('克制');
    expect(calculateDamage(a, b, move, () => 1).amount).toBeGreaterThanOrEqual(calculateDamage(a, b, move, () => 0).amount);
    const neutral = calculateDamage(a, b, { ...move, element: 'star' }, () => 0.5); expect(neutral.isStab).toBe(false); expect(neutral.effectiveness).toBe('normal'); expect(neutral.amount).toBeLessThan(hit.amount);
    expect(calculateDamage(b, a, lulu.skills[0], () => 0.5).effectiveness).toBe('weak');
  });
  it('status causes zero direct damage and attack has a minimum of one', () => {
    const a = createCombatant(yaya, 1, 'player'), b = createCombatant(lulu, 20, 'enemy'); expect(calculateDamage(a, b, yaya.skills[3], () => 0).amount).toBe(0); expect(calculateDamage(a, b, { ...yaya.skills[0], power: 0.01 }, () => 0).amount).toBe(1);
  });
  it('level scaling and stage bounds are readable and bounded', () => { expect(statsAtLevel(yaya, 1)).toEqual(yaya.baseStats); expect(statsAtLevel(yaya, 20).hp).toBe(Math.round(52 * 2.615)); expect(stageMultiplier(-99)).toBe(0.5); expect(stageMultiplier(99)).toBe(2); const a = createCombatant(yaya, 1, 'player'); a.mods.atk.stages = 1; expect(effectiveStat(a, 'atk')).toBe(18); });
});

describe('complete deterministic turn engine', () => {
  it('fast player moves first, and both sides exchange damage in a round', () => { const e = new BattleEngine(yaya, 1, lulu, 1, { rng: () => 0.5 }); const events = e.playerUseSkill(0); expect(events[0]).toMatchObject({ type: 'use-skill', side: 'player' }); expect(events.filter(a => a.type === 'damage')).toHaveLength(2); expect(e.player.hp).toBeLessThan(e.player.maxHp); expect(e.enemy.hp).toBeLessThan(e.enemy.maxHp); expect(e.round).toBe(2); });
  it('fast enemy can defeat player before the player takes any action', () => { const e = new BattleEngine(yaya, 1, getSpecies('starfox'), 20, { rng: () => 0.5 }); e.player.hp = 1; const events = e.playerUseSkill(0); expect(events[0]).toMatchObject({ type: 'use-skill', side: 'enemy' }); expect(e.phase).toBe('lost'); expect(e.player.hp).toBe(0); expect(events.some(a => a.type === 'use-skill' && a.side === 'player')).toBe(false); expect(e.rewardXp()).toBe(0); expect(() => e.playerUseSkill(0)).toThrow('已经结束'); });
  it('speed ties favor the child and speed modifiers affect the next order', () => { const e = new BattleEngine(yaya, 1, yaya, 1, { rng: () => 0.5 }); expect(e.playerUseSkill(0)[0]).toMatchObject({ side: 'player' }); e.enemy.mods.spd = { stages: 1, turns: 3 }; expect(e.playerUseSkill(0)[0]).toMatchObject({ side: 'enemy' }); });
  it('cooldown 1 blocks exactly the following round and never consumes a turn on invalid input', () => {
    const e = new BattleEngine(yaya, 1, lulu, 1, { rng: () => 0.5 }); e.playerUseSkill(1); expect(e.player.skills[1].cooldownRemaining).toBe(1); expect(e.canUse('player', 1)).toBe(false); const before = e.round;
    expect(() => e.playerUseSkill(1)).toThrow('冷却'); expect(e.round).toBe(before); e.playerUseSkill(0); expect(e.player.skills[1].cooldownRemaining).toBe(0); expect(e.canUse('player', 1)).toBe(true); expect(() => e.playerUseSkill(99)).toThrow('没有这个');
  });
  it('buff/debuff clamp at ±2 and expire at the documented round boundary', () => {
    const e = new BattleEngine(testSpecies(utility('buff', { stages: 2, turns: 3 })), 1, lulu, 1, { rng: () => 0.5 }); e.enemy.hp = e.enemy.maxHp = 10000; e.playerUseSkill(1); expect(e.player.mods.atk).toEqual({ stages: 2, turns: 2 }); const again = e.playerUseSkill(1); expect(again).toContainEqual(expect.objectContaining({ type: 'stat', delta: 0, stages: 2 })); e.playerUseSkill(0); e.playerUseSkill(0); expect(e.player.mods.atk).toEqual({ stages: 0, turns: 0 });
    const d = new BattleEngine(testSpecies(utility('debuff', { stages: 2 })), 1, lulu, 1, { rng: () => 0.5 }); d.playerUseSkill(1); expect(d.enemy.mods.atk.stages).toBe(-2); expect(d.player.mods.atk.stages).toBe(0);
  });
  it('heal applies rounded max-HP ratio and never exceeds maximum HP', () => {
    const e = new BattleEngine(testSpecies(utility('heal')), 1, lulu, 1, { rng: () => 0.5 }); e.player.hp = 199; const events = e.playerUseSkill(1); expect(events).toContainEqual(expect.objectContaining({ type: 'heal', amount: 1, hpBefore: 199, hpAfter: 200 }));
    e.player.hp = 100; expect(e.playerUseSkill(1)).toContainEqual(expect.objectContaining({ type: 'heal', amount: 52, hpAfter: 152 }));
  });
  it('AI heals at low health and otherwise selects available attacks/utilities', () => { const e = new BattleEngine(testSpecies(utility('buff')), 1, yaya, 1, { rng: () => 0.5 }); e.enemy.hp = 10; const a = e.playerUseSkill(1); expect(a).toContainEqual(expect.objectContaining({ type: 'heal', source: 'enemy' })); expect(e.enemy.skills[3].cooldownRemaining).toBe(2); });
  it('victory stops retaliation, grants XP and prevents further commands', () => {
    const e = new BattleEngine(yaya, 20, lulu, 1, { seed: 'victory' }); e.enemy.hp = 1; const events = e.playerUseSkill(0); expect(e.phase).toBe('won'); expect(events).toContainEqual({ type: 'faint', side: 'enemy' }); expect(events.some(a => a.type === 'use-skill' && a.side === 'enemy')).toBe(false); expect(e.rewardXp()).toBe(15); expect(e.canUse('player', 0)).toBe(false); expect(e.history).toEqual(events);
    const entry = { level: 1, xp: 17 }; const out = grantVictoryXp(entry, lulu, 1); expect(entry).toEqual({ level: 2, xp: 14 }); expect(out.levelsGained).toBe(1); expect(out.gained).toBe(xpReward(lulu, 1)); expect(out.nextXp).toBe(xpToNext(2));
  });
  it('caps level at 20 with bounded XP', () => { const entry = { level: 19, xp: 0 }; expect(addBattleXp(entry, 1e9)).toBe(1); expect(entry.level).toBe(20); expect(entry.xp).toBe(xpToNext(20) - 1); });
  it('same seed produces identical combat histories without mutating species JSON', () => { const before = clone(yaya); const a = new BattleEngine(yaya, 1, lulu, 1, { seed: 'repeat' }); const b = new BattleEngine(yaya, 1, lulu, 1, { seed: 'repeat' }); for (let i = 0; i < 2; i++) { a.playerUseSkill(i); b.playerUseSkill(i); } expect(a.history).toEqual(b.history); expect(yaya).toEqual(before); });
  it('balance sanity: starter reliably beats level-1 lulu; level-20 fox remains dangerous', () => {
    let wins = 0, losses = 0;
    for (let seed = 0; seed < 100; seed++) {
      for (const [foe, level] of [[lulu, 1], [getSpecies('starfox'), 20]] as const) {
        const e = new BattleEngine(yaya, 1, foe, level, { seed }); let turns = 0;
        while (e.phase === 'command' && turns++ < 80) { const index = e.canUse('player', 1) ? 1 : 0; e.playerUseSkill(index); expect(e.player.hp).toBeGreaterThanOrEqual(0); expect(e.player.hp).toBeLessThanOrEqual(e.player.maxHp); expect(e.enemy.hp).toBeGreaterThanOrEqual(0); }
        expect(e.phase).not.toBe('command'); if (foe.id === 'lulu' && e.phase === 'won') wins++; if (foe.id === 'starfox' && e.phase === 'lost') losses++;
      }
    }
    expect(wins).toBe(100); expect(losses).toBe(100);
  });
  it.each(WILD_SPECIES)('$id fights finish in sensible HP/damage ranges at natural levels', s => { const e = new BattleEngine(yaya, 3, s, s.spawn!.levelRange[0], { seed: 12 }); let turns = 0; while (e.phase === 'command' && turns++ < 100) { const ready = e.playerUsableSkills.filter(a => a.ready && a.skill.category === 'attack').sort((a, b) => b.skill.power - a.skill.power); for (const a of e.playerUseSkill(ready[0].index)) if (a.type === 'damage') { expect(a.amount).toBeGreaterThan(0); expect(a.amount).toBeLessThan(150); } } expect(turns).toBeLessThan(40); expect(e.phase).not.toBe('command'); });
});
