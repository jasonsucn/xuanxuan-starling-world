import { ELEMENTS, RARITIES, addBattleXp, effectivenessLabel, stageMultiplier, statsAtLevel, typeMultiplier, xpReward, xpToNext } from './rules';
import type { ElementId, OpenSpiritDef, RarityId, SkillDef, StatKey } from './types';

export type BattleSide = 'player' | 'enemy';
export type BattlePhase = 'command' | 'won' | 'lost';

export interface CombatSkill extends SkillDef { cooldownRemaining: number; }
export interface StatMod { stages: number; turns: number; }
export interface Combatant {
  side: BattleSide;
  speciesId: string; name: string; level: number; element: ElementId; rarity: RarityId;
  maxHp: number; hp: number; atk: number; def: number; spd: number;
  skills: CombatSkill[];
  mods: Record<'atk' | 'def' | 'spd', StatMod>;
  species: OpenSpiritDef;
}

export type BattleEvent =
  | { type: 'use-skill'; side: BattleSide; skillId: string; skillName: string; element: ElementId; category: 'attack' | 'status'; effectKind?: string }
  | { type: 'damage'; source: BattleSide; target: BattleSide; element: ElementId; amount: number; hpBefore: number; hpAfter: number; maxHp: number; effectiveness: 'strong' | 'normal' | 'weak'; effectivenessLabel: string; multiplier: number; isStab: boolean }
  | { type: 'heal'; source: BattleSide; target: BattleSide; amount: number; hpBefore: number; hpAfter: number; maxHp: number }
  | { type: 'stat'; source: BattleSide; target: BattleSide; stat: 'atk' | 'def' | 'spd'; delta: number; stages: number; turns: number }
  | { type: 'faint'; side: BattleSide }
  | { type: 'round-end'; round: number };

export interface BattleOptions { seed?: number | string; rng?: () => number; }

