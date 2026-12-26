/** Parent centre: daytime length, learning settings, question bank, wild-spirit spawn weights, save backup & privacy controls. */
import { BUILTIN_QUESTIONS } from '../content/registry';
import type { QuestionCategory, QuestionRecord, SaveState, Settings } from '../content/types';
import { DAY_MINUTES_OPTIONS, DEFAULT_DAY_MINUTES, normalizeSettings } from '../content/defaults';
import { QuestionRepository, type QuestionDraft } from '../app/questions';
import { SPECIES_BY_ID, WILD_SPECIES } from '../open/registry';
import { RARITIES } from '../open/rules';
import { SPAWN_ZONES, regionAt } from '../open/worldData';

export interface ParentCenterDeps {
  getSave(): SaveState;
  repo: QuestionRepository;
  storageLabel: string;
  saveNow(opts?: { timeChanged?: boolean; spawnWeightsChanged?: boolean }): Promise<void>;
  toast(text: string, tone?: 'info' | 'good' | 'warm'): void;
  close(): void;
  exportSaveFile(): void;
  importSaveText(text: string): Promise<boolean>;
  restoreBackup(): Promise<boolean>;
  clearEverything(): Promise<void>;
}
type Tab = 'time' | 'learning' | 'bank' | 'spawn' | 'data';
interface EditingState { mode: 'add' | 'edit'; id?: string; draft: Partial<QuestionDraft>; error?: string; }
interface PCState { tab: Tab; search: string; category: 'all' | QuestionCategory; filterText: string; editing: EditingState | null; bankMsg: string; bankMsgError: boolean; spawnMsg: string; spawnMsgError: boolean; confirmClear: boolean; }

const CAT_LABEL: Record<string, string> = { math: '数学', language: '语言', life: '生活' };
const DIFF_LABEL: Record<number, string> = { 1: '实物/图画', 2: '图画/半抽象', 3: '数字符号' };
const SOURCE_LABEL: Record<string, string> = { builtin: '内置', parent: '家长', imported: '导入', generated: '自动生成' };
function esc(v: unknown): string { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
function dateLabel(iso: string): string { try { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; } catch { return iso; } }
function stamp(): string { const d = new Date(); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; }
function download(name: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type: `${type};charset=utf-8` }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function readFileText(file: File): Promise<string> { return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result ?? '')); r.onerror = () => reject(new Error('文件读取失败')); r.readAsText(file, 'utf-8'); }); }
function defaultDraft(): Partial<QuestionDraft> { return { category: 'math', skill: '10以内加法', difficulty: 1, prompt: '', readAloud: '', options: ['', '', '', ''], answer: 0, hint: '', explain: '', tags: ['家长自定义'], enabled: true }; }

