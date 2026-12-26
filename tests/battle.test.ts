import { describe, expect, it } from 'vitest';
import { BattleSession } from '../src/app/battleSession';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/content/defaults';
import { LULU } from '../src/content/registry';
import type { Settings } from '../src/content/types';

function session(mode: Settings['mode'] = 'energy', over: Partial<Settings> = {}, seed = 'test') { return new BattleSession(LULU, { settings: normalizeSettings({ ...DEFAULT_SETTINGS, mode, ...over }), seed, preferredDifficulty: 1 }); }

describe('BattleSession — star-energy friendly match', () => {
  it('star-energy mode: basic is free (1 vitality), enhanced asks a question first', () => {
    const s = session('energy'); expect(s.vitality).toBe(4); expect(s.phase).toBe('choose');
    const r = s.useSkill('basic'); expect(r.needsQuiz).toBe(false); expect(r.vitality).toBe(3); expect(s.phase).toBe('choose');
    const e = s.useSkill('enhanced'); expect(e.needsQuiz).toBe(true); expect(e.phase).toBe('quiz'); expect(e.question!.category).toBe('math'); expect(e.question!.options.length).toBe(4);
  });
  it('strict mode requires a quiz for the basic skill too', () => { const s = session('strict'); const r = s.useSkill('basic'); expect(r.needsQuiz).toBe(true); expect(r.question).toBeTruthy(); });
  it('relaxed mode lets enhanced Sunbloom fire without a quiz (damage 2), but invite still requires one', () => {
    const s = session('relaxed'); const r = s.useSkill('enhanced'); expect(r.needsQuiz).toBe(false); expect(r.vitality).toBe(2); const r2 = s.useSkill('enhanced'); expect(r2.vitality).toBe(0); expect(s.phase).toBe('invite-intro');
  });
  it('answering an enhanced question correctly removes 2 vitality and shows feedback; continue returns to choose', () => {
    const s = session('energy'); s.useSkill('enhanced'); const q = s.currentQuestion!; const res = s.answer(q.answer); expect(res.correct).toBe(true); expect(res.phase).toBe('feedback'); expect(s.vitality).toBe(2); expect(s.phase).toBe('feedback');
    expect(s.continueAfterFeedback()).toBe('choose'); expect(s.currentQuestion).toBeNull();
  });
  it('wrong answer never changes vitality or ends the round; first miss gives a hint; second miss simplifies the variant', () => {
    const s = session('energy'); s.useSkill('enhanced'); const q = s.currentQuestion!; const wrong = q.options.findIndex((_, i) => i !== q.answer);
    const a = s.answer(wrong); expect(a.correct).toBe(false); expect(a.simplified).toBeFalsy(); expect(a.hint).toBe(q.hint); expect(s.vitality).toBe(4); expect(s.phase).toBe('quiz');
    const q2 = s.currentQuestion!; const wrong2 = q2.options.findIndex((_, i) => i !== q2.answer); const b = s.answer(wrong2); expect(b.correct).toBe(false); expect(b.simplified).toBe(true); expect(b.question).toBeTruthy(); expect(s.wrongTotal).toBe(2); expect(s.simplifiedCount).toBe(1); expect(s.phase).toBe('quiz');
    const q3 = s.currentQuestion!; const c = s.answer(q3.answer); expect(c.correct).toBe(true); expect(s.vitality).toBe(2); expect(s.phase).toBe('feedback');
  });
  it('full energy-mode loop: two correct Sunblooms (4→2→0) → invite intro → invite quiz correct → success', () => {
    const s = session('energy');
    for (let k = 0; k < 2; k++) { const r = s.useSkill('enhanced'); expect(r.needsQuiz).toBe(true); const q = s.currentQuestion!; const a = s.answer(q.answer); expect(a.correct).toBe(true); if (k === 0) { expect(s.vitality).toBe(2); expect(s.continueAfterFeedback()).toBe('choose'); } }
    expect(s.vitality).toBe(0); expect(s.continueAfterFeedback()).toBe('invite-intro');
    const iq = s.startInviteQuiz(); expect(iq.tags).toContain('邀请'); const ans = s.answer(iq.answer); expect(ans.correct).toBe(true); expect(s.phase).toBe('success'); expect(s.vitality).toBe(0);
  });
  it('can finish using only free basic pats and then invite quiz', () => {
    const s = session('energy'); for (let i = 0; i < 4; i++) { const r = s.useSkill('basic'); expect(r.needsQuiz).toBe(false); } expect(s.vitality).toBe(0); expect(s.phase).toBe('invite-intro'); const iq = s.startInviteQuiz(); expect(s.answer(iq.answer).correct).toBe(true); expect(s.phase).toBe('success');
  });
  it('Sunbloom overkill does not reduce vitality below zero', () => { const s = session('energy'); s.useSkill('basic'); s.useSkill('basic'); s.useSkill('basic'); expect(s.vitality).toBe(1); const r = s.useSkill('enhanced'); const q = s.currentQuestion!; const a = s.answer(q.answer); expect(a.correct).toBe(true); expect(a.damage).toBe(1); expect(s.vitality).toBe(0); expect(s.phase).toBe('feedback'); expect(s.continueAfterFeedback()).toBe('invite-intro'); });
  it('a simplified invite question still accepts a correct answer and reaches success', () => {
    const s = session('energy'); for (let i = 0; i < 4; i++) s.useSkill('basic'); const iq = s.startInviteQuiz(); let wrong = iq.options.findIndex((_, i) => i !== iq.answer); s.answer(wrong); const q2 = s.currentQuestion!; wrong = q2.options.findIndex((_, i) => i !== q2.answer); const r = s.answer(wrong); expect(r.simplified).toBe(true); const q3 = s.currentQuestion!; expect(s.answer(q3.answer).correct).toBe(true); expect(s.phase).toBe('success');
  });
  it('rejects operations outside the right phase', () => { const s = session('energy'); expect(() => s.answer(0)).toThrow(); expect(() => s.continueAfterFeedback()).toThrow(); expect(() => s.startInviteQuiz()).toThrow(); s.useSkill('enhanced'); expect(() => s.useSkill('basic')).toThrow(); });
});
