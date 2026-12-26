// M0 end-to-end QA: real browser flows on desktop, portrait phone and landscape phone.
// Usage: node scripts/e2e.mjs [baseUrl]   (default http://127.0.0.1:5173/)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BASE = process.argv[2] || 'http://127.0.0.1:5173/';
const SHOTS = path.join(ROOT, 'docs', 'screenshots'); fs.mkdirSync(SHOTS, { recursive: true });
function findPlaywright() { for (const c of ['playwright', 'C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright']) { try { return require(c); } catch { /* next */ } } throw new Error('playwright missing'); }
const { chromium } = findPlaywright();
const report = { base: BASE, startedAt: new Date().toISOString(), tests: [], errors: [] };
function pass(name, extra = {}) { report.tests.push({ name, ok: true, ...extra }); console.log('PASS', name, JSON.stringify(extra).slice(0, 260)); }

async function attachErrorLog(page, bag) {
  page.on('pageerror', e => bag.push(`pageerror: ${e.stack || e.message}`));
  page.on('console', m => { if (m.type() === 'error') bag.push(`console: ${m.text()}`); });
  page.on('requestfailed', r => { const u = r.url(); const why = r.failure()?.errorText || ''; if (!/favicon/.test(u) && !/\/assets\/bgm\//.test(u) && !/ERR_ABORTED/.test(why)) bag.push(`requestfailed: ${u} ${why}`); });
}
const st = page => page.evaluate(() => window.__XX__.getState());
const save = page => page.evaluate(() => window.__XX__.getSave());
async function boot(page) { await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await page.waitForTimeout(350); }
async function startFresh(page) { await boot(page); assert.equal((await page.locator('#btnTitlePrimary').innerText()), '开始星旅'); await page.click('#btnTitlePrimary'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'explore'); await page.waitForTimeout(650); }
async function clickAction(page, action) { await page.locator(`[data-action="${action}"]`).first().click(); await page.waitForTimeout(260); }
async function answerCurrent(page, { wrongFirst = false, wrongTwice = false } = {}) {
  let s = await st(page); assert.equal(s.phase, 'quiz'); assert.ok(s.question);
  const wrongIndices = s.question.options.map((_, i) => i).filter(i => i !== s.question.answer);
  if (wrongFirst || wrongTwice) {
    const before = s.vitality; await page.locator(`.option-btn[data-index="${wrongIndices[0]}"]`).click(); await page.waitForTimeout(330);
    s = await st(page); assert.equal(s.phase, 'quiz'); assert.equal(s.vitality, before); assert.equal(await page.locator('.quiz-message').count(), 1);
    const msg = await page.locator('.quiz-message').innerText(); assert.ok(msg.length > 0);
    if (wrongTwice) { const wi = s.question.options.map((_, i) => i).find(i => i !== s.question.answer); const beforeQ = s.question.prompt; await page.locator(`.option-btn[data-index="${wi}"]`).click(); await page.waitForTimeout(360); s = await st(page); assert.equal(s.phase, 'quiz'); assert.equal(s.vitality, before); const m2 = await page.locator('.quiz-message').innerText(); assert.ok(/更简单/.test(m2), 'expected simplified variant message, got: ' + m2); }
  }
  s = await st(page); await page.locator(`.option-btn[data-index="${s.question.answer}"]`).click(); await page.waitForTimeout(420);
}

const browser = await chromium.launch({ headless: true });

// ============================================================= DESKTOP =============================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = []; await attachErrorLog(page, errs);
  const shots = [];
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await page.waitForTimeout(500);
    assert.equal(await page.title(), '萱萱的星灵世界'); const visibleText = await page.locator('body').innerText(); assert.ok(visibleText.includes('星灵世界')); assert.ok(!visibleText.includes('妖精世界') && !visibleText.includes('精灵世界'));
    await page.screenshot({ path: path.join(SHOTS, 'desktop-01-title.png') }); shots.push('desktop-01-title.png'); pass('desktop title uses 萱萱的星灵世界');
    await page.click('#btnTitlePrimary'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'explore'); await page.waitForTimeout(850);
    let s = await st(page); assert.equal(s.heroX, 138); assert.equal(await page.locator('#locName').innerText(), '晨露花径'); assert.equal(await page.locator('#wishCount').innerText(), '0 / 3');
    // real keyboard walking to Lulu through normal game loop (no teleport)
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(2300); await page.keyboard.up('ArrowRight'); await page.waitForTimeout(450);
    s = await st(page); assert.ok(s.heroX > 200, 'hero should have walked; heroX=' + s.heroX); assert.equal(s.near, 'lulu-meadow'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '和露露蜗打个招呼'); assert.equal(await page.locator('#bubble').isVisible(), true);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-02-explore-meadow.png') }); shots.push('desktop-02-explore-meadow.png'); pass('desktop explore: real keyboard walk to Lulu, HUD bubble + CTA', { heroX: s.heroX });
    await page.keyboard.press('Space'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'battle'); await page.waitForTimeout(650); s = await st(page); assert.equal(s.phase, 'choose'); assert.equal(s.vitality, 4);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-03-battle-choose.png') }); shots.push('desktop-03-battle-choose.png');
    // basic skill is free in star-energy mode
    await clickAction(page, 'skill-basic'); await page.waitForTimeout(300); s = await st(page); assert.equal(s.vitality, 3); assert.equal(s.phase, 'choose'); pass('desktop battle: basic skill free, vitality 4 → 3');
    // enhanced needs quiz: first miss stays gentle, second miss simplifies, correct → −2
    await clickAction(page, 'skill-enhanced'); await page.waitForTimeout(300); s = await st(page); assert.equal(s.phase, 'quiz'); assert.equal(s.question.prompt.match(/^(\d+) [−+] (\d+) = \?$/)[0].length > 0, true);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-04-battle-quiz.png') }); shots.push('desktop-04-battle-quiz.png');
    await answerCurrent(page, { wrongTwice: true }); s = await st(page); assert.equal(s.phase, 'feedback'); assert.equal(s.vitality, 1);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-05-battle-feedback.png') }); shots.push('desktop-05-battle-feedback.png'); pass('desktop battle: gentle wrong→hint→simpler variant→correct; Sunbloom −2 (3→1)');
    await clickAction(page, 'continue-feedback'); await page.waitForTimeout(250); s = await st(page); assert.equal(s.phase, 'choose'); assert.equal(s.vitality, 1);
    await clickAction(page, 'skill-enhanced'); await page.waitForTimeout(250); await answerCurrent(page); s = await st(page); assert.equal(s.phase, 'feedback'); assert.equal(s.vitality, 0); pass('desktop battle: vitality reaches 0 without overkill');
    await clickAction(page, 'continue-feedback'); await page.waitForTimeout(300); s = await st(page); assert.equal(s.phase, 'invite-intro');
    await clickAction(page, 'invite-start'); await page.waitForTimeout(300); s = await st(page); assert.equal(s.phase, 'quiz'); assert.ok(s.question.tags === undefined); await answerCurrent(page); s = await st(page); assert.equal(s.phase, 'success');
    await page.waitForTimeout(450); await page.screenshot({ path: path.join(SHOTS, 'desktop-06-battle-success.png') }); shots.push('desktop-06-battle-success.png');
    let sv = await save(page); assert.equal(sv.progress.spirits.lulu.friend, true); assert.equal(sv.progress.wishCount, 1); assert.equal(sv.progress.spirits.lulu.wins, 1); pass('desktop battle: invite quiz → friendship, wish 1/3 autosaved', { wishCount: sv.progress.wishCount, totals: sv.progress.totals });
    // refresh & continue: save survives
    await page.waitForTimeout(500); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await page.waitForTimeout(650);
    assert.equal(await page.locator('#btnTitlePrimary').innerText(), '继续星旅'); sv = await save(page); assert.equal(sv.progress.spirits.lulu.friend, true); assert.ok(sv.progress.heroX > 200); assert.equal(await page.locator('#titleSaveNote').innerText(), `上次走到：晨露花径 · 星愿 1 / 3 · 露露蜗是好朋友`);
    await page.click('#btnTitlePrimary'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'explore'); await page.waitForTimeout(850); s = await st(page); assert.equal(s.near, 'lulu-meadow'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和露露蜗玩一次'); assert.equal(await page.locator('#wishCount').innerText(), '1 / 3');
    pass('desktop reload: continue journey restores position, friendship and wish pips', { heroX: s.heroX });
    // pause → parent gate → parent centre: settings + question CRUD
    await page.click('#btnHudPause'); await page.waitForSelector('#modal-root:not([hidden])'); assert.ok((await page.locator('#modal-panel').innerText()).includes('暂停一下'));
    await page.locator('[data-pause="parent"]').click(); await page.waitForTimeout(200); assert.ok((await page.locator('#modal-panel').innerText()).includes('家长中心'));
    await page.fill('#gateAnswer', '41'); await page.click('#gateGo'); await page.waitForTimeout(150); assert.ok((await page.locator('#gateError').innerText()).includes('不对'));
    await page.fill('#gateAnswer', '42'); await page.click('#gateGo'); await page.waitForTimeout(350); assert.ok((await page.locator('#modal-panel').innerText()).includes('口算与模式'));
    // math settings: change to 20 and enable ×
    await page.selectOption('#pcMax', '20'); await page.check('#pcMul'); await page.click('#pcSaveMath'); await page.waitForTimeout(350); sv = await save(page); assert.equal(sv.settings.mathMax, 20); assert.equal(sv.settings.ops.mul, true); pass('parent gate + mental-math settings persist (max 20, mul enabled)');
    // question bank CRUD via UI
    await page.locator('[data-tab="bank"]').click(); await page.waitForTimeout(200); assert.ok((await page.locator('#pcBankMsg').count()) === 1);
    const builtinCount = await page.locator('#pcQList .q-item').count(); assert.equal(builtinCount, 24);
    await page.click('#pcAddQ'); await page.waitForSelector('#pcQForm'); await page.fill('#qfSkill', '家长自定义加法'); await page.fill('#qfPrompt', '3 + 4 = ?'); await page.fill('#qfRead', '三加四等于几？'); await page.fill('#qfOpt0', '6'); await page.fill('#qfOpt1', '7'); await page.fill('#qfOpt2', '8'); await page.selectOption('#qfAnswer', '1'); await page.fill('#qfHint', '从三开始数四个数。'); await page.fill('#qfExplain', '三和四合起来是七。'); await page.click('#qfSubmit'); await page.waitForTimeout(450);
    assert.ok((await page.locator('#pcBankMsg').innerText()).includes('新题目已保存')); sv = await save(page); assert.equal(sv.parent.customQuestions.length, 1); assert.equal(sv.parent.customQuestions[0].prompt, '3 + 4 = ?'); assert.equal(sv.parent.customQuestions[0].answer, 1);
    // edit builtin → override; disable; delete → tombstone; restore original
    await page.locator('.q-item[data-qid="math.builtin.01"] [data-action="edit"]').click(); await page.waitForSelector('#pcQForm'); await page.fill('#qfPrompt', '1 + 2 = ?（家长版）'); await page.click('#qfSubmit'); await page.waitForTimeout(450); sv = await save(page); assert.ok(sv.parent.overrides['math.builtin.01']); assert.equal(sv.parent.overrides['math.builtin.01'].prompt, '1 + 2 = ?（家长版）'); assert.equal(sv.parent.customQuestions.length, 1);
    await page.locator('.q-item[data-qid="math.builtin.02"] [data-action="toggle"]').click(); await page.waitForTimeout(350); sv = await save(page); assert.equal(sv.parent.overrides['math.builtin.02'].enabled, false);
    await page.locator('.q-item[data-qid="math.builtin.03"] [data-action="delete"]').click(); await page.waitForTimeout(350); sv = await save(page); assert.deepEqual(sv.parent.deletedBuiltinIds, ['math.builtin.03']);
    await page.locator('[data-action="restore"][data-id="math.builtin.03"]').click(); await page.waitForTimeout(350); sv = await save(page); assert.deepEqual(sv.parent.deletedBuiltinIds, []); assert.ok((await page.locator('.q-item[data-qid="math.builtin.03"]').count()) === 1);
    pass('question bank UI: add custom, edit builtin→override, disable, delete→tombstone, restore', { custom: 1 });
    // export question bank via UI download
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#pcExportQ')]); const expPath = path.join(ROOT, 'docs', 'qa', 'qa-exported-questions.json'); await dl.saveAs(expPath); const exported = JSON.parse(fs.readFileSync(expPath, 'utf8')); assert.equal(exported.schemaVersion, 1); assert.ok(exported.questions.length >= 25); pass('question bank export JSON via UI', { questions: exported.questions.length });
    // data tab: export save via UI + backup existence
    await page.locator('[data-tab="data"]').click(); await page.waitForTimeout(200); const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#pcExportSave')]); const savePath = path.join(ROOT, 'docs', 'qa', 'qa-exported-save.json'); await dl2.saveAs(savePath); const svExp = JSON.parse(fs.readFileSync(savePath, 'utf8')); assert.equal(svExp.game, '萱萱的星灵世界'); assert.equal(svExp.save.progress.spirits.lulu.friend, true); pass('save export JSON via UI', { game: svExp.game });
    // close parent centre back to game; pause menu still open? close modals
    await page.locator('#modal-panel .modal-close').click(); await page.waitForTimeout(350); assert.equal((await st(page)).modalOpen, false);
    // modal closed → explore still usable; pause→title
    await page.click('#btnHudPause'); await page.waitForTimeout(200); await page.locator('[data-pause="title"]').click(); await page.waitForTimeout(700); s = await st(page); assert.equal(s.screen, 'title'); assert.equal(await page.locator('#btnTitlePrimary').innerText(), '继续星旅'); pass('pause menu returns to title with saved progress');
    // parent center reachable from title without gate bypass? (open gate → cancel)
    await page.click('#btnTitleParent'); await page.waitForTimeout(200); assert.ok((await page.locator('#modal-panel').innerText()).includes('家长中心')); await page.locator('#modal-panel [data-action="close"]').first().click(); await page.waitForTimeout(250);
    assert.equal(errs.length, 0, 'desktop runtime errors: ' + errs.slice(0, 3).join(' | '));
    pass('desktop suite: zero page/console errors', { shots });
  } catch (e) { report.errors.push({ suite: 'desktop', message: e.stack || String(e), runtimeErrors: errs.slice(0, 5) }); console.error('FAIL desktop:', e.message); try { await page.screenshot({ path: path.join(SHOTS, 'fail-desktop.png') }); } catch { /* ignore */ } }
  await ctx.close();
}

// ============================================================= PORTRAIT PHONE =============================================================
for (const cfg of [{ name: 'portrait-390x844', width: 390, height: 844 }, { name: 'portrait-360x740', width: 360, height: 740 }, { name: 'landscape-phone-844x390', width: 844, height: 390 }]) {
  const ctx = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errs = []; await attachErrorLog(page, errs);
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await page.waitForTimeout(500);
    assert.equal(await page.locator('#app').getAttribute('data-layout'), cfg.name.startsWith('portrait') ? 'portrait' : 'landscape');
    await page.screenshot({ path: path.join(SHOTS, `${cfg.name}-01-title.png`) });
    await page.tap('#btnTitlePrimary'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'explore'); await page.waitForTimeout(750);
    const layoutProbe = await page.evaluate(() => { const a = document.getElementById('app'); const rect = id => { const r = document.querySelector(id)?.getBoundingClientRect(); return r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null; }; return { sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, cta: rect('#exploreCta'), dpad: rect('#dpad'), dock: rect('.dock-buttons'), overflowX: document.documentElement.scrollWidth > innerWidth + 1, layout: a.dataset.layout, compact: a.dataset.compact }; });
    assert.equal(layoutProbe.overflowX, false); assert.ok(layoutProbe.cta && layoutProbe.cta[3] >= 44, 'primary CTA should be at least 44px high: ' + JSON.stringify(layoutProbe.cta)); assert.ok(layoutProbe.dpad && layoutProbe.dpad[2] >= 90, 'D-pad needs usable size: ' + JSON.stringify(layoutProbe.dpad));
    await page.screenshot({ path: path.join(SHOTS, `${cfg.name}-02-explore.png`) });
    // touch/pointer hold on the on-screen D-pad right button
    const before = (await st(page)).heroX; const dirBtn = page.locator('#dpad [data-dir="right"]');
    await dirBtn.dispatchEvent('pointerdown', { pointerId: 31, pointerType: 'touch', isPrimary: true, buttons: 1, clientX: 10, clientY: 10 }); await page.waitForTimeout(1500); await dirBtn.dispatchEvent('pointerup', { pointerId: 31, pointerType: 'touch', isPrimary: true, buttons: 0, clientX: 10, clientY: 10 }); await page.waitForTimeout(350);
    let s = await st(page); assert.ok(s.heroX > before + 30, 'D-pad hold should walk the hero: ' + before + ' → ' + s.heroX); pass(`${cfg.name}: touch D-pad hold moves hero`, { before, after: Math.round(s.heroX), probe: layoutProbe });
    // continue via CTA (auto-approach + greeting)
    await page.tap('#exploreCta'); await page.waitForTimeout(1600); s = await st(page); if (s.screen === 'explore') { await page.tap('#exploreCta'); await page.waitForTimeout(650); s = await st(page); } assert.equal(s.screen, 'battle'); await page.waitForTimeout(550); assert.equal(s.phase, 'choose');
    await page.tap('[data-action="skill-enhanced"]'); await page.waitForTimeout(450); s = await st(page); assert.equal(s.phase, 'quiz');
    const bounds = await page.evaluate(() => Array.from(document.querySelectorAll('.option-btn')).map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
    assert.ok(bounds.length === 4 && bounds.every(b => b[2] >= 44 && b[3] >= 44), 'options must be at least 44px: ' + JSON.stringify(bounds)); assert.ok(bounds.every(b => b[0] >= 0 && b[0] + b[2] <= cfg.width + 1), 'options must stay on screen');
    await page.screenshot({ path: path.join(SHOTS, `${cfg.name}-03-battle-quiz.png`) });
    s = await st(page); await page.tap(`.option-btn[data-index="${s.question.answer}"]`); await page.waitForTimeout(500); s = await st(page); assert.equal(s.phase, 'feedback'); pass(`${cfg.name}: battle quiz readable/tappable, correct answer reaches feedback`, { bounds, vitality: s.vitality });
    await page.tap('[data-action="continue-feedback"]'); await page.waitForTimeout(300); s = await st(page); assert.equal(s.phase, 'choose');
    // finish with free basic pats then invite correctly (fast mobile loop; state-driven, no dead taps)
    for (let guard = 0; guard < 14; guard++) {
      s = await st(page); if (s.phase === 'success') break;
      if (s.phase === 'choose') await page.tap('[data-action="skill-basic"]');
      else if (s.phase === 'feedback') await page.tap('[data-action="continue-feedback"]');
      else if (s.phase === 'invite-intro') await page.tap('[data-action="invite-start"]');
      else if (s.phase === 'quiz') await page.tap(`.option-btn[data-index="${s.question.answer}"]`);
      else throw new Error('unexpected phase ' + s.phase);
      await page.waitForTimeout(450);
    }
    s = await st(page); assert.equal(s.phase, 'success'); const sv = await save(page); assert.equal(sv.progress.spirits.lulu.friend, true); assert.equal(sv.progress.wishCount, 1); pass(`${cfg.name}: free basic pats + invite → success`, { wish: sv.progress.wishCount });
    await page.tap('[data-action="back-explore"]'); await page.waitForFunction(() => window.__XX__?.getState().screen === 'explore'); await page.waitForTimeout(700); assert.equal(await page.locator('#wishCount').innerText(), '1 / 3'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和露露蜗玩一次');
    await page.screenshot({ path: path.join(SHOTS, `${cfg.name}-04-explore-after-friend.png`) });
    assert.equal(errs.length, 0, 'runtime errors: ' + errs.slice(0, 3).join(' | ')); pass(`${cfg.name}: zero page/console errors`, { errors: 0 });
  } catch (e) { report.errors.push({ suite: cfg.name, message: e.stack || String(e), runtimeErrors: errs.slice(0, 5) }); console.error('FAIL', cfg.name, e.message); try { await page.screenshot({ path: path.join(SHOTS, `fail-${cfg.name}.png`) }); } catch { /* ignore */ } }
  await ctx.close();
}

await browser.close();
report.endedAt = new Date().toISOString(); report.ok = report.errors.length === 0;
fs.writeFileSync(path.join(ROOT, 'docs', 'qa', 'e2e-report.json'), JSON.stringify(report, null, 2));
console.log('E2E', report.ok ? 'ALL PASS' : 'FAILURES', 'tests:', report.tests.length, 'errors:', report.errors.length);
if (report.errors.length) { for (const e of report.errors) console.error(e.suite, e.message.slice(0, 500), e.runtimeErrors); process.exitCode = 1; }
