import { BUILTIN_QUESTIONS, PACK, SPIRITS, WORLD_MAP, pathY } from './registry';
import type { QuestionPackFile, QuestionRecord, SpiritDefinition } from './types';

export interface ValidationIssue { path: string; message: string; }

const CATEGORIES = new Set(['math', 'language', 'life']);
const SOURCES = new Set(['builtin', 'parent', 'imported', 'generated']);

/** Validate one multiple-choice question (used for builtin pack tests and parent/import input). */
export function validateQuestionRecord(q: unknown, path = 'question'): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const push = (msg: string) => issues.push({ path, message: msg });
  if (!q || typeof q !== 'object') { push('不是对象'); return issues; }
  const r = q as Record<string, unknown>;
  if (typeof r.id !== 'string' || !/^[a-zA-Z0-9._-]{3,80}$/.test(r.id)) push('id 需为 3–80 位字母、数字、点、下划线或连字符');
  if (r.type !== 'choice') push('type 必须是 choice（M0 仅支持选择题）');
  if (!CATEGORIES.has(String(r.category))) push('category 不合法');
  if (typeof r.skill !== 'string' || !r.skill.trim()) push('skill 不能为空');
  if (![1, 2, 3].includes(Number(r.difficulty))) push('difficulty 必须是 1–3');
  if (typeof r.prompt !== 'string' || !r.prompt.trim()) push('prompt 不能为空');
  if (typeof r.readAloud !== 'string' || !r.readAloud.trim()) push('readAloud 不能为空');
  if (!Array.isArray(r.options) || r.options.length < 2 || r.options.length > 4) push('选项必须是 2–4 个');
  else {
    if (r.options.some(o => typeof o !== 'string' || !o.trim())) push('选项不能为空');
    const trimmed = r.options.map(o => String(o).trim());
    if (new Set(trimmed).size !== trimmed.length) push('选项不能重复');
    if (!Number.isInteger(r.answer) || (r.answer as number) < 0 || (r.answer as number) >= r.options.length) push('answer 必须是有效选项下标');
  }
  if (typeof r.hint !== 'string' || !r.hint.trim()) push('hint 不能为空');
  if (typeof r.explain !== 'string' || !r.explain.trim()) push('explain 不能为空');
  if (!SOURCES.has(String(r.source))) push('source 不合法');
  if (typeof r.enabled !== 'boolean') push('enabled 必须是布尔值');
  if (!Array.isArray(r.tags)) push('tags 必须是数组');
  return issues;
}

export function validatePackFile(pack: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!pack || typeof pack !== 'object') return [{ path: 'pack', message: '题库包不是对象' }];
  const p = pack as Partial<QuestionPackFile>;
  if (p.schemaVersion !== 1) issues.push({ path: 'schemaVersion', message: '仅支持 schemaVersion=1' });
  if (typeof p.id !== 'string' || !p.id.trim()) issues.push({ path: 'id', message: '缺少题库包 id' });
  if (!Array.isArray(p.questions)) issues.push({ path: 'questions', message: '缺少 questions 数组' });
  else {
    const seen = new Set<string>();
    p.questions.forEach((q, i) => {
      for (const it of validateQuestionRecord(q, `questions[${i}]`)) issues.push(it);
      if (q && typeof q.id === 'string') { if (seen.has(q.id)) issues.push({ path: `questions[${i}].id`, message: `id 重复：${q.id}` }); seen.add(q.id); }
    });
  }
  return issues;
}

/** Full M0 content pack self-check: IDs, references, walkable spawns, exits, question integrity. */
export function validateContentPack(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (PACK.id !== WORLD_MAP.packId) issues.push({ path: 'pack', message: 'packId 不一致' });
  if (SPIRITS.length !== PACK.spirits.length) issues.push({ path: 'pack.spirits', message: '星灵数量与 pack.json 不一致' });
  const ids = new Set<string>();
  for (const s of SPIRITS as SpiritDefinition[]) {
    if (ids.has(s.id)) issues.push({ path: 'spirits', message: `星灵 id 重复：${s.id}` });
    ids.add(s.id);
    if (!s.name || !s.description) issues.push({ path: `spirits.${s.id}`, message: '缺少名称或描述' });
    if (!Number.isInteger(s.vitality) || s.vitality < 1) issues.push({ path: `spirits.${s.id}.vitality`, message: '活力星数量不合法' });
  }
  const qids = new Set<string>();
  for (const q of BUILTIN_QUESTIONS) {
    for (const it of validateQuestionRecord(q, `builtin.${q.id}`)) issues.push(it);
    if (qids.has(q.id)) issues.push({ path: 'builtin', message: `题目 id 重复：${q.id}` });
    qids.add(q.id);
    if (q.category === 'math') {
      const operators = (q.constraints?.operators as unknown[] | undefined) ?? [];
      for (const op of operators) if (!['+', '-', '×', '÷'].includes(String(op))) issues.push({ path: `builtin.${q.id}`, message: '不支持的运算符' });
    }
  }
  const { walk, size } = WORLD_MAP;
  for (const sp of WORLD_MAP.wildSpiritSpawns) {
    if (!ids.has(sp.spiritId)) issues.push({ path: `wildSpiritSpawns.${sp.id}`, message: '引用了不存在的星灵' });
    if (sp.x < walk.xMin || sp.x > walk.xMax) issues.push({ path: `wildSpiritSpawns.${sp.id}`, message: '刷新点在可行走 X 范围之外' });
    if ((sp.yOffset ?? 0) < walk.offsetMin || (sp.yOffset ?? 0) > walk.offsetMax) issues.push({ path: `wildSpiritSpawns.${sp.id}`, message: '刷新点超出路径活动带' });
    const y = pathY(sp.x) + (sp.yOffset ?? 0); if (y < 0 || y > size[1]) issues.push({ path: `wildSpiritSpawns.${sp.id}`, message: '刷新点超出世界高度' });
  }
  for (const it of WORLD_MAP.interactables) {
    if (it.spiritId && !ids.has(it.spiritId)) issues.push({ path: `interactables.${it.id}`, message: '交互点引用不存在的星灵' });
    if (!it.nearLabel || !it.bubble) issues.push({ path: `interactables.${it.id}`, message: '交互点缺少提示文案' });
  }
  if (!WORLD_MAP.regions.length || WORLD_MAP.regions[0].xMin !== 0 || WORLD_MAP.regions[WORLD_MAP.regions.length - 1].xMax !== WORLD_MAP.size[0]) issues.push({ path: 'regions', message: '地区范围未完整覆盖世界' });
  return issues;
}
