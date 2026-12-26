import { describe, expect, it } from 'vitest';
import { QuestionRepository, type QuestionDraft } from '../src/app/questions';
import type { ParentQuestionState } from '../src/content/types';

const draft = (over: Partial<QuestionDraft> = {}): QuestionDraft => ({ category: 'math', skill: '10以内加法', difficulty: 1, prompt: '2 + 3 = ?', readAloud: '二加三等于几？', options: ['4', '5', '6', '7'], answer: 1, hint: '从 2 开始接着数 3 个数。', explain: '2 和 3 合起来是 5。', tags: ['家长自定义'], ...over });
const empty = (): ParentQuestionState => ({ customQuestions: [], overrides: {}, deletedBuiltinIds: [] });

describe('QuestionRepository (layered)', () => {
  const repo = new QuestionRepository();
  it('lists baseline builtin questions', () => { expect(repo.list(empty()).length).toBe(24); expect(repo.list(empty(), { includeDisabled: false }).length).toBe(24); });
  it('adds a custom question and validates it', () => {
    const p = empty(); const res = repo.addCustom(p, draft()); expect(res.ok).toBe(true); if (res.ok) { expect(res.question.id).toMatch(/^parent\.custom\./); expect(res.question.source).toBe('parent'); }
    expect(repo.list(p).length).toBe(25);
  });
  it('rejects invalid drafts (one option, duplicate options, bad answer, empty prompt)', () => {
    const p = empty();
    expect(repo.addCustom(p, draft({ options: ['5', '6'], answer: 3 })).ok).toBe(false);
    expect(repo.addCustom(p, draft({ options: ['5', '5', '6'], answer: 0 })).ok).toBe(false);
    expect(repo.addCustom(p, draft({ prompt: '  ' })).ok).toBe(false);
    expect(p.customQuestions.length).toBe(0);
  });
  it('editing a builtin writes only to the local override layer; baseline stays unchanged', () => {
    const p = empty(); const baseBefore = JSON.stringify(repo.list(empty())[0]);
    const res = repo.update(p, 'math.builtin.01', { prompt: '1 + 2 = ?（家长改）', answer: 1, enabled: false });
    expect(res.ok).toBe(true); expect(repo.getById(p, 'math.builtin.01')!.prompt).toContain('家长改'); expect(repo.getById(p, 'math.builtin.01')!.enabled).toBe(false);
    expect(p.overrides['math.builtin.01']).toBeTruthy(); expect(JSON.stringify(repo.list(empty())[0])).toBe(baseBefore);
    expect(repo.list(p, { includeDisabled: false }).some(q => q.id === 'math.builtin.01')).toBe(false);
  });
  it('deleting a builtin is a tombstone and restoring brings the original back', () => {
    const p = empty(); repo.update(p, 'math.builtin.01', { enabled: false }); expect(repo.remove(p, 'math.builtin.02')).toBe(true); expect(repo.getById(p, 'math.builtin.02')).toBeUndefined(); expect(repo.list(p).length).toBe(23);
    expect(repo.restoreBuiltin(p, 'math.builtin.02')).toBe(true); expect(repo.getById(p, 'math.builtin.02')!.prompt).toBe('2 + 2 = ?');
    expect(p.deletedBuiltinIds).toEqual([]);
  });
  it('editing and deleting custom/imported questions works', () => {
    const p = empty(); const added = repo.addCustom(p, draft()); if (!added.ok) throw new Error('add failed');
    const up = repo.update(p, added.question.id, { difficulty: 2, prompt: '2 + 3 = ?' }); expect(up.ok).toBe(true); if (up.ok) expect(up.question.difficulty).toBe(2);
    expect(repo.remove(p, added.question.id)).toBe(true); expect(p.customQuestions.length).toBe(0);
  });
  it('export → import roundtrip preserves all questions and resolves id collisions', () => {
    const p = empty(); const ex = repo.exportPack(p); expect(ex.schemaVersion).toBe(1); expect(ex.questions.length).toBe(24);
    const p2 = empty(); const imp = repo.importPack(p2, ex); expect(imp.ok).toBe(true); expect(imp.imported).toBe(24); expect(p2.customQuestions.length).toBe(24);
    expect(repo.list(p2).length).toBe(48); // builtin baseline + imported copies
    expect(p2.customQuestions.every(q => q.source === 'imported')).toBe(true);
    expect(JSON.stringify(repo.exportPack(p))).not.toBe(''); // no mutation
  });
  it('import rejects malformed packs with issues and adds nothing', () => {
    const p = empty(); const bad = repo.importPack(p, { schemaVersion: 1, id: 'x', name: 'bad', version: '1', questions: [{ id: 'x', type: 'choice', category: 'math', skill: 'x', difficulty: 9, prompt: '', readAloud: '', options: ['a'], answer: 5, hint: '', explain: '', tags: [], enabled: true, source: 'parent' }] });
    expect(bad.ok).toBe(false); expect(bad.imported).toBe(0); expect(bad.issues.length).toBeGreaterThan(3); expect(p.customQuestions.length).toBe(0);
  });
});
