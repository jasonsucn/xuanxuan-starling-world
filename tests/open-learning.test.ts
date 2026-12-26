import { describe, expect, it } from 'vitest';
import { BattleQuizGate, bankMathAllowed, isBasicSkill, makeParentGateQuestion, needsLearningQuiz, pickBattleQuestion } from '../src/open/learning';
import { EMPTY_PARENT_STATE, normalizeSettings } from '../src/content/defaults';
import { QuestionRepository } from '../src/app/questions';
import { BUILTIN_QUESTIONS } from '../src/content/registry';
import { getSpecies, SPECIES } from '../src/open/registry';
import { skillType, SKILL_TYPES } from '../src/open/rules';
import { BattleEngine } from '../src/open/battleEngine';
import { seededRng } from './open-fixtures';

describe('random small multiplication parent gate', () => {
  it('1000 draws stay in 2..9 and are genuinely varied, never a fixed answer', () => { const rng = seededRng(7), answers = new Set<number>(), prompts = new Set<string>(); for (let i = 0; i < 1000; i++) { const q = makeParentGateQuestion(rng); expect(q.a).toBeGreaterThanOrEqual(2); expect(q.b).toBeGreaterThanOrEqual(2); expect(q.a).toBeLessThanOrEqual(9); expect(q.b).toBeLessThanOrEqual(9); expect(q.answer).toBe(q.a * q.b); answers.add(q.answer); prompts.add(q.prompt); } expect(answers.size).toBeGreaterThan(20); expect(prompts.size).toBe(64); });
  it('avoids repeating the immediately previous exact pair, even on a constant rng', () => { const a = makeParentGateQuestion(() => 0.5); const b = makeParentGateQuestion(() => 0.5, a); expect(a.prompt).not.toBe(b.prompt); expect(b.answer).toBe(b.a * b.b); });
});
describe('learning modes preserve original meanings', () => {
  const skills = getSpecies('yaya').skills;
  it('only cooldown-free attacks are basic, never a zero-cooldown status', () => { expect(isBasicSkill(skills[0])).toBe(true); expect(isBasicSkill(skills[1])).toBe(false); expect(isBasicSkill({ ...skills[3], cooldown: 0 })).toBe(false); });
  it.each(['energy', 'strict', 'relaxed'] as const)('%s always asks an invite question', mode => expect(needsLearningQuiz(mode, 'invite')).toBe(true));
  it('energy makes basic free, all enhanced/utility/heal skills quiz-gated', () => { expect(needsLearningQuiz('energy', skills[0])).toBe(false); for (const s of skills.slice(1)) expect(needsLearningQuiz('energy', s)).toBe(true); });
  it('strict gates every skill while relaxed never gates a skill', () => { for (const s of SPECIES.flatMap(s => s.skills)) { expect(needsLearningQuiz('strict', s)).toBe(true); expect(needsLearningQuiz('relaxed', s)).toBe(false); } });
  it.each(['energy', 'strict', 'relaxed'] as const)('legacy settings retain %s mode, operators and max', mode => { const s = normalizeSettings({ mode, mathMax: 50, ops: { add: false, sub: false, mul: true, div: true } }); expect(s.mode).toBe(mode); expect(s.mathMax).toBe(50); expect(s.ops).toEqual({ add: false, sub: false, mul: true, div: true }); });
  it('invalid settings recover default math rules and mode', () => { const s = normalizeSettings({ mode: 'unknown', mathMax: 9, ops: { add: false, sub: false, mul: false, div: false } } as any); expect(s.mode).toBe('energy'); expect(s.mathMax).toBe(10); expect(s.ops.add && s.ops.sub).toBe(true); });
});
describe('pure battle quiz gate has no combat/reward side effects', () => {
  it('wrong answer and question opening never mutate HP, round or cooldowns; correct executes once only', () => {
    const engine = new BattleEngine(getSpecies('yaya'), 1, getSpecies('lulu'), 1, { seed: 1 }), gate = new BattleQuizGate();
    const before = JSON.stringify({ p: engine.player, e: engine.enemy, round: engine.round });
    expect(gate.requestSkill(engine.player.skills[1], 1, normalizeSettings(), 'test')).toBe(true); const p = gate.pending!;
    expect(p.question.options).toHaveLength(4); expect(gate.answer((p.question.answer + 1) % 4)).toBe('wrong'); expect(gate.pending!.wrong).toBe(1); expect(gate.takeAccepted()).toBeNull();
    expect(JSON.stringify({ p: engine.player, e: engine.enemy, round: engine.round })).toBe(before);
    expect(gate.answer(p.question.answer)).toBe('correct'); expect(gate.answer(p.question.answer)).toBe('ignored'); const action = gate.takeAccepted(); expect(action).toEqual({ kind: 'skill', index: 1 }); expect(gate.takeAccepted()).toBeNull();
    if (action?.kind === 'skill') engine.playerUseSkill(action.index); expect(engine.round).toBe(2); expect(engine.enemy.hp).toBeLessThan(engine.enemy.maxHp); expect(engine.player.skills[1].cooldownRemaining).toBe(1);
  });
  it('free skills do not allocate a question; concurrent question requests are blocked', () => { const g = new BattleQuizGate(), s = normalizeSettings(); expect(g.requestSkill(getSpecies('yaya').skills[0], 0, s, 'free')).toBe(false); expect(g.pending).toBeNull(); g.requestInvite(s, 'invite'); expect(() => g.requestInvite(s, 'again')).toThrow(); expect(() => g.requestSkill(getSpecies('yaya').skills[1], 1, s, 'again')).toThrow(); });
  it.each(['energy', 'strict', 'relaxed'] as const)('%s invite requires a successful answer before its action can be consumed', mode => { const g = new BattleQuizGate(); g.requestInvite(normalizeSettings({ mode }), mode); expect(g.takeAccepted()).toBeNull(); const q = g.pending!.question; expect(g.answer(-1)).toBe('ignored'); expect(g.answer(99)).toBe('ignored'); expect(g.answer((q.answer + 1) % 4)).toBe('wrong'); expect(g.pending!.action.kind).toBe('invite'); expect(g.answer(q.answer)).toBe('correct'); expect(g.takeAccepted()).toEqual({ kind: 'invite' }); });
});
describe('consistent semantic skill colors', () => {
  it('all five visual kinds have distinct colors and child-readable names', () => { expect(new Set(Object.values(SKILL_TYPES).map(t => t.color)).size).toBe(5); expect(Object.values(SKILL_TYPES).map(t => t.label)).toEqual(['攻击', '防御', '增益', '恢复', '减益']); });
  it('attack with buff stays attack; actual utility kinds are classified consistently', () => { const yaya = getSpecies('yaya'); expect(skillType(yaya.skills[2])).toBe('attack'); expect(skillType(yaya.skills[3])).toBe('heal'); expect(skillType(getSpecies('lulu').skills[2])).toBe('defense'); expect(skillType({ ...yaya.skills[3], effect: { kind: 'buff', target: 'self', stat: 'spd' } })).toBe('buff'); expect(skillType({ ...yaya.skills[3], effect: { kind: 'debuff', target: 'foe', stat: 'atk' } })).toBe('debuff'); });
});

