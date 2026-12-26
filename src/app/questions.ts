import type { Operator, ParentQuestionState, QuestionPackFile, QuestionRecord, Settings } from '../content/types';
import { BUILTIN_QUESTIONS } from '../content/registry';
import { validateQuestionRecord, validatePackFile, type ValidationIssue } from '../content/validation';

// ---------- deterministic random helpers ----------
export function hashSeed(input: string | number): number {
  const s = String(input); let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(arr: T[], rng: () => number): T[] { const out = [...arr]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
const pick = <T>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number, rng: () => number): number => min + Math.floor(rng() * (max - min + 1));

// ---------- Chinese reading for read-aloud fields (numbers 1-100) ----------
const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function toChineseNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0) return String(n);
  if (n < 10) return DIGITS[n];
  if (n === 10) return '十';
  if (n < 20) return '十' + DIGITS[n - 10];
  if (n < 100) { const t = Math.floor(n / 10), u = n % 10; return DIGITS[t] + '十' + (u ? DIGITS[u] : ''); }
  if (n === 100) return '一百';
  return String(n);
}
const OP_SIGN: Record<Operator, string> = { add: '+', sub: '−', mul: '×', div: '÷' };
const OP_WORD: Record<Operator, string> = { add: '加', sub: '减', mul: '乘', div: '除以' };

function operatorPool(settings: Settings, override?: Operator[]): Operator[] {
  const on: Operator[] = (['add', 'sub', 'mul', 'div'] as Operator[]).filter(k => settings.ops[k]);
  const pool = override?.length ? override.filter(k => settings.ops[k]) : on;
  return pool.length ? pool : (on.length ? on : ['add']);
}
function randomOperator(pool: Operator[], rng: () => number): Operator { return pick(pool, rng); }

/** Generate one arithmetic question that strictly obeys the bounds & operator settings. */
export interface GenerateOptions {
  seed?: string | number;
  difficulty?: 1 | 2 | 3;
  operator?: Operator;
  /** cap for simplified/gentle variants; never exceeds settings.mathMax */
  capOverride?: number;
  idPrefix?: string;
  tags?: string[];
}
export interface GeneratedQuestion extends QuestionRecord { meta?: { operator: Operator; a: number; b: number } }

