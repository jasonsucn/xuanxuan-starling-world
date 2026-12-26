import { describe, expect, it } from 'vitest';
import { BUILTIN_QUESTIONS, PACK, SPIRITS, WORLD_MAP, pathY, regionAt, skillNeedsQuiz } from '../src/content/registry';
import { validateContentPack, validateQuestionRecord } from '../src/content/validation';
import { GAME_NAME } from '../src/content/defaults';

describe('content pack', () => {
  it('uses the approved game name', () => { expect(GAME_NAME).toBe('萱萱的星灵世界'); expect(PACK.name).toBe('绒绒草原'); });
  it('has no validation issues', () => { expect(validateContentPack()).toEqual([]); });
  it('has 24 reviewed builtin questions with valid answer indices', () => {
    expect(BUILTIN_QUESTIONS.length).toBe(24);
    const ids = BUILTIN_QUESTIONS.map(q => q.id); expect(new Set(ids).size).toBe(ids.length);
    for (const q of BUILTIN_QUESTIONS) { const issues = validateQuestionRecord(q); expect(issues, q.id).toEqual([]); expect(q.answer >= 0 && q.answer < q.options.length).toBe(true); }
  });
  it('covers math, language and life, with at least 20 arithmetic questions', () => {
    expect(BUILTIN_QUESTIONS.filter(q => q.category === 'math').length).toBe(20);
    expect(BUILTIN_QUESTIONS.filter(q => q.category === 'language').length).toBe(2);
    expect(BUILTIN_QUESTIONS.filter(q => q.category === 'life').length).toBe(2);
  });
  it('contains the signature 8 − 3 question and correct answer 5', () => {
    const q = BUILTIN_QUESTIONS.find(x => x.prompt === '8 − 3 = ?');
    expect(q).toBeTruthy(); expect(q!.options[q!.answer]).toBe('5');
  });
  it('all math fixed answers are arithmetically correct', () => {
    for (const q of BUILTIN_QUESTIONS.filter(x => x.category === 'math')) {
      const m = q.prompt.match(/^(\d+) ([+−]) (\d+) = \?$/); expect(m, q.prompt).toBeTruthy();
      const a = Number(m![1]), b = Number(m![3]); const val = m![2] === '+' ? a + b : a - b;
      expect(q.options[q.answer]).toBe(String(val)); expect(val).toBeLessThanOrEqual(10); expect(val).toBeGreaterThanOrEqual(1);
    }
  });
  it('world is a continuous 1440×270 3-screen region with valid path', () => {
    expect(WORLD_MAP.size).toEqual([1440, 270]); expect(WORLD_MAP.regions.map(r => r.name)).toEqual(['晨露花径', '风车镇入口', '星塔远眺']);
    for (let x = 0; x <= 1440; x += 8) { const y = pathY(x); expect(y).toBeGreaterThan(190); expect(y).toBeLessThan(250); }
    expect(regionAt(138).name).toBe('晨露花径'); expect(regionAt(650).name).toBe('风车镇入口'); expect(regionAt(1200).name).toBe('星塔远眺');
  });
  it('mode rules: energy / strict / relaxed', () => {
    expect(skillNeedsQuiz('energy', 'basic')).toBe(false); expect(skillNeedsQuiz('energy', 'enhanced')).toBe(true); expect(skillNeedsQuiz('energy', 'invite')).toBe(true);
    expect(skillNeedsQuiz('strict', 'basic')).toBe(true); expect(skillNeedsQuiz('strict', 'enhanced')).toBe(true); expect(skillNeedsQuiz('strict', 'invite')).toBe(true);
    expect(skillNeedsQuiz('relaxed', 'basic')).toBe(false); expect(skillNeedsQuiz('relaxed', 'enhanced')).toBe(false); expect(skillNeedsQuiz('relaxed', 'invite')).toBe(true);
  });
  it('all five defined spirits have required fields; M1 adds the rabbit and owl wild friends', () => {
    expect(SPIRITS.map(s => s.id).sort()).toEqual(['lingling-rabbit', 'lulu', 'starlamp-owl', 'windbell-sparrow', 'yaya']);
    expect(SPIRITS.find(s => s.id === 'lulu')!.vitality).toBe(4);
    expect(SPIRITS.find(s => s.id === 'windbell-sparrow')!.description).toContain('鸟');
    const rabbit = SPIRITS.find(s => s.id === 'lingling-rabbit')!; expect(rabbit.vitality).toBe(3); expect(rabbit.title).toBe('铃花星灵'); expect(rabbit.model).toBe('lingling-rabbit');
    const owl = SPIRITS.find(s => s.id === 'starlamp-owl')!; expect(owl.vitality).toBe(4); expect(owl.title).toBe('星灯星灵'); expect(owl.model).toBe('starlamp-owl');
    // three wild friends light the three star-wish slots in first-chapter order
    expect(WORLD_MAP.interactables.filter(i => i.kind === 'wild').map(i => i.spiritId)).toEqual(['lulu', 'lingling-rabbit', 'starlamp-owl']);
    expect(WORLD_MAP.wildSpiritSpawns.map(s => s.spiritId)).toEqual(['lulu', 'lingling-rabbit', 'starlamp-owl']);
    for (const s of SPIRITS.filter(s => s.category === 'wild')) { expect(s.invite?.reward, s.id).toBe('friend.' + s.id); expect(s.voiceIntro).toContain(s.name); }
  });
});
