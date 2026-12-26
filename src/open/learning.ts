import { EMPTY_PARENT_STATE } from '../content/defaults';
import type { Operator, ParentQuestionState, QuestionRecord, Settings } from '../content/types';
import { QuestionRepository, generateArithmeticQuestion, generateInviteQuestion, hashSeed, mulberry32 } from '../app/questions';
import type { SkillDef } from './types';

export interface ParentGateQuestion { a: number; b: number; prompt: string; answer: number; }
/** Child lock, not authentication: fresh small multiplication on every opening. */
export function makeParentGateQuestion(rng: () => number = Math.random, previous?: ParentGateQuestion): ParentGateQuestion {
  const draw = () => 2 + Math.min(7, Math.max(0, Math.floor(rng() * 8)));
  let a = draw(), b = draw();
  if (previous?.a === a && previous.b === b) b = b === 9 ? 2 : b + 1;
  return { a, b, prompt: `${a} × ${b} = ?`, answer: a * b };
}
export const MODE_LABELS = { energy: '星能模式', strict: '严格模式', relaxed: '轻松模式' } as const;
export function isBasicSkill(skill: SkillDef): boolean { return skill.category === 'attack' && skill.cooldown === 0; }
export function needsLearningQuiz(mode: Settings['mode'], action: SkillDef | 'invite'): boolean {
  if (action === 'invite') return true;
  if (mode === 'relaxed') return false;
  return mode === 'strict' || !isBasicSkill(action);
}

const OP_SIGNS: Record<string, Operator> = { '+': 'add', '−': 'sub', '-': 'sub', '×': 'mul', '*': 'mul', '÷': 'div', '/': 'div' };
const OP_NAMES: Record<string, Operator> = { add: 'add', sub: 'sub', mul: 'mul', div: 'div' };
export interface BattleQuestion extends QuestionRecord { meta?: { quizSource?: 'bank' | 'generated'; category?: string; operator?: Operator; [key: string]: unknown }; }
export interface BattleQuizHistory { id: string; prompt: string; category: string; source: string; quizSource: 'bank' | 'generated'; operator?: Operator; }

function signOperator(s: unknown): Operator | undefined {
  const v = String(s ?? '').trim(); return OP_SIGNS[v] ?? OP_NAMES[v];
}
function questionOperator(q: QuestionRecord): Operator | undefined {
  const c = q.constraints ?? {};
  const fromConstraints = (Array.isArray(c.operators) ? c.operators : [c.operation]).map(signOperator).find(Boolean);
  if (fromConstraints) return fromConstraints;
  const m = String(q.prompt).match(/^\s*\d+\s*([+\-−×*÷/])\s*\d+\s*=\s*\?/);
  return m ? OP_SIGNS[m[1]] : undefined;
}
/** Only bank math questions fully inside parent's operator & number bounds may appear in battle. */
export function bankMathAllowed(q: QuestionRecord, settings: Settings, gentle = false): boolean {
  const c = q.constraints ?? {};
  const op = questionOperator(q);
  if (!op) return false;
  if (!settings.ops[op]) return false;
  if (gentle && (op !== 'add' && op !== 'sub')) return false;
  const m = String(q.prompt).match(/^\s*(\d+)\s*[+\-−×*÷/]\s*(\d+)\s*=\s*\?/);
  const cap = gentle ? Math.min(settings.mathMax, 5) : settings.mathMax;
  const nums: number[] = [];
  if (m) { nums.push(Number(m[1]), Number(m[2])); if (Number.isInteger(q.options[q.answer])) nums.push(Number(q.options[q.answer])); }
  else {
    if (Array.isArray(c.operands)) nums.push(...c.operands.map(Number));
    if (Number.isFinite(Number(c.result))) nums.push(Number(c.result));
    if (nums.length === 0 && Number.isFinite(Number(c.maxNumber))) nums.push(Number(c.maxNumber));
  }
  if (nums.length === 0 || nums.some(n => !Number.isFinite(n) || n < 0 || n > cap)) return false;
  return true;
}
function validQuestion(q: QuestionRecord): boolean {
  return !!q && q.type === 'choice' && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length;
}
const pick = <T>(arr: T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];

