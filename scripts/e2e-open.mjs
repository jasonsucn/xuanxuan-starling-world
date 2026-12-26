// V3 acceptance: lightweight wide-landscape exploration + retained V2 learning/battle/exit flows.
// node scripts/e2e-open.mjs http://127.0.0.1:4189/ --offline --report=e2e-v3-prod.json
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv.find((v, i) => i > 1 && /^https?:/.test(v)) || 'http://127.0.0.1:5190/';
const OFFLINE = process.argv.includes('--offline');
const NO_SHOTS = process.argv.includes('--no-shots');
const ONLY = process.argv.find(v => v.startsWith('--only='))?.slice(7);
const REPORT_NAME = process.argv.find(v => v.startsWith('--report='))?.slice(9) || 'e2e-v3-dev.json';
const SHOTS = path.join(ROOT, 'docs/screenshots'), QA = path.join(ROOT, 'docs/qa'); fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(QA, { recursive: true });
function playwright() { for (const p of ['playwright', 'C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright']) { try { return require(p); } catch {} } throw new Error('Existing desktop Playwright dependency is required.'); }
const { chromium } = playwright(); const launch = { headless: true };
if (!fs.existsSync(chromium.executablePath())) { launch.executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f)); if (!launch.executablePath) throw new Error('No installed browser; explicit setup authorization required.'); }
const report = { suite: 'xingya-open-v3', base: BASE, startedAt: new Date().toISOString(), tests: [], errors: [], runtimeErrors: [], screenshots: [], explorationLayouts: [], offline: { requested: OFFLINE, status: 'not-run' } };
const pass = (name, details = {}) => { report.tests.push({ name, ok: true, ...details }); console.log('PASS', name, JSON.stringify(details).slice(0, 500)); };
const state = p => p.evaluate(() => window.__XX__.getState()), save = p => p.evaluate(() => window.__XX__.getSave());
async function boot(p) { await p.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 25000 }); }
async function explore(p) { await p.waitForFunction(() => window.__XX__?.getState().screen === 'explore' && window.__XX__.getState().world, null, { timeout: 15000 }); await p.waitForTimeout(100); }
async function enter(p) { await p.locator('#btnTitlePrimary').click(); await explore(p); }
async function shot(p, name) { if (NO_SHOTS) return null; const file = `open-${name}.png`; await p.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' }); report.screenshots.push(`docs/screenshots/${file}`); return path.join(SHOTS, file); }
async function closeModal(p) { await p.locator('#modal-panel .modal-close').click(); await p.waitForFunction(() => !window.__XX__.getState().modalOpen); }
async function teleport(p, x, y) { assert.equal(await p.evaluate(([x, y]) => window.__XX__.debug.teleport(x, y), [x, y]), true); await p.waitForTimeout(100); }
function calculate(prompt) { const m = prompt.match(/(\d+)\s*([+−×÷\-*])\s*(\d+)/); assert.ok(m, `visible arithmetic prompt: ${prompt}`); const a = +m[1], b = +m[3]; return m[2] === '+' ? a + b : /[−-]/.test(m[2]) ? a - b : /[×*]/.test(m[2]) ? a * b : a / b; }
function combatSnapshot(b) { return { round: b.round, playerHp: b.playerHp, enemyHp: b.enemyHp, cooldowns: b.cooldowns }; }
async function parent(p, from = 'explore') {
  if (from === 'title') await p.locator('#btnTitleParent').click(); else { await p.locator(from === 'battle' ? '#btnBattlePause' : '#btnHudPause').click(); await p.locator('[data-pause="parent"]').click(); }
  const prompt = await p.locator('#gateQuestion').innerText(), answer = calculate(prompt);
  await p.locator('#gateAnswer').fill(String(answer + 1)); await p.locator('#gateGo').click(); assert.match(await p.locator('#gateError').innerText(), /不对/);
  await p.locator('#gateAnswer').fill(String(answer)); await p.locator('#gateGo').click(); await p.locator('#pcDayMinutes').waitFor(); return prompt;
}
async function setMode(p, mode, from = 'battle') { await parent(p, from); await p.locator('[data-tab="learning"]').click(); await p.locator(`input[name="pcMode"][value="${mode}"]`).check(); await p.locator('#pcSaveLearning').click(); await p.waitForFunction(m => window.__XX__.getSave().settings.mode === m, mode); await closeModal(p); }
async function answerQuiz(p, wrong = false) {
  await p.locator('#quizPrompt').waitFor(); const prompt = await p.locator('#quizPrompt').innerText();
  const before = (await state(p)).battle; assert.ok(before.quiz, 'quiz state available');
  assert.equal(prompt.trim(), before.quiz.prompt.trim(), 'DOM prompt matches quiz state');
  const opts = await p.locator('[data-quiz-option]').allTextContents(); assert.deepEqual(opts.map(t => t.trim()), before.quiz.options.map(t => t.trim()));
  const index = before.quiz.answer; assert.ok(index >= 0 && index < opts.length);
  if (wrong) { const bad = (index + 1) % opts.length; await p.locator(`[data-quiz-option="${bad}"]`).click(); assert.match(await p.locator('#quizFeedback').innerText(), /再想一想/); assert.deepEqual(combatSnapshot((await state(p)).battle), combatSnapshot(before)); }
  await p.locator(`[data-quiz-option="${index}"]`).click();
  await p.waitForFunction(() => { const b = window.__XX__.getState().battle; return b && !b.busy && !/quiz/.test(b.uiPhase); }, null, { timeout: 25000 });
  return { prompt, answer: index, before: combatSnapshot(before), after: combatSnapshot((await state(p)).battle) };
}
async function useSkill(p, index) {
  const before = (await state(p)).battle; await p.locator(`[data-bs-skill="${index}"]`).click();
  const next = (await state(p)).battle; if (/quiz/.test(next.uiPhase)) await answerQuiz(p);
  else await p.waitForFunction(() => !window.__XX__.getState().battle?.busy, null, { timeout: 20000 });
  await p.waitForFunction(() => { const b = window.__XX__.getState().battle; return b && !b.busy; }); return { before, after: (await state(p)).battle };
}
async function finish(p, lose = false) {
  for (let i = 0; i < 70; i++) {
    const b = (await state(p)).battle;
    if (b.outcome) { await p.locator('.battle-result').waitFor(); return b; }
    if (b.uiPhase === 'invite-intro') { await p.locator('#btnInvite').click(); await answerQuiz(p, true); continue; }
    if (/quiz/.test(b.uiPhase)) { await answerQuiz(p); continue; }
    const usable = await p.locator('.skill-btn:not(:disabled)').evaluateAll(a => a.map(b => ({ index: Number(b.dataset.bsSkill), attack: b.dataset.skillType === 'attack' })));
    assert.ok(usable.length); const skill = lose ? usable.find(b => !b.attack) || usable[0] : usable.find(b => b.index === 1 && b.attack) || usable.find(b => b.attack) || usable[0]; await useSkill(p, skill.index);
  }
  throw new Error('battle exceeded 70 commands');
}
async function meet(p, species = 'lulu', level = 1) {
  await p.evaluate(() => window.__XX__.debug.clearSpawns()); const sp = await p.evaluate(([id, lv]) => window.__XX__.debug.spawn(id, lv), [species, level]); assert.ok(sp);
  assert.equal(await p.evaluate(id => window.__XX__.debug.goToSpawn(id), sp.id), true); await p.locator('#exploreCta').click(); await p.locator('.skill-btn').first().waitFor(); await p.waitForTimeout(150); return sp;
}
async function leave(p) { await p.locator('#btnBattlePause').click(); await p.locator('[data-pause="leave-battle"]').click(); await explore(p); }
async function worldClick(p, x, y, touch = false) {
  const d = await p.evaluate(() => window.__XX__.debug.worldDiagnostics()); const c = await p.locator('canvas').boundingBox(); const logical = await p.locator('canvas').evaluate(el => ({ w: el.width, h: el.height }));
  const px = c.x + (x - d.camera.x) * d.camera.zoom * c.width / logical.w, py = c.y + (y - d.camera.y) * d.camera.zoom * c.height / logical.h;
  assert.ok(px >= c.x && px <= c.x + c.width && py >= c.y && py <= c.y + c.height, `world click offscreen ${JSON.stringify({ x, y, px, py, c, d })}`);
  if (touch) await p.touchscreen.tap(px, py); else await p.mouse.click(px, py);
  await p.waitForTimeout(80);
}
async function waitWalk(p, timeout = 20000) { await p.waitForFunction(() => { const n = window.__XX__.debug.worldDiagnostics()?.navigation; return n && n.waypoints.length === 0; }, null, { timeout }); await p.waitForTimeout(400); }
async function targets(p, selectors, name) {
  const data = [];
  for (const sel of selectors) for (const el of await p.locator(sel).all()) { if (!await el.isVisible()) continue; await el.scrollIntoViewIfNeeded(); const r = await el.boundingBox(); const width = await p.evaluate(() => innerWidth); assert.ok(r.width >= 43.5 && r.height >= 43.5, `${name} target <44 ${sel} ${JSON.stringify(r)}`); assert.ok(r.x >= -1 && r.x + r.width <= width + 1, `${name} target horizontal overflow ${sel}`); data.push({ sel, width: r.width, height: r.height }); }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true); return data;
}
async function actorsClear(p, name, battle = true) {
  await p.waitForTimeout(180);
  const info = await p.evaluate(isBattle => {
    const canvas = document.querySelector('canvas'), r = canvas.getBoundingClientRect();
    const actors = isBattle ? window.__XX__.debug.battleDiagnostics() : window.__XX__.debug.worldDiagnostics().actors;
    const selectors = isBattle ? ['#battle-panel', '#hud-battle .battle-card', '#btnBattlePause'] : ['#hud-explore .world-card', '#partnerChip', '#btnHudPause', '#btnHudSound', '#exploreCta', '#btnCodex', '#btnSpirit', '#btnGoHome', '#toast-root'];
    const ui = selectors.flatMap(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const b = e.getBoundingClientRect(); return { sel, x: b.x, y: b.y, width: b.width, height: b.height }; }));
    return { canvas: { x: r.x, y: r.y, width: r.width, height: r.height }, actors: Object.fromEntries(Object.entries(actors).map(([k, b]) => [k, { x: r.x + b.x * r.width / canvas.width, y: r.y + b.y * r.height / canvas.height, width: b.width * r.width / canvas.width, height: b.height * r.height / canvas.height }])), ui, aspectError: Math.abs(canvas.width / canvas.height - r.width / r.height) };
  }, battle);
  assert.ok(info.aspectError < .02, `${name}: pixel art stretched`);
  for (const [id, a] of Object.entries(info.actors)) {
    const c = info.canvas; assert.ok(a.x >= c.x - 1 && a.y >= c.y - 1 && a.x + a.width <= c.x + c.width + 1 && a.y + a.height <= c.y + c.height + 1, `${name}: ${id} clipped ${JSON.stringify(info)}`);
    for (const b of info.ui) assert.equal(a.x < b.x + b.width - 1 && a.x + a.width > b.x + 1 && a.y < b.y + b.height - 1 && a.y + a.height > b.y + 1, false, `${name}: ${id} overlaps ${b.sel}: ${JSON.stringify(info)}`);
  }
  pass(name, info); return info;
}
async function explorationLayout(p, name, requireMoveHint = false) {
  const metrics = await p.evaluate(() => {
    const rect = el => { const r = el.getBoundingClientRect ? el.getBoundingClientRect() : el; return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
    const top = rect(document.getElementById('hud-explore')), bottom = rect(document.getElementById('deck')), map = rect(document.getElementById('viewport')), canvas = document.querySelector('canvas'), c = rect(canvas);
    const labels = ['#locName', '#dayPhaseText', '#dayNumber', '#dayTimer', '#partnerName', '#partnerMeta', '#exploreCtaLabel', '#btnCodex > span:last-child', '#btnSpirit > span:last-child', '#btnGoHome > span:last-child', '#exploreHint'].map(selector => {
      const el = document.querySelector(selector), box = rect(el), r = document.createRange(); r.selectNodeContents(el);
      return { selector, text: el.textContent, visible: !!el.getClientRects().length, box, fontSize: getComputedStyle(el).fontSize, lines: [...r.getClientRects()].map(rect) };
    });
    const targets = ['#exploreCta', '#btnCodex', '#btnSpirit', '#btnGoHome', '#btnHudSound', '#btnHudPause'].map(selector => ({ selector, ...rect(document.querySelector(selector)) }));
    const toast = document.querySelector('#toast-root');
    return { viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio }, compact: matchMedia('(orientation: landscape) and (max-width: 1050px), (orientation: landscape) and (min-aspect-ratio: 19/10)').matches,
      top, bottom, map, canvas: { ...c, logicalWidth: canvas.width, logicalHeight: canvas.height }, mapPercent: Math.round(map.height / innerHeight * 10000) / 100,
      labels, targets, toast: toast.children.length ? rect(toast) : null, documentWidth: document.documentElement.scrollWidth };
  });
  const { top, bottom, map, canvas, compact, viewport } = metrics;
  assert.ok(Math.abs(canvas.x - map.x) < 1 && Math.abs(canvas.y - map.y) < 1 && Math.abs(canvas.width - map.width) < 1 && Math.abs(canvas.height - map.height) < 1, `${name}: canvas must fill the real map track without black edges`);
  assert.ok(Math.abs(map.y - top.bottom) < 1 && Math.abs(map.bottom - bottom.y) < 1 && Math.abs(bottom.bottom - viewport.height) < 1, `${name}: toolbar/map tracks have gaps or extend offscreen`);
  assert.ok(Math.abs(canvas.logicalWidth / canvas.logicalHeight - canvas.width / canvas.height) < 0.02, `${name}: canvas aspect ratio changed pixel art`);
  if (compact) { assert.ok(top.height <= 54 && bottom.height <= 66, `${name}: landscape toolbars too thick`); assert.ok(metrics.mapPercent >= 72, `${name}: landscape map below 72%: ${metrics.mapPercent}%`); }
  else if (viewport.width > viewport.height) { assert.equal(top.height, 84, 'ordinary desktop header must stay unchanged'); assert.equal(bottom.height, 112, 'ordinary desktop footer must stay unchanged'); }
  for (const target of metrics.targets) {
    assert.ok(target.width >= 43.5 && target.height >= 43.5, `${name}: target below 44px ${target.selector}`);
    assert.ok(target.x >= -1 && target.right <= viewport.width + 1 && target.y >= -1 && target.bottom <= viewport.height + 1, `${name}: control outside viewport ${target.selector}`);
    if (metrics.toast) { const t = metrics.toast; assert.equal(target.x < t.right - 1 && target.right > t.x + 1 && target.y < t.bottom - 1 && target.bottom > t.y + 1, false, `${name}: transient toast covers ${target.selector}`); }
  }
  for (const label of metrics.labels) {
    if (!compact && !label.visible) continue;
    assert.equal(label.visible, true, `${name}: required compact information missing: ${label.selector}`);
    for (const line of label.lines) assert.ok(line.x >= label.box.x - 2 && line.right <= label.box.right + 2 && line.y >= label.box.y - 2 && line.bottom <= label.box.bottom + 2 && line.x >= -1 && line.right <= viewport.width + 1, `${name}: clipped toolbar text ${JSON.stringify(label)}`);
  }
  if (requireMoveHint) assert.match(metrics.labels.find(l => l.selector === '#exploreHint').text, /点击地图|轻触地面/);
  assert.ok(metrics.documentWidth <= viewport.width + 1, `${name}: horizontal page overflow`);
  report.explorationLayouts.push({ name, ...metrics }); pass(`${name}: exploration toolbar/map geometry`, { top: top.height, bottom: bottom.height, map: map.height, mapPercent: metrics.mapPercent, dpr: viewport.dpr, logicalCanvas: [canvas.logicalWidth, canvas.logicalHeight], cssCanvas: [canvas.width, canvas.height] });
  return metrics;
}
function watch(p, errors) { p.on('pageerror', e => errors.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); }); p.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) errors.push(`requestfailed ${r.url()} ${r.failure()?.errorText}`); }); }
const browser = await chromium.launch(launch);
async function suite(name, viewport, fn) {
  if (ONLY && name !== ONLY) return;
  const { deviceScaleFactor = 1, ...size } = viewport;
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor, hasTouch: true, isMobile: size.width < 1100 }); const p = await ctx.newPage(), errors = []; watch(p, errors);
  try { await p.goto(BASE, { waitUntil: 'load' }); await boot(p); await fn(p, ctx); assert.deepEqual(errors, []); pass(`${name}: zero runtime/console/HTTP/request errors`); }
  catch (e) { report.errors.push({ suite: name, error: e.stack || String(e) }); console.error('FAIL', name, e); try { await shot(p, `v3-fail-${name}`); } catch {} }
  finally { report.runtimeErrors.push(...errors.map(message => ({ suite: name, message }))); await ctx.close(); }
}
async function homeHint(p, label) {
  const hint = await p.locator('#exploreHint').evaluate(el => {
    const range = document.createRange(); range.selectNodeContents(el);
    const box = el.getBoundingClientRect(), lines = [...range.getClientRects()];
    return { text: el.textContent, lines: lines.length, width: box.width, textWidth: lines[0]?.width, fits: lines.every(r => r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= 0 && r.right <= innerWidth) };
  });
  assert.equal(hint.text, '按空格 / E 或点大按钮'); assert.equal(hint.lines, 1); assert.equal(hint.fits, true);
  pass(`${label}: home hint is one readable unclipped line`, hint);
}
try {
  await suite('home-v4', { width: 906, height: 405, deviceScaleFactor: 2 }, async p => {
    await enter(p);
    await teleport(p, 1232, 844); await worldClick(p, 1424, 844);
    assert.ok((await p.evaluate(() => window.__XX__.debug.worldDiagnostics())).navigation.waypoints.length);
    const before = (await save(p)).progress;
    const start = Date.now(); await p.locator('#btnGoHome').click();
    await p.waitForFunction(() => window.__XX__.getState().world.near?.kind === 'home', null, { timeout: 1000 });
    const home = (await state(p)).world;
    assert.ok(Math.hypot(home.x - 1140, home.y - 816) <= 46); assert.equal(home.dir, 'down'); assert.equal(home.moving, false);
    assert.equal((await state(p)).modalOpen, false); assert.match(await p.locator('#toast-root').innerText(), /到家啦/);
    await p.waitForTimeout(550);
    const diag = await p.evaluate(() => window.__XX__.debug.worldDiagnostics());
    assert.deepEqual(diag.navigation, { destination: null, waypoints: [] }); assert.deepEqual(diag.player, { x: home.x, y: home.y });
    const after = (await save(p)).progress;
    for (const key of ['day', 'totals', 'roster', 'partnerId']) assert.deepEqual(after[key], before[key]);
    assert.equal(after.player.x, home.x); assert.equal(after.player.y, home.y);
    pass('home v4 daytime: immediate safe arrival cancels route, faces down, saves position and preserves progression', { arrival: diag.player, elapsed: Date.now() - start });
    await homeHint(p, '906x405-dpr2 day');
    await shot(p, '906x405-dpr2-home-v4');
    await p.reload({ waitUntil: 'load' }); await boot(p);
    assert.equal((await save(p)).progress.player.x, home.x); assert.equal((await save(p)).progress.player.y, home.y);
    await enter(p); pass('home v4 arrival coordinates persist across reload');
    await teleport(p, 1424, 844); await p.evaluate(() => window.__XX__.debug.setDayRemaining(0));
    await p.waitForFunction(() => window.__XX__.getState().day.phase === 'night');
    const nightBefore = (await save(p)).progress;
    await p.locator('#btnGoHome').click(); await p.locator('[data-action="confirm-rest"]').waitFor();
    assert.equal((await state(p)).world.near.kind, 'home');
    assert.equal(await p.locator('[data-action="close"]').last().isVisible(), true);
    await shot(p, '906x405-dpr2-home-night-confirm-v4');
    await p.locator('#modal-panel [data-action="close"]').last().click();
    await p.waitForTimeout(550); assert.equal((await state(p)).modalOpen, false);
    assert.match(await p.locator('#exploreCta').innerText(), /回家休息/);
    assert.equal((await state(p)).world.x, home.x); assert.equal((await state(p)).world.y, home.y);
    const nightAfter = (await save(p)).progress;
    for (const key of ['day', 'totals', 'roster', 'partnerId']) assert.deepEqual(nightAfter[key], nightBefore[key]);
    await homeHint(p, '906x405-dpr2 night after cancel');
    await shot(p, '906x405-dpr2-home-night-after-cancel-v4');
    pass('home v4 night: arrives then confirms; cancel keeps night CTA and unchanged progression at home');
    await p.locator('#btnGoHome').click(); await p.locator('[data-action="confirm-rest"]').click();
    await p.locator('#rest-overlay').waitFor(); await p.waitForTimeout(1700);
    assert.equal((await save(p)).progress.day.phase, 'rested'); assert.match(await p.locator('#restTitle').innerText(), /晚安/);
    pass('home v4 night: repeated home after cancel can confirm existing goodnight flow');
  });
  for (const viewport of [{ width: 906, height: 405, deviceScaleFactor: 2 }, { width: 1812, height: 810 }, { width: 1446, height: 791 }, { width: 1440, height: 810 }, { width: 1366, height: 768 }, { width: 844, height: 390 }, { width: 932, height: 430 }, { width: 915, height: 412 }, { width: 390, height: 844 }, { width: 360, height: 740 }]) {
    await suite('home-hint-v4', viewport, async p => {
      const label = `${viewport.width}x${viewport.height}${viewport.deviceScaleFactor === 2 ? '-dpr2' : ''}`;
      await enter(p); await p.locator('#btnGoHome').click(); await p.waitForTimeout(200);
      await homeHint(p, label); await explorationLayout(p, `${label} home hint`);
      if (['844x390', '390x844'].includes(label)) await shot(p, `${label}-home-v4`);
    });
  }
  await suite('quiz-mix-v5', { width: 1446, height: 791 }, async p => {
    const catalog = await p.evaluate(() => window.__XX__.getCatalog());
    assert.equal(catalog.length, 10, 'catalog must contain 10 star spirits');
    assert.ok(catalog.some(s => s.id === 'windbell-sparrow'), 'windbell sparrow must be a wild star spirit');
    await parent(p, 'title'); await p.locator('[data-tab="learning"]').click();
    await p.locator('input[name="pcMode"][value="strict"]').check(); await p.locator('#pcSaveLearning').click(); await closeModal(p);
    await enter(p); await meet(p, 'lulu', 1);
    await p.evaluate(() => window.__XX__.debug.setQuizRngSeed('v5-bank-mix'));
    let bankShotTaken = false;
    for (let i = 0; i < 40; i++) {
      await p.locator('[data-bs-skill="0"]').click(); await p.locator('#quizPrompt').waitFor();
      const b = (await state(p)).battle; assert.equal(b.round, 1, 'canceling a quiz must not consume a round');
      if (!bankShotTaken && b.quiz.quizSource === 'bank' && b.quiz.category !== 'math') { await shot(p, 'v5-quiz-bank'); bankShotTaken = true; }
      await p.locator('#quizCancel').click();
    }
    const hist = (await state(p)).battle.quizHistory;
    assert.ok(hist.some(h => h.quizSource === 'bank'), 'bank questions must appear');
    assert.ok(hist.some(h => h.quizSource === 'generated'), 'generated questions must appear');
    assert.ok(hist.some(h => h.category === 'language' || h.category === 'life'), 'non-arithmetic categories must appear');
    assert.ok(hist.every(h => h.operator !== 'mul' && h.operator !== 'div' && !/[×÷]/.test(h.prompt)), 'disabled operators must not appear');
    assert.ok(bankShotTaken, 'captured a bank language/life quiz screenshot');
    pass('battle quizzes mix enabled question bank (including language/life) with generated arithmetic', { total: hist.length, bank: hist.filter(h => h.quizSource === 'bank').length, generated: hist.filter(h => h.quizSource === 'generated').length, categories: [...new Set(hist.map(h => h.category))] });
    await leave(p);
    await parent(p, 'explore'); await p.locator('[data-tab="learning"]').click();
    await p.locator('#pcMathMax').selectOption('20'); await p.locator('#pcOp-mul').check(); await p.locator('#pcOp-div').check(); await p.locator('#pcSaveLearning').click(); await closeModal(p);
    await meet(p, 'lulu', 1); await p.evaluate(() => window.__XX__.debug.setQuizRngSeed('v5-mul-div'));
    let mulShotTaken = false, mulSeen = false;
    for (let i = 0; i < 60; i++) {
      await p.locator('[data-bs-skill="0"]').click(); await p.locator('#quizPrompt').waitFor();
      const b = (await state(p)).battle;
      if (b.quiz.operator === 'mul' || b.quiz.operator === 'div') { mulSeen = true; if (!mulShotTaken) { await shot(p, 'v5-quiz-mul'); mulShotTaken = true; } }
      await p.locator('#quizCancel').click(); if (mulSeen && i >= 20) break;
    }
    assert.ok(mulSeen, 'mul/div switches must produce × or ÷ generated questions');
    const hist2 = (await state(p)).battle.quizHistory;
    for (const h of hist2) if (h.category === 'math') assert.ok(Math.max(...(h.prompt.match(/\d+/g) ?? []).map(Number)) <= 20, `mathMax=20 bound: ${h.prompt}`);
    pass('parent mul/div and mathMax options govern battle questions', { total: hist2.length, mulDiv: hist2.filter(h => h.operator === 'mul' || h.operator === 'div').length });
    await leave(p);
    await parent(p, 'explore'); await p.locator('[data-tab="bank"]').click();
    const langRow = p.locator('.q-item').filter({ hasText: 'lang.builtin.01' }); await langRow.locator('[data-action="toggle"]').click();
    await p.waitForFunction(() => /停用/.test(document.querySelector('#pcBankMsg')?.textContent ?? '')); await closeModal(p);
    await meet(p, 'lulu', 1); await p.evaluate(() => window.__XX__.debug.setQuizRngSeed('v5-disabled'));
    for (let i = 0; i < 30; i++) { await p.locator('[data-bs-skill="0"]').click(); await p.locator('#quizPrompt').waitFor(); await p.locator('#quizCancel').click(); }
    assert.equal((await state(p)).battle.quizHistory.some(h => h.id === 'lang.builtin.01'), false, 'disabled bank question must not be drawn');
    pass('disabled bank questions are excluded from battle draws');
  });
  await suite('spawn-weights-v7', { width: 1446, height: 791 }, async p => {
    await parent(p, 'title'); await p.locator('[data-tab="spawn"]').click();
    const speciesInputs = p.locator('[id^="pcSw-"]:not([id^="pcSwZone-"])');
    assert.equal(await speciesInputs.count(), 9, 'nine wild species weight inputs');
    assert.equal(await p.locator('[id^="pcSwZone-"]').count(), 3, 'three zone weight inputs');
    assert.equal(await p.locator('[data-prob]').count(), 9, 'computed probabilities shown for every wild species');
    for (const id of await speciesInputs.evaluateAll(els => els.map(e => e.id.replace('pcSw-', '')))) await p.locator(`#pcSw-${id}`).fill('0');
    await p.locator('#pcSw-stardeer').fill('100');
    await p.locator('#pcSwZone-meadow').fill('0'); await p.locator('#pcSwZone-lakeside').fill('0'); await p.locator('#pcSwZone-forest').fill('1');
    await p.locator('#pcSaveSpawn').click(); await p.waitForFunction(() => window.__XX__.getSave().parent.spawnWeights?.species?.stardeer === 100);
    await p.waitForFunction(() => /已保存/.test(document.querySelector('#pcSpawnMsg')?.textContent ?? ''));
    await p.locator('#modal-panel').evaluate(el => { el.scrollTop = 0; }); await shot(p, 'v7-spawn-weights'); await closeModal(p);
    await enter(p);
    const picks = await p.evaluate(() => Array.from({ length: 30 }, () => [window.__XX__.debug.pickZone(), window.__XX__.debug.pickSpecies('forest')]));
    assert.ok(picks.every(([z, s]) => z === 'forest' && s === 'stardeer'), 'parent weights must steer live spawner');
    pass('parent spawn-weight overrides apply to live spawner', { catalog: (await p.evaluate(() => window.__XX__.getCatalog())).length, picks: picks.length });
    await parent(p, 'explore'); await p.locator('[data-tab="spawn"]').click();
    await p.locator('#pcResetSpawn').click(); await p.waitForFunction(() => !window.__XX__.getSave().parent.spawnWeights || Object.keys(window.__XX__.getSave().parent.spawnWeights.species).length === 0);
    await closeModal(p);
    const resetPicks = await p.evaluate(() => Array.from({ length: 30 }, () => window.__XX__.debug.pickSpecies('forest')));
    assert.ok(resetPicks.some(s => s !== 'stardeer'), 'default weights restore species variety');
    pass('restoring default spawn weights restores variety');
  });
  await suite('parent-learning', { width: 1446, height: 791 }, async p => {
    for (const viewport of [{ width: 1446, height: 791 }, { width: 390, height: 844 }]) {
      const label = `${viewport.width}x${viewport.height}`; await p.setViewportSize(viewport); await p.waitForTimeout(200);
      await parent(p, 'title'); await p.locator('[data-tab="learning"]').click();
      const modes = p.locator('fieldset.field-row').filter({ has: p.locator('input[name="pcMode"]') }); await modes.scrollIntoViewIfNeeded();
      const metrics = await modes.evaluate(field => {
        const f = field.getBoundingClientRect();
        return { display: getComputedStyle(field).display, field: { left: f.left, right: f.right }, labels: [...field.querySelectorAll('.mode-setting')].map(el => {
          const r = el.getBoundingClientRect(), radio = el.querySelector('input').getBoundingClientRect(), text = el.querySelector('.mode-setting-text'), range = document.createRange(); range.selectNodeContents(text);
          return { text: text.textContent, top: r.top, bottom: r.bottom, left: r.left, right: r.right, radioRight: radio.right, textLeft: text.getBoundingClientRect().left, lines: [...range.getClientRects()].map(l => ({ left: l.left, right: l.right })) };
        }) };
      });
      assert.equal(metrics.display, 'block'); assert.equal(metrics.labels.length, 3);
      metrics.labels.forEach((m, i) => { assert.ok(m.left >= metrics.field.left + 12 && m.right <= metrics.field.right - 12); assert.ok(m.textLeft >= m.radioRight + 7); if (i) assert.ok(m.top >= metrics.labels[i - 1].bottom + 9); for (const line of m.lines) assert.ok(line.left >= m.textLeft - 1 && line.right <= metrics.field.right - 12, `mode text must retain fieldset padding: ${JSON.stringify(metrics)}`); });
      assert.equal(await p.locator('#modal-panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      await shot(p, `v2-parent-learning-${label}`); pass(`${label}: parent modes form a padded vertical list with aligned wrapping and no horizontal overflow`, metrics);
      await p.locator('input[name="pcMode"][value="strict"]').check();
      const oldSaveButton = await p.locator('#pcSaveLearning').elementHandle(); await p.locator('#pcSaveLearning').click(); await p.waitForFunction(el => !el.isConnected, oldSaveButton); await oldSaveButton.dispose(); assert.equal((await save(p)).settings.mode, 'strict');
      await targets(p, ['#pcSaveLearning', '#pcResetLearning'], 'parent learning save/reset'); const oldResetButton = await p.locator('#pcResetLearning').elementHandle(); await p.locator('#pcResetLearning').click(); await p.waitForFunction(el => !el.isConnected, oldResetButton); await oldResetButton.dispose(); assert.equal((await save(p)).settings.mode, 'energy'); assert.equal((await save(p)).settings.mathMax, 10); await closeModal(p); pass(`${label}: parent settings save/reset remain reachable and functional`);
    }
  });
  await suite('full-flow', { width: 1446, height: 791 }, async (p, ctx) => {
    assert.equal((await save(p)).schemaVersion, 3); await shot(p, 'v2-title');
    const gates = new Set(); for (let i = 0; i < 4; i++) { gates.add(await parent(p, 'title')); await closeModal(p); } assert.ok(gates.size >= 2); pass('random parent gate changes, computes dynamic answers and gently retries', { prompts: [...gates] });
    await parent(p, 'title'); assert.equal(await p.locator('#pcDayMinutes').inputValue(), '5'); assert.deepEqual(await p.locator('#pcDayMinutes option').evaluateAll(a => a.map(b => b.value)), ['1', '2', '3', '5', '10', '15', '20', '30']);
    await p.locator('[data-tab="learning"]').click(); assert.equal(await p.locator('#pcMathMax').inputValue(), '10'); assert.equal(await p.locator('#pcOp-add').isChecked(), true); assert.equal(await p.locator('#pcOp-sub').isChecked(), true); assert.equal(await p.locator('input[name="pcMode"][value="energy"]').isChecked(), true);
    await p.locator('#pcMathMax').selectOption('20'); await p.locator('#pcOp-mul').check(); await p.locator('input[value="strict"][name="pcMode"]').check(); await p.locator('#pcSaveLearning').click(); assert.equal((await save(p)).settings.mode, 'strict'); assert.equal((await save(p)).settings.mathMax, 20);
    await p.locator('#pcResetLearning').click(); await p.waitForFunction(() => window.__XX__.getSave().settings.mode === 'energy'); await shot(p, 'v2-parent-learning'); await closeModal(p); pass('learning settings persist and reset defaults without changing time settings');
    await enter(p); assert.equal(await p.locator('#dpad, .dp-btn').count(), 0); assert.ok((await state(p)).world.spawnCount >= 3); await actorsClear(p, 'exploration separates all HUD and controls from actual sprites', false); await shot(p, 'v2-explore');
    await targets(p, ['#exploreCta', '#btnCodex', '#btnSpirit', '#btnGoHome', '#btnHudPause', '#btnHudSound'], 'explore');
    await worldClick(p, 1360, 844); await waitWalk(p); assert.ok(Math.abs((await state(p)).world.x - 1360) < 2); const stop = (await state(p)).world; await p.waitForTimeout(400); assert.equal((await state(p)).world.x, stop.x); pass('real map click automatically walks a long distance to exact destination then idles');
    await worldClick(p, 1170, 844); await p.waitForTimeout(250); await worldClick(p, 1424, 844); await waitWalk(p); assert.ok(Math.abs((await state(p)).world.x - 1424) < 2); pass('new click immediately reroutes automatic movement');
    await teleport(p, 1232, 844); await worldClick(p, 1400, 844); await p.waitForTimeout(200); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(300); await p.keyboard.up('ArrowLeft'); assert.equal((await p.evaluate(() => window.__XX__.debug.worldDiagnostics())).navigation.waypoints.length, 0); pass('desktop keyboard remains available and cancels the automatic route');
    const grid = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/pixel/open/open-world-collision.json'), 'utf8'));
    function openNearest(x, y) { let best, distance = Infinity; for (let ty = 0; ty < grid.rows; ty++) for (let tx = 0; tx < grid.cols; tx++) { if (grid.blocked[ty][tx] !== '0') continue; const p = { x: tx * 32 + 16, y: ty * 32 + 16 }; const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < distance) { distance = d; best = p; } } return best; }
    const shore = openNearest(60, 232), opposite = openNearest(470, 232); await teleport(p, shore.x, shore.y); await worldClick(p, opposite.x, opposite.y); const route = await p.evaluate(() => window.__XX__.debug.worldDiagnostics().navigation); assert.ok(route.waypoints.length > 1, 'lake crossing must route around water');
    for (let guard = 0; guard < 90; guard++) { const d = await p.evaluate(() => window.__XX__.debug.worldDiagnostics()); const tx = Math.floor(d.player.x / 32), ty = Math.floor(d.player.y / 32); assert.equal(grid.blocked[ty][tx], '0', 'automatic walking never crosses a blocked tile'); if (!d.navigation.waypoints.length) break; await p.waitForTimeout(100); }
    await waitWalk(p); assert.ok(Math.hypot((await state(p)).world.x - opposite.x, (await state(p)).world.y - opposite.y) < 2);
    await worldClick(p, 258, 232); const snapped = await p.evaluate(() => window.__XX__.debug.worldDiagnostics().navigation.destination); assert.ok(snapped); assert.equal(grid.blocked[Math.floor(snapped.y / 32)][Math.floor(snapped.x / 32)], '0'); assert.ok(Math.hypot(snapped.x - 258, snapped.y - 232) > 60); await waitWalk(p); pass('lake crossing uses a safe detour; clicks in water snap to nearest reachable land');
    await teleport(p, 1424, 844);
    await worldClick(p, 1437, 716); await waitWalk(p); assert.ok(Math.abs((await state(p)).world.x - 1437) < 2); assert.ok((await state(p)).world.y >= 800); assert.equal((await state(p)).world.near.kind, 'building'); pass('building click safely routes to the clinic door instead of through its footprint');
    await p.locator('#exploreCta').click(); assert.match(await p.locator('#toast-root').innerText(), /小医馆以后/); await teleport(p, 1301, 816); await p.locator('#exploreCta').click(); assert.match(await p.locator('#toast-root').innerText(), /装修/); pass('clinic and shop placeholder interactions remain intact');
    await teleport(p, 1232, 844); await worldClick(p, 1400, 844); await p.waitForTimeout(200); await p.locator('#btnCodex').click(); const locked = (await state(p)).world; await p.waitForTimeout(700); assert.equal((await state(p)).world.x, locked.x); assert.equal(await p.locator('.codex-card.locked').count(), 9); assert.match(await p.locator('.codex-card.locked').first().innerText(), /？？？/); await closeModal(p); await p.waitForTimeout(500); assert.equal((await state(p)).world.x, locked.x); pass('modal cancels path, locks movement and preserves silhouette codex');
    const sp = await meet(p); await actorsClear(p, '1446x791 command: all three actors fully visible'); await shot(p, '1446x791-battle');
    const base = await useSkill(p, 0); assert.equal(base.after.uiPhase, 'command'); assert.ok(base.after.round > base.before.round); pass('energy basic attack is genuinely quiz-free and executes a normal HP round');
    const before = (await state(p)).battle; await p.locator('[data-bs-skill="1"]').click(); assert.equal((await state(p)).battle.uiPhase, 'skill-quiz'); assert.deepEqual(combatSnapshot((await state(p)).battle), combatSnapshot(before)); await actorsClear(p, '1446x791 quiz: all three actors fully visible'); await targets(p, ['[data-quiz-option]', '#quizRead'], 'quiz'); await shot(p, '1446x791-quiz');
    const answer = await answerQuiz(p, true); assert.ok((await state(p)).battle.round > before.round); assert.equal(await p.locator('[data-bs-skill="1"]').isDisabled(), true); await actorsClear(p, '1446x791 cooldown: all three actors fully visible'); await shot(p, '1446x791-cooldown'); pass('energy enhanced requires quiz; wrong never changes HP/round/cooldown; correct resumes exactly one round', answer);
    const preInviteSave = await save(p); while ((await state(p)).battle.phase === 'command') { const ready = await p.locator('[data-bs-skill="1"]').isEnabled(); await useSkill(p, ready ? 1 : 0); }
    assert.equal((await state(p)).battle.uiPhase, 'invite-intro'); assert.equal((await save(p)).progress.roster.lulu, undefined); assert.equal((await save(p)).progress.totals.battlesWon, preInviteSave.progress.totals.battlesWon);
    await p.locator('#btnInvite').click(); await shot(p, 'v2-invite-quiz'); await answerQuiz(p, true); assert.ok((await save(p)).progress.roster.lulu); await p.locator('.battle-result').waitFor(); await actorsClear(p, '1446x791 result: all three actors fully visible'); await shot(p, '1446x791-result'); pass('invitation question gates capture, XP, win totals and codex unlock in every mode');
    await p.locator('[data-br-action="set-partner"]').click(); await p.locator('[data-br-action="back-explore"]').click(); await explore(p); assert.equal((await p.evaluate(() => window.__XX__.debug.worldDiagnostics())).partner.texture, 'luluWorld'); assert.ok(!(await p.evaluate(() => window.__XX__.debug.listSpawns())).some(v => v.id === sp.id));
    await p.locator('#btnCodex').click(); const unlocked = p.locator('.codex-card[data-species="lulu"]'); assert.match(await unlocked.innerText(), /水珠弹/); assert.equal(await unlocked.locator('[data-skill-type="defense"]').count() >= 1, true); await closeModal(p); pass('capture unlocks full codex and changes the actual follower sprite');
    await meet(p, 'lulu', 1); const colors = await p.locator('.skill-btn').evaluateAll(a => a.map(b => ({ type: b.dataset.skillType, color: getComputedStyle(b).borderLeftColor }))); assert.notEqual(colors.find(v => v.type === 'attack').color, colors.find(v => v.type === 'defense').color); await shot(p, 'v2-defense-colors'); await leave(p);
    await p.locator('#btnSpirit').click(); await p.locator('[data-set-partner="yaya"]').click(); await closeModal(p); await meet(p, 'lulu', 1);
    await setMode(p, 'strict'); const strictBefore = combatSnapshot((await state(p)).battle); await p.locator('[data-bs-skill="0"]').click(); assert.equal((await state(p)).battle.uiPhase, 'skill-quiz'); assert.deepEqual(combatSnapshot((await state(p)).battle), strictBefore); await answerQuiz(p, true); pass('strict mode gates even basic skills and retains gentle wrong-answer retries');
    await setMode(p, 'relaxed'); const relaxed = await useSkill(p, 3); assert.equal(relaxed.after.uiPhase, 'command'); assert.ok(relaxed.after.round > relaxed.before.round); assert.equal(await p.locator('#quizPrompt').count(), 0); await finish(p); assert.equal((await state(p)).battle.outcome.type, 'won'); pass('relaxed skills are quiz-free while victory still requires an invitation question');
    await p.locator('[data-br-action="back-explore"]').click(); await explore(p);
    for (const [species, kind] of [['lingling-rabbit', 'buff'], ['starlamp-owl', 'debuff']]) {
      await meet(p, species, 1); const caught = await finish(p); assert.equal(caught.outcome.type, 'won'); await p.locator('[data-br-action="set-partner"]').click(); await p.locator('[data-br-action="back-explore"]').click(); await explore(p); await meet(p, 'lulu', 1);
      const appearance = await p.locator('.skill-btn').evaluateAll(a => a.map(b => ({ kind: b.dataset.skillType, color: getComputedStyle(b).borderLeftColor }))); assert.ok(appearance.some(v => v.kind === kind)); assert.notEqual(appearance.find(v => v.kind === kind).color, appearance.find(v => v.kind === 'attack').color); await shot(p, `v2-${kind}-colors`); await leave(p);
      await p.locator('#btnSpirit').click(); await p.locator('[data-set-partner="yaya"]').click(); await closeModal(p);
    }
    pass('real captured rabbit/owl skills prove buff and debuff differ from attack; codex and partner share type labels');
    await meet(p, 'starfox', 20); const foxId = (await p.evaluate(() => window.__XX__.debug.worldDiagnostics())).partnerId; assert.equal(foxId, 'yaya'); const lose = await finish(p, true); assert.equal(lose.outcome.type, 'lost'); assert.equal((await save(p)).progress.totals.battlesLost, 1); await p.locator('[data-br-action="back-explore"]').click(); await explore(p); assert.equal((await save(p)).progress.roster.starfox, undefined); pass('defeat needs no invitation, removes wild spirit and increments loss exactly once');
    await setMode(p, 'energy', 'explore'); await teleport(p, 1301, 844); const eBefore = await save(p); await p.locator('#btnHudPause').click(); await p.locator('[data-pause="exit"]').click(); await p.locator('#exitResume').waitFor(); assert.match(await p.locator('#modal-panel').innerText(), /进度已保存，可以放心关闭页面/); let written = await save(p); assert.ok(Date.parse(written.updatedAt) >= Date.parse(eBefore.updatedAt)); assert.deepEqual(written.progress, eBefore.progress); assert.equal((await state(p)).day.phase, 'day'); await shot(p, 'v2-save-exit'); await p.locator('#exitResume').click(); assert.equal((await state(p)).exiting, false); pass('exploration save-and-exit reliably saves first and provides safe resume fallback');
    await meet(p, 'lulu', 1); const battleBefore = await save(p); await p.locator('#btnBattlePause').click(); await p.locator('[data-pause="exit"]').click(); await p.locator('#exitTitle').waitFor(); written = await save(p); assert.deepEqual(written.progress, battleBefore.progress); await p.locator('#exitTitle').click(); await p.reload({ waitUntil: 'load' }); await boot(p); const loaded = await save(p); assert.deepEqual(loaded.progress.player, written.progress.player); assert.deepEqual(loaded.progress.roster, written.progress.roster); assert.deepEqual(loaded.progress.totals, written.progress.totals); assert.deepEqual(loaded.settings, written.settings); await enter(p); pass('in-battle exit persists position/partner/settings without false wins, losses or captures; reload restores');
    await p.locator('#btnHudPause').click(); await p.locator('[data-pause="settings"]').click(); await p.locator('#setNext').click(); await p.locator('#setVoiceOn').uncheck(); await p.locator('#setMusicOn').uncheck(); await p.locator('#setReduce').check(); await p.locator('#setSave').click(); await p.waitForFunction(() => !window.__XX__.getState().modalOpen); assert.equal((await save(p)).settings.voiceOn, false); assert.equal((await save(p)).settings.musicOn, false); pass('pause music switching, independent audio/voice mute and reduced motion settings remain usable');
    await parent(p); await p.locator('#pcDayMinutes').selectOption('1'); await p.locator('#pcSaveTime').click(); await closeModal(p); assert.equal((await save(p)).settings.dayMinutes, 1);
    await p.locator('#btnCodex').click(); await p.evaluate(() => window.__XX__.debug.setDayRemaining(0)); await p.waitForFunction(() => window.__XX__.getState().day.phase === 'night'); await closeModal(p); assert.equal(await p.locator('#night-overlay').isVisible(), true); assert.equal((await p.evaluate(() => window.__XX__.debug.listSpawns())).length, 0); assert.equal(await p.evaluate(() => window.__XX__.debug.spawn('lulu', 1)), null); await p.waitForTimeout(13100); assert.equal((await p.evaluate(() => window.__XX__.debug.listSpawns())).length, 0); await shot(p, 'v2-night');
    await teleport(p, 1232, 844); await worldClick(p, 1280, 844); await waitWalk(p); assert.ok(Math.abs((await state(p)).world.x - 1280) < 2); await p.locator('#btnCodex').click(); await closeModal(p); pass('night clears wilds and blocks respawn while click movement and codex remain usable');
    await p.locator('#btnHudPause').click(); await p.locator('[data-pause="title"]').click(); await p.waitForTimeout(300); await p.reload({ waitUntil: 'load' }); await boot(p); assert.equal((await state(p)).day.phase, 'night'); await enter(p); await teleport(p, 1140, 816); await p.locator('#exploreCta').click(); await p.locator('[data-action="confirm-rest"]').click(); await p.locator('#rest-overlay').waitFor(); await p.waitForTimeout(1700); assert.equal((await save(p)).progress.day.phase, 'rested'); await shot(p, 'v2-rested'); await p.reload({ waitUntil: 'load' }); await boot(p); assert.equal((await state(p)).day.day, 2); await enter(p); assert.ok((await state(p)).day.endsAt - Date.now() > 57000); pass('night stays night on reload; home rest advances exactly one day with a full new timer');
    if (OFFLINE) { await p.evaluate(() => navigator.serviceWorker.ready); if (!await p.evaluate(() => !!navigator.serviceWorker.controller)) { await p.reload({ waitUntil: 'load' }); await boot(p); } await ctx.setOffline(true); await p.reload({ waitUntil: 'load' }); await boot(p); await enter(p); await worldClick(p, 1264, 844); await waitWalk(p); await shot(p, 'v2-offline'); await ctx.setOffline(false); report.offline = { requested: true, status: 'passed', controlled: true }; pass('production offline service-worker reload, title, exploration and click navigation work'); }
  });
  for (const viewport of [{ width: 906, height: 405, deviceScaleFactor: 2 }, { width: 1812, height: 810 }, { width: 1446, height: 791 }, { width: 1440, height: 810 }, { width: 1366, height: 768 }, { width: 844, height: 390 }, { width: 932, height: 430 }, { width: 915, height: 412 }, { width: 390, height: 844 }, { width: 360, height: 740 }]) {
    const label = `${viewport.width}x${viewport.height}${viewport.deviceScaleFactor === 2 ? '-dpr2' : ''}`;
    await suite(label, viewport, async p => {
      await enter(p); await actorsClear(p, `${label}: exploration actors unobstructed`, false); await targets(p, ['#exploreCta', '#btnCodex', '#btnSpirit', '#btnGoHome', '#btnHudPause', '#btnHudSound'], label); const layout = await explorationLayout(p, label, true); const screenshot = await shot(p, `${label}-explore-v3`);
      if (viewport.deviceScaleFactor === 2 && screenshot) { const png = fs.readFileSync(screenshot); const size = [png.readUInt32BE(16), png.readUInt32BE(20)]; assert.deepEqual(size, [1812, 810]); pass('906x405 CSS @DPR2 screenshot matches user physical 1812x810 image', { pngSize: size }); }
      const tracks = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(), v = document.getElementById('viewport').getBoundingClientRect(), d = document.getElementById('deck').getBoundingClientRect(); return { canvasBottom: c.bottom, mapBottom: v.bottom, deckTop: d.top }; });
      assert.ok(Math.abs(tracks.canvasBottom - tracks.mapBottom) < 2 && Math.abs(tracks.mapBottom - tracks.deckTop) < 2, `${label}: unexplained blank gap below map ${JSON.stringify(tracks)}`);
      if (['844x390', '390x844'].includes(label)) { await p.locator('#btnGoHome').click(); await p.waitForTimeout(300); await shot(p, `${label}-home-v4`); }
      await worldClick(p, 1296, 844, true); await waitWalk(p); assert.ok(Math.abs((await state(p)).world.x - 1296) < 2); const diag = await p.evaluate(() => window.__XX__.debug.worldDiagnostics()); assert.equal(diag.navigation.destination, null); pass(`${label}: real touch maps correctly through zoom/scroll and stops at destination`);
      if (layout.compact) { await teleport(p, 1437, 816); assert.match(await p.locator('#exploreCtaLabel').innerText(), /医馆/); await explorationLayout(p, `${label} clinic interaction`); await actorsClear(p, `${label}: compact interaction sprites unobstructed`, false); }
      await meet(p); await actorsClear(p, `${label}: command actors unobstructed`); await targets(p, ['.skill-btn', '#btnBattlePause'], label); await shot(p, `${label}-battle`);
      await p.locator('[data-bs-skill="1"]').click(); await p.locator('#quizPrompt').waitFor(); await actorsClear(p, `${label}: question actors unobstructed`); await targets(p, ['[data-quiz-option]', '#quizRead'], label); await shot(p, `${label}-quiz`); await answerQuiz(p, true);
      await actorsClear(p, `${label}: cooldown actors unobstructed`); assert.equal(await p.locator('[data-bs-skill="1"]').isDisabled(), true); await shot(p, `${label}-cooldown`);
      const colors = await p.locator('.skill-btn').evaluateAll(a => a.map(b => ({ type: b.dataset.skillType, color: getComputedStyle(b).borderLeftColor }))); assert.notEqual(colors.find(c => c.type === 'attack').color, colors.find(c => c.type === 'heal').color);
      const out = await finish(p); assert.equal(out.outcome.type, 'won'); await actorsClear(p, `${label}: result actors unobstructed`); await targets(p, ['[data-br-action]'], label); await shot(p, `${label}-result`); await p.locator('[data-br-action="set-partner"]').click(); await p.locator('[data-br-action="back-explore"]').click(); await explore(p); assert.equal((await state(p)).partnerId, 'lulu'); pass(`${label}: touch quiz/capture/partner complete, all controls >=44px`);
      if (layout.compact) { await p.evaluate(() => window.__XX__.debug.setDayRemaining(0)); await p.waitForFunction(() => window.__XX__.getState().day.phase === 'night'); await teleport(p, 1140, 816); assert.equal(await p.locator('#exploreCtaLabel').innerText(), '回家休息'); await explorationLayout(p, `${label} night/home`); await actorsClear(p, `${label}: compact night sprites unobstructed`, false); await shot(p, `${label}-night-v3`); }
    });
  }
} finally { await browser.close(); report.endedAt = new Date().toISOString(); report.ok = report.errors.length === 0 && report.runtimeErrors.length === 0; report.passed = report.tests.length; report.failed = report.errors.length; fs.writeFileSync(path.join(QA, path.basename(REPORT_NAME)), JSON.stringify(report, null, 2)); console.log('OPEN V3 E2E', report.ok ? 'ALL PASS' : 'FAIL', `passed=${report.passed} failed=${report.failed} runtime=${report.runtimeErrors.length}`); }
if (!report.ok) process.exitCode = 1;
