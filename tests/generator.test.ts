import { describe, expect, it } from 'vitest';
import { generateArithmeticQuestion, generateInviteQuestion, hashSeed, mulberry32, simplifyGeneratedQuestion, toChineseNumber } from '../src/app/questions';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/content/defaults';
import type { Settings } from '../src/content/types';

function solve(q: { prompt: string; options: string[]; answer: number }): boolean {
  const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/); if (!m) return false;
  const a = +m[1], b = +m[3]; const v = m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b;
  return q.options[q.answer] === String(v);
}
function make(over: Partial<Settings> = {}): Settings { return normalizeSettings({ ...DEFAULT_SETTINGS, ...over }); }

describe('QuestionGenerator', () => {
  it('deterministic for the same seed', () => {
    const s = make(); const a = generateArithmeticQuestion(s, { seed: 'seed-1' }); const b = generateArithmeticQuestion(s, { seed: 'seed-1' });
    expect(a.prompt).toBe(b.prompt); expect(a.options).toEqual(b.options); expect(a.answer).toBe(b.answer);
  });
  it('default 10 with add/sub only: 1000 generated questions obey constraints, 4 unique options, no zero operands', () => {
    const s = make();
    for (let i = 0; i < 1000; i++) {
      const q = generateArithmeticQuestion(s, { seed: 't' + i, difficulty: (i % 3 + 1) as 1 | 2 | 3 });
      expect(solve(q), q.prompt).toBe(true); expect(q.options.length).toBe(4); expect(new Set(q.options).size).toBe(4);
      const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/)!; const a = +m[1], b = +m[3]; const op = m[2];
      expect(['+', '−']).toContain(op); expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(0); expect(a).toBeLessThanOrEqual(10); expect(b).toBeLessThanOrEqual(10);
      const ans = +(q.options[q.answer]); expect(ans).toBeGreaterThanOrEqual(1); expect(ans).toBeLessThanOrEqual(10);
      if (op === '−') expect(a - b).toBeGreaterThanOrEqual(1);
      expect(q.readAloud.endsWith('等于几？')).toBe(true);
    }
  });
  it('every supported max & operator combination obeys bounds (mul exact, div exact & no zero divisor)', () => {
    for (const max of [5, 10, 20, 50, 100] as const) {
      const s = make({ mathMax: max, ops: { add: true, sub: true, mul: true, div: true } });
      const seen = new Set<string>();
      for (let i = 0; i < 900; i++) {
        const q = generateArithmeticQuestion(s, { seed: `m${max}-${i}`, difficulty: (i % 3 + 1) as 1 | 2 | 3 });
        expect(solve(q), q.prompt).toBe(true); const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/)!; const a = +m[1], b = +m[3], op = m[2], ans = +(q.options[q.answer]);
        seen.add(op); expect(a).toBeLessThanOrEqual(max); expect(b).toBeLessThanOrEqual(max); expect(ans).toBeLessThanOrEqual(max); expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(0);
        if (op === '+') expect(a + b).toBe(ans); if (op === '−') { expect(a - b).toBe(ans); expect(ans).toBeGreaterThanOrEqual(0); }
        if (op === '×') expect(a * b).toBe(ans); if (op === '÷') { expect(b).not.toBe(0); expect(a % b).toBe(0); expect(a / b).toBe(ans); }
      }
      expect(seen.has('+')).toBe(true); expect(seen.has('−')).toBe(true); expect(seen.has('×')).toBe(true); expect(seen.has('÷')).toBe(true);
    }
  });
  it('respects subset of operators (addition only, multiplication only, etc.)', () => {
    for (const ops of [{ add: true, sub: false, mul: false, div: false }, { add: false, sub: false, mul: true, div: false }, { add: false, sub: false, mul: false, div: true }, { add: false, sub: true, mul: false, div: false }]) {
      const s = make({ ops }); const allowed = Object.entries(ops).filter(([, v]) => v).map(([k]) => k === 'add' ? '+' : k === 'sub' ? '−' : k === 'mul' ? '×' : '÷');
      for (let i = 0; i < 40; i++) { const q = generateArithmeticQuestion(s, { seed: 'op' + i }); const m = q.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/); expect(m).toBeTruthy(); expect(allowed).toContain(m![2]); expect(solve(q)).toBe(true); }
    }
  });
  it('invite questions stay within 5 and are gentle', () => {
    const s = make();
    for (let i = 0; i < 100; i++) { const q = generateInviteQuestion(s, 'invite' + i); const m = q.prompt.match(/^(\d+) ([+−]) (\d+) = \?$/)!; expect(m).toBeTruthy(); expect(+m[1]).toBeLessThanOrEqual(5); expect(+m[3]).toBeLessThanOrEqual(5); expect(solve(q)).toBe(true); expect(q.tags).toContain('邀请'); }
  });
  it('simplified variant uses same operator but smaller numbers', () => {
    const s = make(); const q = generateArithmeticQuestion(s, { seed: 'hard', difficulty: 2, operator: 'sub', capOverride: 10 });
    const simple = simplifyGeneratedQuestion(q, s, 'simple-1'); const m = simple.prompt.match(/^(\d+) ([+−×÷]) (\d+) = \?$/)!;
    expect(m[2]).toBe('−'); expect(+m[1]).toBeLessThanOrEqual(3); expect(solve(simple)).toBe(true); expect((simple.constraints as any).simplified).toBe(true);
    expect(simple.difficulty).toBe(1);
  });
  it('Chinese read-aloud numbers', () => { expect(toChineseNumber(0)).toBe('零'); expect(toChineseNumber(5)).toBe('五'); expect(toChineseNumber(10)).toBe('十'); expect(toChineseNumber(11)).toBe('十一'); expect(toChineseNumber(20)).toBe('二十'); expect(toChineseNumber(28)).toBe('二十八'); expect(toChineseNumber(100)).toBe('一百'); });
  it('seeded PRNG is repeatable', () => { const a = mulberry32(hashSeed('x')); const b = mulberry32(hashSeed('x')); expect([a(), a(), a()]).toEqual([b(), b(), b()]); });
});