describe('battle questions mix enabled question bank and random generated arithmetic', () => {
  const repo = new QuestionRepository();
  const defaultSettings = normalizeSettings();
  const drawMany = (settings = defaultSettings, parent = EMPTY_PARENT_STATE, invite = false, n = 300) => {
    const rng = seededRng(20261226);
    const out = []; const recent: string[] = [];
    for (let i = 0; i < n; i++) {
      const q = pickBattleQuestion(settings, parent, repo, `seed-${i}`, { invite, excludeIds: recent, rng });
      out.push(q); recent.push(q.id); if (recent.length > 8) recent.shift();
    }
    return out;
  };
  it('draws both bank and generated sources, including language and life categories', () => {
    const qs = drawMany();
    const sources = new Set(qs.map(q => q.meta?.quizSource));
    expect(sources.has('bank')).toBe(true); expect(sources.has('generated')).toBe(true);
    expect(qs.some(q => q.category === 'language')).toBe(true);
    expect(qs.some(q => q.category === 'life')).toBe(true);
    expect(qs.some(q => q.category === 'math')).toBe(true);
    for (const q of qs) { expect(q.options.length).toBeGreaterThanOrEqual(2); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(q.options.length); }
  });
  it('respects disabled/deleted bank questions and never repeats the last eight questions', () => {
    const lang = BUILTIN_QUESTIONS.find(q => q.category === 'language')!;
    const parent = { ...EMPTY_PARENT_STATE, overrides: { [lang.id]: { enabled: false } }, deletedBuiltinIds: ['math.builtin.01'] };
    const qs = drawMany(defaultSettings, parent, false, 120);
    expect(qs.some(q => q.id === lang.id)).toBe(false);
    expect(qs.some(q => q.id === 'math.builtin.01')).toBe(false);
    for (let i = 1; i < qs.length; i++) {
      const prev = qs.slice(Math.max(0, i - 8), i).map(q => q.id);
      expect(prev.includes(qs[i].id)).toBe(false);
    }
  });
  it('mul/div switches affect generated arithmetic and filter bank math; mathMax caps all numbers', () => {
    const allOps = normalizeSettings({ mathMax: 20, ops: { add: true, sub: true, mul: true, div: true } });
    const qs = drawMany(allOps);
    expect(qs.some(q => q.meta?.quizSource === 'generated' && (q.meta?.operator === 'mul' || q.meta?.operator === 'div'))).toBe(true);
    expect(qs.some(q => q.meta?.quizSource === 'generated' && /[×÷]/.test(q.prompt))).toBe(true);
    const addSubOnly = normalizeSettings({ mathMax: 10, ops: { add: true, sub: true, mul: false, div: false } });
    for (const q of drawMany(addSubOnly)) {
      expect(q.meta?.operator === 'mul' || q.meta?.operator === 'div').toBe(false);
      expect(/[×÷*\/]/.test(q.prompt)).toBe(false);
      if (q.category === 'math') { const nums = (q.prompt.match(/\d+/g) ?? []).map(Number); expect(Math.max(...nums)).toBeLessThanOrEqual(10); }
    }
    const tiny = normalizeSettings({ mathMax: 5, ops: { add: true, sub: true, mul: false, div: false } });
    for (const q of drawMany(tiny)) {
      if (q.category !== 'math') continue;
      expect(Math.max(...(q.prompt.match(/\d+/g) ?? []).map(Number))).toBeLessThanOrEqual(5);
      if (q.meta?.quizSource === 'bank') expect(bankMathAllowed(q, tiny)).toBe(true);
    }
  });
  it('invite questions stay gentle and can also come from the bank, with history recorded by the gate', () => {
    const qs = drawMany(defaultSettings, EMPTY_PARENT_STATE, true, 160);
    expect(qs.some(q => q.meta?.quizSource === 'bank')).toBe(true);
    for (const q of qs) {
      if (q.category === 'math') expect(q.meta?.operator === 'add' || q.meta?.operator === 'sub').toBe(true);
      if (q.meta?.quizSource === 'generated') expect(Math.max(...(q.prompt.match(/\d+/g) ?? []).map(Number))).toBeLessThanOrEqual(5);
    }
    const gate = new BattleQuizGate(repo, () => EMPTY_PARENT_STATE, seededRng(17));
    gate.requestSkill(getSpecies('yaya').skills[1], 1, defaultSettings, 'skill');
    expect(gate.history).toHaveLength(1); expect(gate.history[0].prompt).toBe(gate.pending!.question.prompt);
    expect(gate.answer(gate.pending!.question.answer)).toBe('correct'); gate.takeAccepted();
    gate.requestInvite(defaultSettings, 'invite'); expect(gate.history).toHaveLength(2);
  });
});