export function generateArithmeticQuestion(settings: Settings, opts: GenerateOptions = {}): GeneratedQuestion {
  const globalMax = Math.max(5, Math.min(100, settings.mathMax || 10));
  const rng = mulberry32(hashSeed(opts.seed ?? (Date.now() + Math.random())));
  const pool = operatorPool(settings, opts.operator ? [opts.operator] : undefined);
  let op: Operator = opts.operator && pool.includes(opts.operator) ? opts.operator : randomOperator(pool, rng);
  let difficulty: 1 | 2 | 3 = opts.difficulty ?? 1;
  let cap = Math.min(globalMax, opts.capOverride ?? (difficulty === 1 ? Math.min(globalMax, 5) : difficulty === 2 ? Math.min(globalMax, 10) : globalMax));
  if (cap < 2) cap = Math.min(globalMax, 2);

  // Try chosen operator; fall back to add if it has no valid instance inside the cap.
  const make = (which: Operator): { a: number; b: number; ans: number } | null => {
    if (which === 'add') {
      for (let tries = 0; tries < 40; tries++) { const a = randInt(1, cap - 1, rng); const b = randInt(1, cap - a, rng); if (a + b <= cap && a >= 1 && b >= 1) return { a, b, ans: a + b }; }
    } else if (which === 'sub') {
      for (let tries = 0; tries < 40; tries++) { const a = randInt(2, cap, rng); const b = randInt(1, a - 1, rng); if (a - b >= 1) return { a, b, ans: a - b }; }
    } else if (which === 'mul') {
      const lim = Math.min(cap, difficulty === 1 ? Math.max(5, Math.min(cap, 10)) : cap);
      const pairs: [number, number][] = [];
      for (let a = 2; a <= lim; a++) for (let b = 2; b <= lim; b++) if (a * b <= cap) pairs.push([a, b]);
      if (pairs.length) { const [a, b] = pick(pairs, rng); return { a, b, ans: a * b }; }
    } else if (which === 'div') {
      const pairs: [number, number][] = [];
      for (let b = 2; b <= cap; b++) for (let q = 1; q <= cap; q++) { const a = b * q; if (a <= cap && q >= 1) pairs.push([a, b]); }
      if (pairs.length) { const [a, b] = pick(pairs, rng); return { a, b, ans: a / b }; }
    }
    return null;
  };
  let made = make(op);
  let fallbackUsed = false;
  if (!made) { op = 'add'; made = make(op)!; fallbackUsed = true; }
  const { a, b, ans } = made;

  // distractors near the answer, unique, sorted ascending
  const candidates = shuffle([ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, ans + 4, 0], rng).filter(n => n >= 0 && n !== ans && Number.isInteger(n));
  const values = Array.from(new Set([ans, ...candidates])).slice(0, 4).sort((x, y) => x - y);
  while (values.length < 4) values.push(Math.max(...values) + 1);
  const options = values.map(String); const answer = options.indexOf(String(ans));
  const sign = OP_SIGN[op];
  const readAloud = `${toChineseNumber(a)}${OP_WORD[op]}${toChineseNumber(b)}等于几？`;
  let hint = '';
  if (op === 'add') hint = `从 ${a} 开始，接着往后数 ${b} 个：${Array.from({ length: b }, (_, i) => a + i + 1).join('、')}。`;
  else if (op === 'sub') hint = `从 ${a} 开始，往回数 ${b} 格：${Array.from({ length: b }, (_, i) => a - i - 1).join('、')}。`;
  else if (op === 'mul') hint = `${b} 个 ${a} 合起来，或者把 ${a} 连加 ${b} 次。`;
  else hint = `想一想：${toChineseNumber(b)} 乘几，等于 ${a} 呢？`;
  const explain = op === 'add' ? `${a} 和 ${b} 合起来是 ${ans}。` : op === 'sub' ? `${a} 去掉 ${b}，还剩 ${ans}。` : op === 'mul' ? `${a} 个 ${b} 合起来是 ${ans}。` : `${a} 平均分成 ${b} 份，每份是 ${ans}。`;
  const id = `${opts.idPrefix ?? 'generated.math'}.${op}.${a}.${b}.${hashSeed(`${opts.seed ?? ''}|${a}|${b}|${Date.now()}`).toString(36).slice(0, 6)}`;
  const visual = difficulty === 1 && (op === 'add' || op === 'sub') ? { kind: 'dots' as const, a, b, op: sign as '+' | '−' } : undefined;
  const rec: GeneratedQuestion = {
    id: `generated.${hashSeed(opts.seed ?? id).toString(36)}.${rng().toString(36).slice(2, 7)}`,
    type: 'choice', category: 'math', skill: `${cap}以内${op === 'add' ? '加法' : op === 'sub' ? '减法' : op === 'mul' ? '乘法' : '除法'}`,
    difficulty: fallbackUsed ? 1 : difficulty, prompt: `${a} ${sign} ${b} = ?`, readAloud, options, answer, hint, explain,
    ...(visual ? { media: { visual } } : {}),
    constraints: { maxNumber: cap, operators: [sign], operation: op, operands: [a, b], result: ans, generated: true, ...(opts.capOverride ? { simplified: true } : {}) },
    tags: ['口算生成', `${cap}以内`, ...(difficulty === 1 ? ['图画题'] : []), ...(opts.tags ?? [])], enabled: true, source: 'generated',
    meta: { operator: op, a, b },
  };
  return rec;
}

export function simplifyGeneratedQuestion(q: QuestionRecord, settings: Settings, seed: string | number): GeneratedQuestion {
  const c = q.constraints as Record<string, unknown> | undefined;
  const op = (c?.operation as Operator | undefined) ?? undefined;
  const simplerCap = Math.min(settings.mathMax, 3);
  return generateArithmeticQuestion(settings, { seed, difficulty: 1, operator: op, capOverride: simplerCap, idPrefix: 'generated.simple', tags: ['简单变式'] });
}