/**
 * Battle questions mix two sources so both the parent-edited question bank and the settings-driven
 * random arithmetic generator matter:
 *  - bank: enabled builtin/custom/imported records (math filtered by ops & mathMax; language/life always eligible)
 *  - generated: fresh arithmetic obeying settings.ops / settings.mathMax (invite stays gentle)
 * Roughly 50/50; falls back to the other source when one is empty, and avoids recently used questions.
 */
export function pickBattleQuestion(
  settings: Settings, parent: ParentQuestionState, repo: QuestionRepository, seed: string | number,
  opts: { invite?: boolean; excludeIds?: string[]; rng?: () => number } = {},
): BattleQuestion {
  const rng = opts.rng ?? mulberry32(hashSeed(seed));
  const exclude = new Set(opts.excludeIds ?? []);
  const all = repo.list(parent, { includeDisabled: false });
  const eligible = all.filter(q => q.source !== 'generated' && validQuestion(q) && q.enabled !== false && (q.category !== 'math' || bankMathAllowed(q, settings, !!opts.invite)));
  const fresh = eligible.filter(q => !exclude.has(q.id));
  const bankPool = fresh.length ? fresh : eligible;
  const genSeed = `${seed}:${rng().toString(36)}`;
  const generated: BattleQuestion = opts.invite
    ? generateInviteQuestion(settings, genSeed)
    : generateArithmeticQuestion(settings, { seed: genSeed, difficulty: settings.mathMax <= 10 ? 1 : 3, capOverride: settings.mathMax });
  const useBank = bankPool.length > 0 && rng() < 0.5;
  const base: BattleQuestion = useBank ? { ...pick(bankPool, rng) } : generated;
  const operator = useBank ? questionOperator(base) : (generated.meta?.operator as Operator | undefined);
  return { ...base, meta: { ...(base.meta ?? {}), quizSource: useBank ? 'bank' : 'generated', category: base.category, operator } };
}

export type QuizAction = { kind: 'skill'; index: number } | { kind: 'invite' };
export interface PendingQuiz { action: QuizAction; question: BattleQuestion; wrong: number; accepted: boolean; }
/** Controller gate only. It never owns/mutates engine HP, cooldowns, rewards or the save. */
export class BattleQuizGate {
  history: BattleQuizHistory[] = [];
  pending: PendingQuiz | null = null;
  constructor(
    private readonly repo: QuestionRepository = new QuestionRepository(),
    private readonly getParent: () => ParentQuestionState = () => EMPTY_PARENT_STATE,
    public rng: () => number = Math.random,
  ) {}
  private issue(settings: Settings, seed: string, action: QuizAction): void {
    const q = pickBattleQuestion(settings, this.getParent(), this.repo, seed, {
      invite: action.kind === 'invite',
      excludeIds: this.history.slice(-8).map(h => h.id),
      rng: this.rng,
    });
    this.pending = { action, question: q, wrong: 0, accepted: false };
    this.history.push({ id: q.id, prompt: q.prompt, category: q.category, source: q.source, quizSource: q.meta?.quizSource ?? 'generated', operator: q.meta?.operator });
  }
  requestSkill(skill: SkillDef, index: number, settings: Settings, seed: string): boolean {
    if (this.pending) throw new Error('请先完成当前星能题');
    if (!needsLearningQuiz(settings.mode, skill)) return false;
    this.issue(settings, seed, { kind: 'skill', index });
    return true;
  }
  requestInvite(settings: Settings, seed: string): void {
    if (this.pending) throw new Error('请先完成当前星能题');
    this.issue(settings, seed, { kind: 'invite' });
  }
  answer(index: number): 'correct' | 'wrong' | 'ignored' {
    const p = this.pending;
    if (!p || p.accepted || !Number.isInteger(index) || index < 0 || index >= p.question.options.length) return 'ignored';
    if (index !== p.question.answer) { p.wrong++; return 'wrong'; }
    p.accepted = true; return 'correct';
  }
  takeAccepted(): QuizAction | null {
    if (!this.pending?.accepted) return null;
    const action = this.pending.action; this.pending = null; return action;
  }
}