export function mountParentCenter(root: HTMLElement, deps: ParentCenterDeps): void {
  const state: PCState = { tab: 'time', search: '', category: 'all', filterText: '', editing: null, bankMsg: '', bankMsgError: false, spawnMsg: '', spawnMsgError: false, confirmClear: false };
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T | null;

  function shell(content: string): string {
    return `<div class="modal-head"><div><h2>家长中心</h2><p class="modal-sub">白天时间 · 学习与模式 · 题库 · 星灵刷新 · 存档备份。所有数据只保存在这台设备。</p></div><button class="modal-close" type="button" data-action="close" aria-label="关闭">×</button></div>
      <div class="parent-tabs" role="tablist">
        <button class="parent-tab ${state.tab === 'time' ? 'active' : ''}" data-tab="time" type="button">白天时间</button>
        <button class="parent-tab ${state.tab === 'learning' ? 'active' : ''}" data-tab="learning" type="button">学习与模式</button>
        <button class="parent-tab ${state.tab === 'bank' ? 'active' : ''}" data-tab="bank" type="button">题库管理</button>
        <button class="parent-tab ${state.tab === 'spawn' ? 'active' : ''}" data-tab="spawn" type="button">星灵刷新</button>
        <button class="parent-tab ${state.tab === 'data' ? 'active' : ''}" data-tab="data" type="button">存档与备份</button>
      </div>${content}`;
  }

  function render() {
    const s = deps.getSave();
    let body = '';
    if (state.tab === 'time') body = timeHtml(s);
    else if (state.tab === 'learning') body = learningHtml(s);
    else if (state.tab === 'bank') body = state.editing ? questionFormHtml(state.editing) : bankHtml(s);
    else if (state.tab === 'spawn') body = spawnHtml(s);
    else body = dataHtml(s);
    root.innerHTML = shell(body);
    bind();
  }

  // ---------------- daytime length (day/night cycle) ----------------
  function timeHtml(s: SaveState): string {
    const set = s.settings; const d = s.progress.day; const phaseLabel = d.phase === 'night' ? '夜晚（星灵不刷新，需要回家休息）' : d.phase === 'rested' ? '已经休息（下次打开是新的一天）' : '白天（星灵会随机出现）';
    return `<div class="field-row"><label for="pcDayMinutes">白天时长（分钟）</label><div class="field-inline"><select id="pcDayMinutes">${DAY_MINUTES_OPTIONS.map(n => `<option value="${n}" ${set.dayMinutes === n ? 'selected' : ''}>${n} 分钟${n === DEFAULT_DAY_MINUTES ? '（默认 · 4 岁推荐）' : ''}</option>`).join('')}</select></div><div class="f-help">一天从白天开始计时。时间到了就进入夜晚：星灵们都会回家，不再刷新；孩子需要回到晨风镇的「我们的家」休息。休息后游戏会尝试自动关闭，下次打开就是新的一天（白天），计时重新开始。</div></div>
      <div class="field-row"><span class="f-label">当前状态</span><div class="field-inline"><span class="pill-tag ${d.phase === 'night' ? 'warn' : 'good'}">第 ${d.day} 天 · ${phaseLabel}</span></div><div class="f-help">修改白天时长并保存后，如果现在仍是白天，会按新的时长重新开始今天的倒计时。</div></div>
      <div class="form-note" id="pcTimeNote"></div>
      <div class="modal-actions"><button class="px-btn" type="button" id="pcSaveTime">保存白天时间</button><button class="px-btn cool" type="button" id="pcResetTime">恢复默认 5 分钟</button></div>`;
  }
  function onSaveTime() {
    const s = deps.getSave(); const minutes = Number(($('#pcDayMinutes') as HTMLSelectElement).value);
    s.settings = normalizeSettings({ ...s.settings, dayMinutes: minutes });
    void deps.saveNow({ timeChanged: true }).then(() => { deps.toast(`白天时间已保存：${s.settings.dayMinutes} 分钟。`, 'good'); render(); });
  }
  function onResetTime() {
    const s = deps.getSave(); s.settings = normalizeSettings({ ...s.settings, dayMinutes: DEFAULT_DAY_MINUTES });
    void deps.saveNow({ timeChanged: true }).then(() => { deps.toast('已恢复默认：白天 5 分钟。', 'good'); render(); });
  }

  function learningHtml(s: SaveState): string {
    return `<div class="field-row"><label for="pcMathMax">口算范围</label><select id="pcMathMax">${[5, 10, 20, 50, 100].map(n => `<option value="${n}" ${s.settings.mathMax === n ? 'selected' : ''}>${n} 以内${n === 10 ? '（默认）' : ''}</option>`).join('')}</select></div>
      <fieldset class="field-row"><legend>运算方式（可多选）</legend><div class="field-inline">${(['add', 'sub', 'mul', 'div'] as const).map((op, i) => `<label><input type="checkbox" id="pcOp-${op}" ${s.settings.ops[op] ? 'checked' : ''}> ${['加法', '减法', '乘法', '除法'][i]}</label>`).join('')}</div><p class="f-help">战斗题目 = 已启用题库里的随机题（数学 / 语言 / 生活 / 家长自定义）＋ 按此处数字范围与运算方式实时随机生成的口算题；勾选乘、除后会同时影响生成题与题库数学题的筛选。</p></fieldset>
      <fieldset class="field-row"><legend>切磋学习模式</legend>${([
        ['energy', '星能模式（默认）：基础星技免答，强化星技先答一题'],
        ['strict', '严格模式：基础与强化星技都先答一题'],
        ['relaxed', '轻松模式：只有邀请星灵的默契题需要作答'],
      ] as const).map(([mode, text]) => `<label class="mode-setting"><input type="radio" name="pcMode" value="${mode}" ${s.settings.mode === mode ? 'checked' : ''}><span class="mode-setting-text">${text}</span></label>`).join('')}<p class="f-help">强化星技包括有冷却的攻击、治疗、防御、增益与减益。答错不会扣血或消耗回合，可以安心重试。所有模式胜利后都有一道邀请默契题。</p></fieldset>
      <div class="modal-actions"><button class="px-btn" type="button" id="pcSaveLearning">保存学习设置</button><button class="px-btn cool" type="button" id="pcResetLearning">恢复默认学习设置</button></div>`;
  }
  async function saveLearning(reset = false) {
    const s = deps.getSave();
    s.settings = normalizeSettings({ ...s.settings, ...(reset ? { mathMax: 10, ops: { add: true, sub: true, mul: false, div: false }, mode: 'energy' } : {
      mathMax: Number(($('#pcMathMax') as HTMLSelectElement).value) as Settings['mathMax'],
      ops: { add: ($('#pcOp-add') as HTMLInputElement).checked, sub: ($('#pcOp-sub') as HTMLInputElement).checked, mul: ($('#pcOp-mul') as HTMLInputElement).checked, div: ($('#pcOp-div') as HTMLInputElement).checked },
      mode: ($('input[name="pcMode"]:checked') as HTMLInputElement).value as Settings['mode'],
    }) });
    await deps.saveNow(); deps.toast(reset ? '已恢复默认：10 以内加减、星能模式。' : '学习设置已保存。', 'good'); render();
  }

  // ---------------- question bank ----------------
  function bankHtml(s: SaveState): string {
    const all = deps.repo.list(s.parent);
    const q = state.search.trim().toLowerCase();
    const filtered = all.filter(item => (state.category === 'all' || item.category === state.category) && (!q || [item.id, item.prompt, item.skill, item.explain].join(' ').toLowerCase().includes(q)));
    const deleted = s.parent.deletedBuiltinIds.map(id => BUILTIN_QUESTIONS.find(b => b.id === id)).filter(Boolean) as QuestionRecord[];
    const list = filtered.map(item => {
      const modified = !!s.parent.overrides[item.id];
      return `<div class="q-item ${item.enabled ? '' : 'disabled'}" data-qid="${esc(item.id)}">
        <div class="q-head"><span class="q-badge cat-${item.category}">${CAT_LABEL[item.category] || item.category}</span><span class="q-badge source">${SOURCE_LABEL[item.source] || item.source}</span><span>${esc(item.skill)}</span><span>难度 ${item.difficulty} · ${DIFF_LABEL[item.difficulty]}</span>${modified ? '<span class="q-badge warn">已本地修改</span>' : ''}${item.enabled ? '' : '<span class="q-badge">已停用</span>'}<span class="small">${esc(item.id)}</span></div>
        <div class="q-prompt-text">${esc(item.prompt)}</div>
        <div class="q-opts">选项：${item.options.map((o, i) => i === item.answer ? `<span class="ans">${esc(o)}（正确）</span>` : esc(o)).join(' / ')}</div>
        <div class="q-actions"><button class="px-btn tiny" type="button" data-action="edit" data-id="${esc(item.id)}">编辑</button><button class="px-btn tiny cool" type="button" data-action="toggle" data-id="${esc(item.id)}">${item.enabled ? '停用' : '启用'}</button><button class="px-btn tiny rose" type="button" data-action="delete" data-id="${esc(item.id)}">删除</button>${item.source === 'builtin' && modified ? `<button class="px-btn tiny" type="button" data-action="restore" data-id="${esc(item.id)}">恢复原题</button>` : ''}</div>
      </div>`;
    }).join('');
    return `<div class="bank-toolbar"><input type="search" id="pcSearch" placeholder="搜索题干、知识点或 ID" value="${esc(state.search)}"><select id="pcCategory"><option value="all" ${state.category === 'all' ? 'selected' : ''}>全部分类</option><option value="math" ${state.category === 'math' ? 'selected' : ''}>数学</option><option value="language" ${state.category === 'language' ? 'selected' : ''}>语言</option><option value="life" ${state.category === 'life' ? 'selected' : ''}>生活</option></select><button class="px-btn tiny cool" type="button" id="pcSearchBtn">筛选</button></div>
      <div class="bank-toolbar"><button class="px-btn small" type="button" id="pcAddQ">＋ 新增题目</button><button class="px-btn small cool" type="button" id="pcExportQ">导出题库 JSON</button><button class="px-btn small cool" type="button" id="pcImportQ">导入题库 JSON</button><input type="file" id="pcImportFile" accept=".json,application/json" hidden><span class="small">共 ${all.length} 题 · 当前显示 ${filtered.length} 题</span></div>
      <div class="form-note ${state.bankMsgError ? 'error' : ''}" id="pcBankMsg">${esc(state.bankMsg)}</div>
      <div class="q-list" id="pcQList">${list || '<div class="small">没有找到符合条件的题目。可以新增一道，或清空筛选。</p>'}</div>
      ${deleted.length ? `<h3>已删除的内置题</h3><div class="small">这些题的删除记录保存在本机，更新版本时不会被恢复。可以逐条恢复原题。</div><div class="q-actions">${deleted.map(d => `<button class="px-btn tiny" type="button" data-action="restore" data-id="${esc(d.id)}">恢复「${esc(d.prompt)}」</button>`).join('')}</div>` : ''}
      <p class="small" style="margin:10px 0 0">这里启用的题目会参与战斗随机抽题（停用则不抽），与「学习与模式」中按设置实时生成的口算题混合出现。内置题修改、删除、新增都写入本机覆盖层；版本更新不会覆盖家长修改。题目包格式：{ schemaVersion: 1, id, name, version, questions: [...] }。</p>`;
  }

  function questionFormHtml(ed: EditingState): string {
    const d = ed.draft; const opts = [...(d.options ?? ['', '', '', ''])]; while (opts.length < 4) opts.push('');
    const answer = Number(d.answer ?? 0); const isBuilt = ed.mode === 'edit' && (d as any).source === 'builtin';
    return `<div class="modal-head" style="margin-bottom:4px"><div><h2>${ed.mode === 'add' ? '新增题目' : '编辑题目'}</h2><p class="modal-sub">${isBuilt ? '内置题：修改只保存在本机覆盖层，原始内置题保持不变。' : '所有字段都会用于语音朗读、提示与讲解。一次只考一个知识点。'}</p></div></div>
      <form id="pcQForm" novalidate>
        <div class="field-grid">
          <label class="form-label">分类<select id="qfCategory"><option value="math" ${d.category === 'math' ? 'selected' : ''}>数学</option><option value="language" ${d.category === 'language' ? 'selected' : ''}>语言</option><option value="life" ${d.category === 'life' ? 'selected' : ''}>生活</option></select></label>
          <label class="form-label">知识点 / 技能<input type="text" id="qfSkill" value="${esc(d.skill ?? '')}" placeholder="如：10以内加法"></label>
          <label class="form-label">难度<select id="qfDiff">${[1, 2, 3].map(n => `<option value="${n}" ${Number(d.difficulty ?? 1) === n ? 'selected' : ''}>${n} · ${DIFF_LABEL[n]}</option>`).join('')}</select></label>
          <label class="form-label">启用<select id="qfEnabled"><option value="true" ${d.enabled !== false ? 'selected' : ''}>启用</option><option value="false" ${d.enabled === false ? 'selected' : ''}>停用</option></select></label>
          <label class="form-label full">题干（给孩子看的题面）<textarea id="qfPrompt" rows="2">${esc(d.prompt ?? '')}</textarea></label>
          <label class="form-label full">朗读文本（语音听题读这一句；留空则读题干）<input type="text" id="qfRead" value="${esc(d.readAloud ?? '')}"></label>
        </div>
        <h3>选项（2–4 个，至少 2 个；不用的留空）</h3>
        <div class="field-grid">${[0, 1, 2, 3].map(i => `<label class="form-label">选项 ${String.fromCharCode(65 + i)}<input type="text" id="qfOpt${i}" value="${esc(opts[i] ?? '')}"></label>`).join('')}</div>
        <div class="field-row"><label for="qfAnswer">正确答案</label><select id="qfAnswer">${[0, 1, 2, 3].map(i => `<option value="${i}" ${answer === i ? 'selected' : ''}>${String.fromCharCode(65 + i)} · ${esc(opts[i] || '（空）')}</option>`).join('')}</select></div>
        <div class="field-grid"><label class="form-label full">提示（答错时温和地提示）<textarea id="qfHint" rows="2">${esc(d.hint ?? '')}</textarea></label><label class="form-label full">讲解（答对后告诉孩子为什么）<textarea id="qfExplain" rows="2">${esc(d.explain ?? '')}</textarea></label></div>
        <div class="form-note error" id="qfError">${esc(ed.error ?? '')}</div>
        <div class="modal-actions"><button class="px-btn" type="submit" id="qfSubmit">${ed.mode === 'add' ? '保存新题目' : '保存修改'}</button><button class="px-btn cool" type="button" id="qfCancel">取消</button></div>
      </form>`;
  }

  function captureForm(ed: EditingState): void {
    const val = (id: string) => ($(id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null)?.value ?? '';
    ed.draft = { ...ed.draft, category: val('#qfCategory') as QuestionCategory, skill: val('#qfSkill'), difficulty: Number(val('#qfDiff')) as 1 | 2 | 3, enabled: val('#qfEnabled') !== 'false', prompt: val('#qfPrompt'), readAloud: val('#qfRead'), options: [0, 1, 2, 3].map(i => val(`#qfOpt${i}`)), answer: Number(val('#qfAnswer')), hint: val('#qfHint'), explain: val('#qfExplain') };
  }
  async function submitQuestion(ev: Event) {
    ev.preventDefault(); if (!state.editing) return; const ed = state.editing; captureForm(ed);
    const rawOpts = (ed.draft.options ?? []).map(o => String(o ?? '').trim()); const nonEmpty = rawOpts.filter(o => o.length > 0); const answerOrig = Number(ed.draft.answer ?? 0);
    if (rawOpts[answerOrig] === undefined || rawOpts[answerOrig] === '') { ed.error = '请把「正确答案」对应的选项填写完整，或把正确答案改成已填写的选项。'; render(); return; }
    const newAnswer = rawOpts.slice(0, answerOrig + 1).filter(o => o.length > 0).length - 1;
    const draft: QuestionDraft = { category: ed.draft.category ?? 'math', skill: String(ed.draft.skill ?? ''), difficulty: Number(ed.draft.difficulty ?? 1) as 1 | 2 | 3, prompt: String(ed.draft.prompt ?? ''), readAloud: String(ed.draft.readAloud ?? ''), options: nonEmpty, answer: newAnswer, hint: String(ed.draft.hint ?? ''), explain: String(ed.draft.explain ?? ''), tags: (ed.draft.tags && ed.draft.tags.length ? ed.draft.tags : ['家长自定义']), enabled: ed.draft.enabled !== false, ...(ed.draft.media ? { media: ed.draft.media } : {}), ...(ed.draft.constraints ? { constraints: ed.draft.constraints } : {}) };
    const res = ed.mode === 'add' ? deps.repo.addCustom(deps.getSave().parent, draft) : deps.repo.update(deps.getSave().parent, ed.id!, draft);
    if (!res.ok) { ed.error = res.issues.map(i => `${i.path}：${i.message}`).join('；'); render(); return; }
    await deps.saveNow(); state.editing = null; state.bankMsg = ed.mode === 'add' ? '新题目已保存。' : '题目修改已保存。'; state.bankMsgError = false; deps.toast(state.bankMsg, 'good'); render();
  }
  function openEdit(id: string) {
    const q = deps.repo.getById(deps.getSave().parent, id); if (!q) return;
    state.editing = { mode: 'edit', id, draft: { ...q, options: [...q.options], tags: [...q.tags] } };
    render();
  }
  function filterBank() {
    state.search = ($('#pcSearch') as HTMLInputElement | null)?.value ?? ''; state.category = ((($('#pcCategory') as HTMLSelectElement | null)?.value) ?? 'all') as PCState['category']; render();
  }
  function exportBank() {
    const pack = deps.repo.exportPack(deps.getSave().parent, { id: `parent-export-${stamp()}`, name: '萱萱的星灵世界 · 题库备份', version: '1.0.0' });
    download(`萱萱的星灵世界-题库-${stamp()}.json`, JSON.stringify(pack, null, 2)); state.bankMsg = `已导出 ${pack.questions.length} 道题（含内置题与本地修改）。`; state.bankMsgError = false; deps.toast('题库 JSON 已导出。', 'good'); render();
  }
  async function importBankFile(file: File | undefined) {
    if (!file) return; state.bankMsg = ''; state.bankMsgError = false;
    try { const text = await readFileText(file); let raw: unknown; try { raw = JSON.parse(text); } catch { throw new Error('不是有效的 JSON 文件'); } const res = deps.repo.importPack(deps.getSave().parent, raw);
      if (!res.ok) { state.bankMsg = '导入失败：' + res.issues.slice(0, 5).map(i => `${i.path} ${i.message}`).join('；'); state.bankMsgError = true; deps.toast('题库导入失败，请检查文件内容。', 'warm'); render(); return; }
      await deps.saveNow(); state.bankMsg = `成功导入 ${res.imported} 道题。`; state.bankMsgError = false; deps.toast(state.bankMsg, 'good'); render();
    } catch (e) { state.bankMsg = `导入失败：${(e as Error).message}`; state.bankMsgError = true; render(); }
  }

  // ---------------- save & backup ----------------
  function spawnHtml(s: SaveState): string {
    const ov = s.parent.spawnWeights ?? { species: {}, zones: {} };
    const zoneW = (id: string, base: number) => { const v = Number(ov.zones[id]); return Number.isFinite(v) && v >= 0 && v <= 1 ? v : base; };
    const specW = (id: string, base: number) => { const v = Number(ov.species[id]); return Number.isFinite(v) && v >= 0 && v <= 100 ? v : base; };
    const zoneTotal = SPAWN_ZONES.reduce((a, z) => a + zoneW(z.id, z.weight), 0);
    const useZoneOv = zoneTotal > 0;
    const zoneShare = (z: typeof SPAWN_ZONES[number]) => (useZoneOv ? zoneW(z.id, z.weight) : z.weight) / (useZoneOv ? zoneTotal : SPAWN_ZONES.reduce((a, x) => a + x.weight, 0));
    const prob = (sp: typeof WILD_SPECIES[number]) => sp.spawn ? SPAWN_ZONES.reduce((sum, z) => {
      if (!sp.spawn!.habitat.includes(z.id)) return sum;
      const pool = WILD_SPECIES.filter(s2 => s2.spawn?.habitat.includes(z.id));
      const useOv = pool.some(s2 => specW(s2.id, s2.spawn!.weight) > 0);
      const tot = pool.reduce((a, s2) => a + (useOv ? specW(s2.id, s2.spawn!.weight) : s2.spawn!.weight), 0);
      return sum + zoneShare(z) * (useOv ? specW(sp.id, sp.spawn!.weight) : sp.spawn!.weight) / tot;
    }, 0) : 0;
    const zoneRows = SPAWN_ZONES.map(z => `<label class="form-label" style="display:flex;align-items:center;gap:8px;flex:1;font-size:13px"><span>${esc(z.name)}</span><input type="number" min="0" max="1" step="0.01" id="pcSwZone-${esc(z.id)}" value="${zoneW(z.id, z.weight)}" style="width:78px;padding:2px 4px"></label>`).join('');
    const speciesRows = WILD_SPECIES.map(sp => {
      const base = sp.spawn!.weight; const cur = specW(sp.id, base); const r = RARITIES[sp.rarity];
      const detail = `默认 ${base} · ${sp.spawn!.habitat.map(h => SPAWN_ZONES.find(z => z.id === h)?.name ?? h).join(' / ')} · Lv.${sp.spawn!.levelRange.join('–')}`;
      return `<div class="q-item" data-spid="${esc(sp.id)}" title="${esc(detail)}" style="display:flex;align-items:center;gap:6px;flex-wrap:nowrap;padding:2px 6px;height:36px;min-height:36px;box-sizing:border-box;line-height:1.2">
        <span class="q-badge cat-math" style="background:${r.softColor};color:#17343a;white-space:nowrap;padding:1px 5px;font-size:12px">${esc(r.name)} ${'★'.repeat(r.stars)}</span>
        <b style="min-width:66px;white-space:nowrap">${esc(sp.name)}</b>
        <label class="form-label" style="display:flex;align-items:center;gap:4px;margin:0;font-size:12px;white-space:nowrap">权重 <input type="number" min="0" max="100" step="0.5" id="pcSw-${esc(sp.id)}" value="${cur}" style="width:68px;padding:2px 3px"></label>
        <span class="small" data-prob="${esc(sp.id)}" style="white-space:nowrap">约 ${(prob(sp) * 100).toFixed(1)}%</span>
      </div>`;
    }).join('');
    return `<p class="f-help" style="margin:6px 0">调整野生星灵在各区域中的出现权重（0 = 不出现，数值越大越常见）与区域权重；「约 X%」为估算的全局出现概率。保存后立即影响下一次刷新，不改变已出现星灵；若全部设为 0 会自动回退默认。</p>
      <h3 style="margin:6px 0 2px">区域权重（0–1）</h3><div class="field-row field-inline" style="margin:2px 0;padding:0">${zoneRows}</div>
      <h3 style="margin:6px 0 2px">星灵权重（0–100）<span class="small">　悬停查看详情（默认权重 / 栖息地 / 等级）</span></h3><div class="q-list" id="pcSpawnList" style="max-height:none;overflow:visible;display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:3px 8px">${speciesRows}</div>
      <div class="form-note ${state.spawnMsgError ? 'error' : ''}" id="pcSpawnMsg">${esc(state.spawnMsg)}</div>
      <div class="modal-actions"><button class="px-btn" type="button" id="pcSaveSpawn">保存刷新权重</button><button class="px-btn cool" type="button" id="pcResetSpawn">恢复默认权重</button></div>`;
  }
  async function saveSpawn(reset = false) {
    const s = deps.getSave();
    if (reset) {
      s.parent.spawnWeights = { species: {}, zones: {} };
      await deps.saveNow({ spawnWeightsChanged: true });
      state.spawnMsg = '已恢复默认刷新权重。'; state.spawnMsgError = false;
      deps.toast(state.spawnMsg, 'good'); render(); return;
    }
    const species: Record<string, number> = {}, zones: Record<string, number> = {};
    for (const sp of WILD_SPECIES) {
      const el = $(`#pcSw-${sp.id}`) as HTMLInputElement | null; const v = Number(el?.value);
      if (!Number.isFinite(v) || v < 0 || v > 100) { state.spawnMsg = `「${sp.name}」权重需为 0–100 的数字。`; state.spawnMsgError = true; render(); return; }
      const rounded = Math.round(v * 100) / 100;
      if (rounded !== sp.spawn!.weight) species[sp.id] = rounded;
    }
    for (const z of SPAWN_ZONES) {
      const el = $(`#pcSwZone-${z.id}`) as HTMLInputElement | null; const v = Number(el?.value);
      if (!Number.isFinite(v) || v < 0 || v > 1) { state.spawnMsg = `「${z.name}」区域权重需为 0–1 的数字。`; state.spawnMsgError = true; render(); return; }
      const rounded = Math.round(v * 100) / 100;
      if (rounded !== z.weight) zones[z.id] = rounded;
    }
    s.parent.spawnWeights = { species, zones };
    await deps.saveNow({ spawnWeightsChanged: true });
    state.spawnMsg = '刷新权重已保存，下一次刷新开始生效。'; state.spawnMsgError = false;
    deps.toast(state.spawnMsg, 'good'); render();
  }

  // ---------------- save & backup ----------------
  function dataHtml(s: SaveState): string {
    const p = s.progress; const rosterCount = Object.keys(p.roster).length; const partnerName = SPECIES_BY_ID[p.partnerId]?.name ?? p.partnerId; const region = regionAt(p.player.x, p.player.y);
    const phaseLabel = p.day.phase === 'night' ? '夜晚' : p.day.phase === 'rested' ? '已休息' : '白天';
    return `<h3>本机存档</h3><div class="save-meta">存储方式：<b>${esc(deps.storageLabel)}</b>　·　存档版本：${s.schemaVersion}<br>最近保存：${esc(dateLabel(s.updatedAt))}　·　自动保存：是（探索/切磋中、切换场景、刷新或关闭页面前）<br>当前进度：${esc(region.name)} · 第 ${p.day.day} 天（${phaseLabel}） · 已捕获 ${rosterCount} 种星灵 · 当前伙伴：${esc(partnerName)} · 胜 ${p.totals.battlesWon} / 负 ${p.totals.battlesLost}<br>数据只在这台设备，不上传、不需要账号。</div>
      <div class="modal-actions"><button class="px-btn small" type="button" id="pcExportSave">导出存档 JSON</button><button class="px-btn small cool" type="button" id="pcImportSave">导入存档 JSON</button><input type="file" id="pcImportSaveFile" accept=".json,application/json" hidden><button class="px-btn small cool" type="button" id="pcRestoreBak">恢复最近一次备份</button></div>
      <div class="form-note" id="pcDataNote"></div>
      <h3>清除数据</h3><p class="small">「清除全部数据」会删除本机的进度、设置、家长题库和备份，不能撤销。通常只需要重新开始旅程（标题页的「重新开始」会保留家长题库与设置）。</p>
      ${state.confirmClear ? `<div class="modal-actions"><span class="pill-tag warn">请再次确认：所有本机数据将被清除</span><button class="px-btn rose" type="button" id="pcConfirmClear">确认清除全部数据</button><button class="px-btn cool" type="button" id="pcCancelClear">取消</button></div>` : `<div class="modal-actions"><button class="px-btn small dark" type="button" id="pcAskClear">清除全部本机数据…</button></div>`}
      <p class="small" style="margin-top:12px">备份文件包含：进度、设置、家长自定义/修改的题库与本地题库包。搬家或换设备时，请由家长导出并妥善保管。</p>`;
  }
  async function importSaveFile(file: File | undefined) {
    if (!file) return; const note = $('#pcDataNote'); try { const text = await readFileText(file); const ok = await deps.importSaveText(text); if (note) { note.textContent = ok ? '存档已导入并保存。' : '导入失败：存档文件格式不正确或内容损坏。'; note.classList.toggle('error', !ok); } if (ok) { deps.toast('存档导入成功。', 'good'); render(); } }
    catch (e) { if (note) { note.textContent = '导入失败：' + (e as Error).message; note.classList.add('error'); } }
  }

  // ---------------- binding ----------------
  function bind() {
    root.querySelector('[data-action="close"]')?.addEventListener('click', () => deps.close());
    root.querySelectorAll<HTMLElement>('[data-tab]').forEach(el => el.addEventListener('click', () => { state.tab = el.dataset.tab as Tab; state.bankMsg = ''; state.bankMsgError = false; state.spawnMsg = ''; state.spawnMsgError = false; render(); }));
    if (state.tab === 'time') {
      $('#pcSaveTime')?.addEventListener('click', onSaveTime); $('#pcResetTime')?.addEventListener('click', onResetTime); return;
    }
    if (state.tab === 'learning') { $('#pcSaveLearning')?.addEventListener('click', () => { void saveLearning(); }); $('#pcResetLearning')?.addEventListener('click', () => { void saveLearning(true); }); return; }
    if (state.tab === 'bank') {
      if (state.editing) {
        $('#pcQForm')?.addEventListener('submit', submitQuestion); $('#qfCancel')?.addEventListener('click', () => { state.editing = null; render(); }); return;
      }
      $('#pcSearchBtn')?.addEventListener('click', filterBank); $('#pcSearch')?.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') { e.preventDefault(); filterBank(); } }); $('#pcCategory')?.addEventListener('change', filterBank);
      $('#pcAddQ')?.addEventListener('click', () => { state.editing = { mode: 'add', draft: defaultDraft() }; state.bankMsg = ''; render(); });
      $('#pcExportQ')?.addEventListener('click', exportBank);
      $('#pcImportQ')?.addEventListener('click', () => ($('#pcImportFile') as HTMLInputElement | null)?.click());
      $('#pcImportFile')?.addEventListener('change', (e) => { const f = (e.target as HTMLInputElement).files?.[0]; void importBankFile(f); });
      root.querySelectorAll<HTMLElement>('[data-action="edit"], [data-action="toggle"], [data-action="delete"], [data-action="restore"]').forEach(btn => btn.addEventListener('click', async () => {
        const id = btn.dataset.id!; const action = btn.dataset.action!; const parent = deps.getSave().parent;
        if (action === 'edit') { openEdit(id); return; }
        if (action === 'toggle') { const q = deps.repo.getById(parent, id); if (q) { deps.repo.update(parent, id, { enabled: !q.enabled }); await deps.saveNow(); state.bankMsg = `「${q.prompt}」已${q.enabled ? '停用' : '启用'}。`; deps.toast(state.bankMsg, 'good'); render(); } return; }
        if (action === 'delete') { if (deps.repo.remove(parent, id)) { await deps.saveNow(); state.bankMsg = '题目已删除' + (id.startsWith('math.builtin') || id.includes('.builtin.') ? '（内置题可在页面下方恢复原题）' : '') + '。'; state.bankMsgError = false; deps.toast('题目已删除。', 'info'); render(); } return; }
        if (action === 'restore') { if (deps.repo.restoreBuiltin(parent, id)) { await deps.saveNow(); state.bankMsg = '已恢复为原始内置题。'; state.bankMsgError = false; deps.toast(state.bankMsg, 'good'); render(); } return; }
      }));
      return;
    }
    if (state.tab === 'spawn') { $('#pcSaveSpawn')?.addEventListener('click', () => { void saveSpawn(); }); $('#pcResetSpawn')?.addEventListener('click', () => { void saveSpawn(true); }); return; }
    if (state.tab === 'data') {
      $('#pcExportSave')?.addEventListener('click', () => { deps.exportSaveFile(); deps.toast('存档 JSON 已导出。', 'good'); });
      $('#pcImportSave')?.addEventListener('click', () => ($('#pcImportSaveFile') as HTMLInputElement | null)?.click());
      $('#pcImportSaveFile')?.addEventListener('change', (e) => { const f = (e.target as HTMLInputElement).files?.[0]; void importSaveFile(f); });
      $('#pcRestoreBak')?.addEventListener('click', async () => { const ok = await deps.restoreBackup(); const note = $('#pcDataNote'); if (note) { note.textContent = ok ? '已恢复最近一次备份。' : '还没有可用的备份存档。'; note.classList.toggle('error', !ok); } if (ok) { deps.toast('已恢复最近一次备份。', 'good'); render(); } });
      $('#pcAskClear')?.addEventListener('click', () => { state.confirmClear = true; render(); });
      $('#pcCancelClear')?.addEventListener('click', () => { state.confirmClear = false; render(); });
      $('#pcConfirmClear')?.addEventListener('click', async () => { state.confirmClear = false; await deps.clearEverything(); });
    }
  }
  render();
}