export function generateInviteQuestion(settings: Settings, seed: string | number): GeneratedQuestion {
  // Invite questions stay gentle: add/subtract within 5 whenever the parent's operator settings allow it.
  const useAdd = settings.ops.add !== false; const useSub = settings.ops.sub !== false;
  const operator: Operator | undefined = useAdd || useSub ? (hashSeed(seed) & 1 ? 'add' : 'sub') : undefined;
  if (operator && settings.ops[operator] === false) {
    const other: Operator | undefined = operator === 'add' && useSub ? 'sub' : operator === 'sub' && useAdd ? 'add' : undefined;
    return generateArithmeticQuestion(settings, { seed, difficulty: 1, operator: other, capOverride: Math.min(settings.mathMax, 5), idPrefix: 'generated.invite', tags: ['默契问答', '邀请'] });
  }
  return generateArithmeticQuestion(settings, { seed, difficulty: 1, operator, capOverride: Math.min(settings.mathMax, 5), idPrefix: 'generated.invite', tags: ['默契问答', '邀请'] });
}

// ---------- repository: builtin baseline + local override layer + custom / imported questions ----------
export type QuestionDraft = Omit<QuestionRecord, 'id' | 'type' | 'source' | 'enabled'> & { id?: string; enabled?: boolean; type?: 'choice'; source?: QuestionRecord['source'] };

export interface MergeOptions { includeDisabled?: boolean; }

export class QuestionRepository {
  constructor(private builtin: QuestionRecord[] = BUILTIN_QUESTIONS) {}

  /** Merge builtin → local overrides (minus deleted tombstones) → custom/imported records. */
  list(parent: ParentQuestionState, opts: MergeOptions = {}): QuestionRecord[] {
    const deleted = new Set(parent.deletedBuiltinIds);
    const out: QuestionRecord[] = [];
    for (const b of this.builtin) {
      if (deleted.has(b.id)) continue;
      const ov = parent.overrides[b.id];
      const merged: QuestionRecord = { ...b, ...(ov ?? {}), id: b.id, source: 'builtin', enabled: ov?.enabled ?? b.enabled };
      out.push(merged);
    }
    for (const c of parent.customQuestions) out.push({ ...c, options: [...c.options], tags: [...(c.tags ?? [])] });
    return opts.includeDisabled === false ? out.filter(q => q.enabled) : out;
  }

  getById(parent: ParentQuestionState, id: string): QuestionRecord | undefined { return this.list(parent).find(q => q.id === id); }

  enabledForPractice(parent: ParentQuestionState, category?: QuestionRecord['category']): QuestionRecord[] {
    return this.list(parent, { includeDisabled: false }).filter(q => q.category === 'math' && q.source !== 'generated' && (!category || q.category === category));
  }

  addCustom(parent: ParentQuestionState, draft: QuestionDraft): { ok: true; question: QuestionRecord } | { ok: false; issues: ValidationIssue[] } {
    const rec: QuestionRecord = {
      id: draft.id && /^[a-zA-Z0-9._-]{3,80}$/.test(draft.id) && !this.hasId(parent, draft.id) ? draft.id : this.nextCustomId(parent),
      type: 'choice', category: draft.category, skill: draft.skill.trim(), difficulty: draft.difficulty,
      prompt: draft.prompt.trim(), readAloud: draft.readAloud.trim() || draft.prompt.trim(), options: draft.options.map(o => o.trim()), answer: draft.answer,
      hint: draft.hint.trim(), explain: draft.explain.trim(), tags: [...(draft.tags ?? ['家长自定义'])], enabled: draft.enabled !== false, source: 'parent',
      ...(draft.media ? { media: draft.media } : {}), ...(draft.constraints ? { constraints: draft.constraints } : {}),
    };
    const issues = validateQuestionRecord(rec, 'custom');
    if (issues.length) return { ok: false, issues };
    parent.customQuestions.push(rec);
    return { ok: true, question: rec };
  }