function hashSeed(seed: number | string | undefined): number {
  if (typeof seed === 'number') return seed >>> 0;
  const s = String(seed ?? 'star-arena'); let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mulberry32(a: number): () => number { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createCombatant(species: OpenSpiritDef, level: number, side: BattleSide): Combatant {
  const stats = statsAtLevel(species, Math.max(1, Math.min(20, Math.round(level))));
  return {
    side, speciesId: species.id, name: species.name, level: Math.max(1, Math.min(20, Math.round(level))), element: species.element, rarity: species.rarity,
    maxHp: stats.hp, hp: stats.hp, atk: stats.atk, def: stats.def, spd: stats.spd,
    skills: species.skills.map(s => ({ ...s, cooldownRemaining: 0 })),
    mods: { atk: { stages: 0, turns: 0 }, def: { stages: 0, turns: 0 }, spd: { stages: 0, turns: 0 } }, species,
  };
}
export function effectiveStat(c: Combatant, stat: 'atk' | 'def' | 'spd'): number { return Math.max(1, Math.round(c[stat] * stageMultiplier(c.mods[stat].stages))); }

/** Deterministic-ish damage formula with STAB (same element ×1.15), type triangle (×1.5 / ×2/3), and a small ×0.92–1.08 roll. */
export function calculateDamage(attacker: Combatant, defender: Combatant, move: SkillDef, rng: () => number): { amount: number; multiplier: number; effectiveness: 'strong' | 'normal' | 'weak'; effectivenessLabel: string; isStab: boolean } {
  if (move.category !== 'attack') return { amount: 0, multiplier: 1, effectiveness: 'normal', effectivenessLabel: '', isStab: false };
  const atk = effectiveStat(attacker, 'atk'), def = effectiveStat(defender, 'def');
  const mult = typeMultiplier(move.element, defender.element); const isStab = move.element === attacker.element; const stab = isStab ? 1.15 : 1;
  const variance = 0.92 + rng() * 0.16;
  const raw = move.power * (atk / def) * 0.62 * mult * stab * variance;
  const amount = Math.max(1, Math.round(raw));
  const effectiveness: 'strong' | 'normal' | 'weak' = mult > 1.05 ? 'strong' : mult < 0.95 ? 'weak' : 'normal';
  return { amount, multiplier: mult, effectiveness, effectivenessLabel: effectivenessLabel(mult), isStab };
}

/**
 * Turn-based, both sides have HP. A round: the player picks a skill, speed decides who acts first, then the opponent AI
 * acts if still able. Damage / heal / buff / debuff / cooldown / status durations are all resolved here, purely; the UI
 * merely plays the returned ordered events (single source of truth for the numbers).
 */
export class BattleEngine {
  readonly player: Combatant; readonly enemy: Combatant;
  readonly rng: () => number;
  round = 1; phase: BattlePhase = 'command';
  private readonly eventsLog: BattleEvent[] = [];
  constructor(playerSpecies: OpenSpiritDef, playerLevel: number, enemySpecies: OpenSpiritDef, enemyLevel: number, opts: BattleOptions = {}) {
    this.player = createCombatant(playerSpecies, playerLevel, 'player'); this.enemy = createCombatant(enemySpecies, enemyLevel, 'enemy');
    this.rng = opts.rng ?? mulberry32(hashSeed(opts.seed));
  }
  private get allEvents(): BattleEvent[] { return this.eventsLog; }
  /** All events generated so far (useful for logs/tests). */
  get history(): BattleEvent[] { return [...this.eventsLog]; }
  canUse(side: BattleSide, index: number): boolean { const c = side === 'player' ? this.player : this.enemy; const s = c.skills[index]; return !!s && s.cooldownRemaining <= 0 && this.phase === 'command'; }
  get playerUsableSkills(): { skill: CombatSkill; index: number; ready: boolean }[] { return this.player.skills.map((skill, index) => ({ skill, index, ready: skill.cooldownRemaining <= 0 })); }

  private applyEffect(actor: Combatant, opponent: Combatant, effect: NonNullable<SkillDef['effect']>, events: BattleEvent[]): void {
    const target = effect.target === 'self' ? actor : opponent;
    if (effect.kind === 'heal') {
      const before = target.hp; const amount = Math.min(target.maxHp - before, Math.max(0, Math.round(target.maxHp * (effect.healRatio ?? 0.2))));
      target.hp = before + amount; events.push({ type: 'heal', source: actor.side, target: target.side, amount, hpBefore: before, hpAfter: target.hp, maxHp: target.maxHp }); return;
    }
    const stat = effect.stat ?? 'atk'; const mod = target.mods[stat]; const wanted = effect.stages ?? 1;
    const rawDelta = effect.kind === 'debuff' ? -Math.abs(wanted) : Math.abs(wanted);
    const beforeStages = mod.stages; mod.stages = Math.max(-2, Math.min(2, mod.stages + rawDelta)); const delta = mod.stages - beforeStages;
    mod.turns = Math.max(mod.turns, effect.turns ?? 3);
    events.push({ type: 'stat', source: actor.side, target: target.side, stat, delta, stages: mod.stages, turns: mod.turns });
  }

  private useSkill(actor: Combatant, target: Combatant, skill: CombatSkill, events: BattleEvent[]): void {
    skill.cooldownRemaining = skill.cooldown + 1;
    events.push({ type: 'use-skill', side: actor.side, skillId: skill.id, skillName: skill.name, element: skill.element, category: skill.category, effectKind: skill.effect?.kind });
    if (skill.category === 'attack') {
      const result = calculateDamage(actor, target, skill, this.rng); const before = target.hp; target.hp = Math.max(0, before - result.amount);
      events.push({ type: 'damage', source: actor.side, target: target.side, element: skill.element, amount: result.amount, hpBefore: before, hpAfter: target.hp, maxHp: target.maxHp, effectiveness: result.effectiveness, effectivenessLabel: result.effectivenessLabel, multiplier: result.multiplier, isStab: result.isStab });
      if (skill.effect && target.hp > 0) { if (!(skill.effect.target === 'foe' && target.hp <= 0)) this.applyEffect(actor, target, skill.effect, events); }
      if (target.hp <= 0) { events.push({ type: 'faint', side: target.side }); return; }
    } else if (skill.effect) {
      this.applyEffect(actor, target, skill.effect, events);
    }
  }

  /** Heuristic opponent AI: heal when low, sometimes use a utility skill, otherwise pick the highest expected damage attack. */
  private enemyChooseSkill(): CombatSkill {
    const usable = this.enemy.skills.filter(s => s.cooldownRemaining <= 0);
    if (!usable.length) return this.enemy.skills[0];
    const heal = usable.find(s => s.effect?.kind === 'heal'); if (heal && this.enemy.hp <= this.enemy.maxHp * 0.42) return heal;
    const utility = usable.filter(s => s.category === 'status' && s.effect?.kind !== 'heal');
    if (utility.length && this.rng() < 0.28) {
      // don't waste a buff already at max stage
      const useful = utility.filter(s => { const e = s.effect!; const st = e.stat ?? 'atk'; const mod = (e.target === 'self' ? this.enemy : this.player).mods[st]; return e.kind === 'debuff' ? mod.stages > -2 : mod.stages < 2; });
      if (useful.length) return useful[Math.floor(this.rng() * useful.length)];
    }
    const attacks = usable.filter(s => s.category === 'attack');
    let best: CombatSkill | null = null; let bestScore = -1;
    for (const a of attacks) { const score = a.power * typeMultiplier(a.element, this.player.element) * (a.element === this.enemy.element ? 1.15 : 1); if (score > bestScore) { best = a; bestScore = score; } }
    return best ?? usable[0];
  }

  /** Execute one full round with the player's chosen skill. Returns the ordered visual/log events. */
  playerUseSkill(index: number): BattleEvent[] {
    if (this.phase !== 'command') throw new Error('战斗已经结束');
    const chosen = this.player.skills[index]; if (!chosen) throw new Error('没有这个星灵技能');
    if (chosen.cooldownRemaining > 0) throw new Error(`技能 ${chosen.name} 还在冷却（还需 ${chosen.cooldownRemaining} 回合）`);
    const events: BattleEvent[] = [];
    const playerFirst = effectiveStat(this.player, 'spd') >= effectiveStat(this.enemy, 'spd');
    const order: BattleSide[] = playerFirst ? ['player', 'enemy'] : ['enemy', 'player'];
    for (const side of order) {
      if (this.phase !== 'command') break;
      if (side === 'player') { if (this.player.hp > 0) this.useSkill(this.player, this.enemy, chosen, events); }
      else if (this.enemy.hp > 0) { const es = this.enemyChooseSkill(); this.useSkill(this.enemy, this.player, es, events); }
      if (this.enemy.hp <= 0) { this.phase = 'won'; break; }
      if (this.player.hp <= 0) { this.phase = 'lost'; break; }
    }
    if (this.phase === 'command') {
      // cooldowns tick down and temporary stat changes expire at round end
      for (const c of [this.player, this.enemy]) {
        for (const s of c.skills) if (s.cooldownRemaining > 0) s.cooldownRemaining--;
        for (const stat of ['atk', 'def', 'spd'] as const) { const m = c.mods[stat]; if (m.turns > 0) { m.turns--; if (m.turns === 0) m.stages = 0; } }
      }
      this.round++; events.push({ type: 'round-end', round: this.round });
    }
    this.eventsLog.push(...events); return events;
  }

  /** Battle rewards (XP / levels) are computed for the UI/controller from the real species + result. */
  rewardXp(): number { return this.phase === 'won' ? xpReward(this.enemy.species, this.enemy.level) : 0; }
}

/** Convenience for UI: apply battle XP + level-ups to a roster entry in place. */
export function grantVictoryXp(entry: { level: number; xp: number }, enemySpecies: OpenSpiritDef, enemyLevel: number): { gained: number; levelsGained: number; nextXp: number } {
  const gained = xpReward(enemySpecies, enemyLevel); const levelsGained = addBattleXp(entry, gained); return { gained, levelsGained, nextXp: xpToNext(entry.level) };
}
export { ELEMENTS, RARITIES, xpToNext };
export type { StatKey };
