import type { GeneratedQuestion } from './questions';
import { generateArithmeticQuestion, generateInviteQuestion, simplifyGeneratedQuestion } from './questions';
import { skillNeedsQuiz } from '../content/registry';
import type { Settings, SpiritDefinition } from '../content/types';

export type SkillKind = 'basic' | 'enhanced';
export type PendingKind = SkillKind | 'invite';
export type BattlePhase = 'choose' | 'quiz' | 'feedback' | 'invite-intro' | 'success';

export interface BattleAnswerResult {
  correct: boolean;
  hint?: string;
  explanation?: string;
  simplified?: boolean;
  question?: GeneratedQuestion;
  phase: BattlePhase;
  damage?: number;
  vitality?: number;
}
export interface BattleSkillResult {
  needsQuiz: boolean;
  phase: BattlePhase;
  question?: GeneratedQuestion;
  damage?: number;
  vitality: number;
}

interface SessionOptions {
  settings: Settings;
  seed: string;
  preferredDifficulty?: 1 | 2 | 3;
  totalWrongBefore?: number;
}

/**
 * Pure battle state machine for a friendly star-energy match.
 * - Base skill is free in 星能/轻松 modes, enhanced lacks quiz only in 轻松 mode; strict mode requires a question for every skill.
 * - Enhanced Sunbloom removes `spirit.enhancedSkill.damage` vitality stars; basic removes 1.
 * - When vitality reaches zero the opponent yawns and rests; an invite question unlocks the friendship reward.
 * - Wrong answers never end the round or reduce vitality: first hint, second a simpler variant, endless gentle retries.
 */
export class BattleSession {
  readonly spirit: SpiritDefinition;
  readonly settings: Settings;
  private seed: string;
  readonly preferredDifficulty: 1 | 2 | 3;
  phase: BattlePhase = 'choose';
  vitality: number;
  maxVitality: number;
  pendingKind: PendingKind | null = null;
  currentQuestion: GeneratedQuestion | null = null;
  wrongOnCurrent = 0;
  wrongTotal = 0;
  quizSerial = 0;
  answered = 0;
  correct = 0;
  simplifiedCount = 0;
  finishedAt: number | null = null;
  lastDamage = 0;

  constructor(spirit: SpiritDefinition, opts: SessionOptions) {
    this.spirit = spirit; this.settings = opts.settings; this.seed = opts.seed;
    this.preferredDifficulty = opts.preferredDifficulty ?? 1;
    this.vitality = spirit.vitality; this.maxVitality = spirit.vitality;
  }

  get inQuiz() { return this.phase === 'quiz'; }
  get basicSkillName() { return this.spirit.basicSkill.name; }
  get enhancedSkillName() { return this.spirit.enhancedSkill.name; }
  get currentModeNeedsQuiz() { return skillNeedsQuiz(this.settings.mode, this.pendingKind === 'invite' ? 'invite' : this.pendingKind === 'enhanced' ? 'enhanced' : 'basic'); }

  /** Start a skill action from the choose screen. */
  useSkill(kind: SkillKind): BattleSkillResult {
    if (this.phase !== 'choose') throw new Error(`useSkill() not allowed in phase ${this.phase}`);
    const needsQuiz = skillNeedsQuiz(this.settings.mode, kind);
    if (needsQuiz) {
      this.pendingKind = kind; this.phase = 'quiz'; this.currentQuestion = this.makeQuestion(kind); this.wrongOnCurrent = 0; this.quizSerial++;
      return { needsQuiz: true, phase: this.phase, question: this.currentQuestion, vitality: this.vitality };
    }
    const damage = kind === 'enhanced' ? this.spirit.enhancedSkill.damage : 1;
    const actual = this.applyDamage(damage);
    this.lastDamage = actual;
    return { needsQuiz: false, phase: this.phase, damage: actual, vitality: this.vitality };
  }

  private capForDifficulty(): number | undefined {
    return this.preferredDifficulty === 1 ? Math.min(this.settings.mathMax, 5) : this.preferredDifficulty === 2 ? Math.min(this.settings.mathMax, 10) : undefined;
  }