  update(parent: ParentQuestionState, id: string, patch: Partial<QuestionDraft>): { ok: true; question: QuestionRecord } | { ok: false; issues: ValidationIssue[] } {
    const current = this.getById(parent, id);
    if (!current) return { ok: false, issues: [{ path: 'id', message: '找不到这道题' }] };
    const next: QuestionRecord = { ...current, ...patch, options: patch.options ? patch.options.map(o => o.trim()) : [...current.options], tags: patch.tags ?? [...current.tags], id, type: 'choice' };
    next.readAloud = (patch.readAloud ?? current.readAloud).trim() || next.prompt.trim();
    const issues = validateQuestionRecord(next, 'update');
    if (issues.length) return { ok: false, issues };
    const parentFields: (keyof QuestionRecord)[] = ['category', 'skill', 'difficulty', 'prompt', 'readAloud', 'options', 'answer', 'hint', 'explain', 'media', 'tags', 'enabled'];
    if (current.source === 'builtin') {
      const ov = parent.overrides[id] ?? {};
      for (const f of parentFields) if (patch[f as keyof QuestionDraft] !== undefined) (ov as any)[f] = (next as any)[f];
      parent.overrides[id] = ov;
    } else {
      const idx = parent.customQuestions.findIndex(q => q.id === id);
      if (idx < 0) return { ok: false, issues: [{ path: 'id', message: '找不到自定义题目' }] };
      parent.customQuestions[idx] = next;
    }
    return { ok: true, question: this.getById(parent, id)! };
  }

  remove(parent: ParentQuestionState, id: string): boolean {
    const q = this.getById(parent, id); if (!q) return false;
    if (q.source === 'builtin') {
      if (!parent.deletedBuiltinIds.includes(id)) parent.deletedBuiltinIds.push(id);
      delete parent.overrides[id];
    } else {
      parent.customQuestions = parent.customQuestions.filter(x => x.id !== id);
    }
    return true;
  }

  restoreBuiltin(parent: ParentQuestionState, id: string): boolean {
    if (!this.builtin.some(b => b.id === id)) return false;
    parent.deletedBuiltinIds = parent.deletedBuiltinIds.filter(x => x !== id);
    delete parent.overrides[id];
    return true;
  }

  exportPack(parent: ParentQuestionState, meta: { id?: string; name?: string; version?: string } = {}): QuestionPackFile {
    const questions = this.list(parent).map(q => ({ ...q, options: [...q.options], tags: [...q.tags] }));
    return { schemaVersion: 1, id: meta.id ?? 'parent-export', name: meta.name ?? '萱萱的星灵世界 · 题库备份', version: meta.version ?? '1.0.0', exportedAt: new Date().toISOString(), questions };
  }

  importPack(parent: ParentQuestionState, raw: unknown): { ok: boolean; imported: number; issues: ValidationIssue[] } {
    let pack: unknown = raw;
    if (Array.isArray(raw)) pack = { schemaVersion: 1, id: 'imported', name: '导入题库', version: '1.0.0', questions: raw };
    const issues = validatePackFile(pack); if (issues.length) return { ok: false, imported: 0, issues };
    const p = pack as QuestionPackFile;
    let imported = 0;
    for (const q of p.questions) {
      const copy: QuestionRecord = { ...q, id: this.hasId(parent, q.id) ? `${q.id}.imp${Date.now().toString(36).slice(-4)}${imported}` : q.id, source: q.source === 'generated' ? 'generated' : 'imported', tags: [...(q.tags ?? []), `导入:${p.id}@${p.version}`], options: [...q.options], enabled: q.enabled !== false };
      parent.customQuestions.push(copy); imported++;
    }
    return { ok: true, imported, issues: [] };
  }

  private hasId(parent: ParentQuestionState, id: string): boolean { return !!this.getById(parent, id) || parent.customQuestions.some(q => q.id === id); }
  private nextCustomId(parent: ParentQuestionState): string { let n = parent.customQuestions.length + 1; const ids = new Set(this.list(parent).map(q => q.id)); while (ids.has(`parent.custom.${String(n).padStart(3, '0')}`)) n++; return `parent.custom.${String(n).padStart(3, '0')}`; }
}

export function questionCategories(parent: ParentQuestionState, repo = new QuestionRepository()): { category: QuestionRecord['category']; skill: string; count: number }[] {
  const map = new Map<string, { category: QuestionRecord['category']; skill: string; count: number }>();
  for (const q of repo.list(parent)) { const k = `${q.category}::${q.skill}`; const cur = map.get(k); if (cur) cur.count++; else map.set(k, { category: q.category, skill: q.skill, count: 1 }); }
  return [...map.values()];
}