  private makeQuestion(kind: PendingKind): GeneratedQuestion {
    const seed = `${this.seed}:${kind}:${this.quizSerial}:${this.correct}:${this.wrongTotal}`;
    if (kind === 'invite') return generateInviteQuestion(this.settings, seed);
    const operator = (kind === 'basic' && this.settings.mode === 'strict') ? undefined : undefined;
    return generateArithmeticQuestion(this.settings, { seed, difficulty: this.preferredDifficulty, capOverride: this.capForDifficulty(), idPrefix: 'generated.quiz', operator, tags: [kind === 'enhanced' ? '阳光绽放' : '嫩芽拍拍'] });
  }

  private applyDamage(amount: number): number {
    const actual = Math.max(0, Math.min(this.vitality, amount));
    this.vitality -= actual;
    if (this.vitality <= 0) { this.vitality = 0; this.phase = 'invite-intro'; }
    return actual;
  }

  /** Answer the currently displayed question by option index. */
  answer(index: number): BattleAnswerResult {
    if (this.phase !== 'quiz' || !this.currentQuestion) throw new Error('No active question');
    const q = this.currentQuestion; this.answered++;
    if (index === q.answer) {
      this.correct++; this.wrongOnCurrent = 0;
      if (this.pendingKind === 'invite') { this.phase = 'success'; this.finishedAt = Date.now(); this.currentQuestion = null; return { correct: true, phase: this.phase, vitality: this.vitality }; }
      const damage = this.pendingKind === 'enhanced' ? this.spirit.enhancedSkill.damage : 1;
      const actual = this.applyDamage(damage);
      this.lastDamage = actual;
      if (this.vitality > 0) this.phase = 'feedback';
      // if vitality hit 0, applyDamage set phase = invite-intro; feedback still needs to be shown first; keep 'feedback' with pending invite intro marker
      const nextPhase: BattlePhase = this.vitality <= 0 ? 'feedback' : 'feedback';
      this.phase = nextPhase;
      return { correct: true, phase: 'feedback', damage: actual, vitality: this.vitality, explanation: q.explain };
    }
    // gentle wrong path
    this.wrongTotal++; this.wrongOnCurrent++;
    if (this.wrongOnCurrent >= 2) {
      // second miss on the same question → replace with a simpler variant of the same knowledge point
      const simpler = simplifyGeneratedQuestion(q, this.settings, `${this.seed}:simple:${this.quizSerial}:${this.wrongTotal}`);
      this.currentQuestion = simpler; this.wrongOnCurrent = 0; this.simplifiedCount++;
      return { correct: false, hint: '没关系，我们换一道更简单的来数一数。' + simpler.hint, explanation: simpler.explain, simplified: true, question: simpler, phase: this.phase };
    }
    return { correct: false, hint: q.hint, explanation: q.explain, phase: this.phase, question: q };
  }

  /** Call after the correct-answer feedback is finished (the UI "继续" button / short celebration). */
  continueAfterFeedback(): BattlePhase {
    if (this.phase !== 'feedback') throw new Error('Not in feedback');
    this.phase = this.vitality <= 0 ? 'invite-intro' : 'choose';
    this.pendingKind = null; this.currentQuestion = null; this.wrongOnCurrent = 0;
    return this.phase;
  }

  /** From invite-intro, open the friendship question. */
  startInviteQuiz(): GeneratedQuestion {
    if (this.phase !== 'invite-intro') throw new Error('Invite quiz not available yet');
    this.pendingKind = 'invite'; this.phase = 'quiz'; this.currentQuestion = generateInviteQuestion(this.settings, `${this.seed}:invite:${this.quizSerial}`); this.wrongOnCurrent = 0; this.quizSerial++;
    return this.currentQuestion;
  }

  /** For UI: description of the currently pending skill. */
  get quizSkillLabel(): string {
    if (this.pendingKind === 'invite') return '默契问答';
    if (this.pendingKind === 'enhanced') return this.spirit.enhancedSkill.name;
    return this.spirit.basicSkill.name;
  }
}
