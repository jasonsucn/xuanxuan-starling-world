// M1 first playable increment E2E: full three-friend 绒绒草原 chapter (Lulu → Bellflower Rabbit → Star-Lantern Owl),
// data-driven HUD/dialogue/models, save persistence, spirit codex, legacy v1 save migration via the parent centre UI,
// and a portrait-phone check with one of the new opponents.
// Usage: node scripts/e2e-m1.mjs [baseUrl]   (default http://127.0.0.1:5173/)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BASE = process.argv[2] || 'http://127.0.0.1:5173/';
const SHOTS = path.join(ROOT, 'docs', 'screenshots'); const QA = path.join(ROOT, 'docs', 'qa'); fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(QA, { recursive: true });
function findPlaywright() { for (const c of ['playwright', 'C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright']) { try { return require(c); } catch { /* next */ } } throw new Error('playwright missing'); }
const { chromium } = findPlaywright();
const report = { base: BASE, suite: 'M1 first increment', startedAt: new Date().toISOString(), tests: [], errors: [] };
function pass(name, extra = {}) { report.tests.push({ name, ok: true, ...extra }); console.log('PASS', name, JSON.stringify(extra).slice(0, 260)); }
function attachErrors(page, bag) {
  page.on('pageerror', e => bag.push(`pageerror: ${e.stack || e.message}`));
  page.on('console', m => { if (m.type() === 'error') bag.push(`console: ${m.text()}`); });
  page.on('requestfailed', r => { const u = r.url(); const why = r.failure()?.errorText || ''; if (!/favicon/.test(u) && !/\/assets\/bgm\//.test(u) && !/ERR_ABORTED/.test(why)) bag.push(`requestfailed: ${u} ${why}`); });
}
const st = page => page.evaluate(() => window.__XX__.getState());
const save = page => page.evaluate(() => window.__XX__.getSave());
async function waitScreen(page, screen) { await page.waitForFunction(sc => window.__XX__?.getState().screen === sc, screen, { timeout: 15000 }); }
async function waitPhase(page, phase) { await page.waitForFunction(ph => window.__XX__?.getState().phase === ph, phase, { timeout: 10000 }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Play one friendly battle using the real DOM controls. Returns the state after victory. */
async function fight(page, { spiritName, spiritId, expectedWish, shotPrefix, chooseSkill = 'skill-enhanced', quizShot = true, portraitNeedle = spiritId }) {
  await page.locator('#exploreCta').click();
  await waitScreen(page, 'battle'); await waitPhase(page, 'choose'); await sleep(650);
  assert.equal(await page.locator('#hud-battle .opp-name').innerText(), spiritName);
  const portrait = await page.locator('#hud-battle .opp-portrait img').getAttribute('src'); assert.ok(portrait && portrait.includes(portraitNeedle), 'opponent portrait should follow the actor model: ' + portrait);
  // HUD must be populated from the spirit definition/dialogue, not a hard-coded Lulu label
  assert.ok((await page.locator('#hud-battle .opp-tag').innerText()).includes('野生'));
  if (shotPrefix) await page.screenshot({ path: path.join(SHOTS, `${shotPrefix}-choose.png`) });
  await page.locator(`[data-action="${chooseSkill}"]`).click(); await sleep(450); let s = await st(page);
  if (chooseSkill === 'skill-enhanced') { assert.equal(s.phase, 'quiz'); if (shotPrefix && quizShot) await page.screenshot({ path: path.join(SHOTS, `${shotPrefix}-quiz.png`) }); }
  let sawSuccess = false;
  for (let guard = 0; guard < 30; guard++) {
    s = await st(page); if (s.phase === 'success') { sawSuccess = true; break; }
    if (s.phase === 'choose') { await page.locator('[data-action="skill-enhanced"]').click(); await sleep(380); }
    else if (s.phase === 'quiz') { s = await st(page); await page.locator(`.option-btn[data-index="${s.question.answer}"]`).click(); await sleep(430); }
    else if (s.phase === 'feedback') { await page.locator('[data-action="continue-feedback"]').click(); await sleep(380); }
    else if (s.phase === 'invite-intro') { await page.locator('[data-action="invite-start"]').click(); await sleep(380); }
    else throw new Error('unexpected phase ' + s.phase);
  }
  assert.equal(sawSuccess, true, 'did not reach success for ' + spiritName);
  await sleep(500); if (shotPrefix) await page.screenshot({ path: path.join(SHOTS, `${shotPrefix}-success.png`) });
  const sv = await save(page); const rec = sv.progress.spirits[spiritId]; assert.ok(rec && rec.friend === true && rec.wins === 1, 'friend record missing for ' + spiritId); assert.equal(sv.progress.wishCount, expectedWish);
  const successText = await page.locator('#battle-panel').innerText(); assert.ok(successText.includes(spiritName), 'success panel should name the new friend'); assert.ok(successText.includes(`星愿 ${expectedWish} / 3`));
  pass(`desktop battle with ${spiritName} → new friend, wish ${expectedWish}/3`, { spiritId, wish: sv.progress.wishCount, vitality: s.vitality });
  await page.locator('[data-action="back-explore"]').click(); await waitScreen(page, 'explore'); await sleep(700);
}

const browser = await chromium.launch({ headless: true });

// ============================================================= DESKTOP: full three-friend chapter =============================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = []; attachErrors(page, errs);
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await sleep(500);
    await page.click('#btnTitlePrimary'); await waitScreen(page, 'explore'); await sleep(750);
    let s = await st(page); assert.equal(s.heroX, 138); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '去找露露蜗');
    // Lulu is a friendly barrier until befriended
    await page.keyboard.down('ArrowRight'); await sleep(3700); await page.keyboard.up('ArrowRight'); await sleep(350); s = await st(page);
    assert.ok(Math.abs(s.heroX - 250) < 1, 'hero should be stopped beside unfriended Lulu, got ' + s.heroX); assert.equal(s.near, 'lulu-meadow');
    pass('barrier: unbefriended Lulu stops the hero beside her (heroX=250)');
    await fight(page, { spiritName: '露露蜗', spiritId: 'lulu', expectedWish: 1, shotPrefix: 'm1-desktop-lulu' });
    assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和露露蜗玩一次'); assert.equal(await page.locator('#wishCount').innerText(), '1 / 3');
    // walk to the bellflower rabbit: after Lulu is a friend, the next unfriended wild spirit stops us at 700 - 37 = 663
    await page.keyboard.down('ArrowRight'); await sleep(8800); await page.keyboard.up('ArrowRight'); await sleep(400); s = await st(page);
    assert.ok(Math.abs(s.heroX - 663) < 1, 'hero should stop beside unfriended rabbit at 663, got ' + s.heroX); assert.equal(s.near, 'lingling-windmill'); assert.equal(await page.locator('#locName').innerText(), '风车镇入口'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '和铃铃兔打个招呼');
    await page.screenshot({ path: path.join(SHOTS, 'm1-desktop-rabbit-meet.png') });
    pass('walking: second region reached, rabbit barrier at 663, world bubble/CTA update', { heroX: s.heroX, objective: await page.locator('#locObjectiveText').innerText() });
    await fight(page, { spiritName: '铃铃兔', spiritId: 'lingling-rabbit', expectedWish: 2, shotPrefix: 'm1-desktop-rabbit', portraitNeedle: 'rabbit-world' });
    assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和铃铃兔玩一次'); assert.equal(await page.locator('#wishCount').innerText(), '2 / 3');
    // walk to the star-lantern owl: stop at 1080 - 44 = 1036
    await page.keyboard.down('ArrowRight'); await sleep(8200); await page.keyboard.up('ArrowRight'); await sleep(400); s = await st(page);
    assert.ok(Math.abs(s.heroX - 1036) < 1, 'hero should stop beside unfriended owl at 1036, got ' + s.heroX); assert.equal(s.near, 'starlamp-startower'); assert.equal(await page.locator('#locName').innerText(), '星塔远眺'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '和星灯鸮打个招呼');
    await page.screenshot({ path: path.join(SHOTS, 'm1-desktop-owl-meet.png') });
    pass('walking: third region reached, owl barrier at 1036, world bubble/CTA update', { heroX: s.heroX, objective: await page.locator('#locObjectiveText').innerText() });
    await fight(page, { spiritName: '星灯鸮', spiritId: 'starlamp-owl', expectedWish: 3, shotPrefix: 'm1-desktop-owl', portraitNeedle: 'owl-world' });
    s = await st(page); assert.equal(await page.locator('#wishCount').innerText(), '3 / 3'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和星灯鸮玩一次');
    await page.screenshot({ path: path.join(SHOTS, 'm1-desktop-star-terrace-3of3.png') });
    const sv = await save(page); assert.deepEqual(Object.keys(sv.progress.spirits).sort(), ['lingling-rabbit', 'lulu', 'starlamp-owl']); assert.equal(sv.progress.wishCount, 3); assert.equal(sv.schemaVersion, 2);
    pass('full chapter: three distinct friends, wish 3/3, all in progress.spirits', { heroX: sv.progress.heroX });
    // spirit codex is populated from the spirits + progress map
    await page.waitForFunction(() => document.getElementById('toast-root').children.length === 0, null, { timeout: 7000 }).catch(() => {});
    await page.locator('#btnSpirit').click(); await page.waitForSelector('#modal-root:not([hidden])'); await sleep(250);
    const codex = await page.locator('#modal-panel').innerText(); assert.ok(codex.includes('铃铃兔') && codex.includes('星灯鸮') && codex.includes('露露蜗')); assert.ok(codex.includes('3 位星愿朋友')); assert.ok(codex.includes('已认识 3 位星愿朋友') || codex.includes('3 位星愿朋友')); assert.ok(codex.includes('好朋友'));
    await page.screenshot({ path: path.join(SHOTS, 'm1-desktop-codex.png') }); await page.locator('#modal-panel .modal-close').click(); await sleep(350);
    pass('spirit codex is data-driven: three wild friends shown as 好朋友');
    // pause -> title -> reload -> continue: all friendship data survives
    await page.locator('#btnHudPause').click(); await sleep(250); await page.locator('[data-pause="title"]').click(); await waitScreen(page, 'title'); await sleep(500);
    const note = await page.locator('#titleSaveNote').innerText(); assert.equal(note, '上次走到：星塔远眺 · 星愿 3 / 3 · 露露蜗、铃铃兔、星灯鸮是好朋友');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await sleep(600);
    assert.equal(await page.locator('#btnTitlePrimary').innerText(), '继续星旅'); assert.equal(await page.locator('#titleSaveNote').innerText(), note);
    await page.screenshot({ path: path.join(SHOTS, 'm1-desktop-title-three-friends.png') });
    await page.click('#btnTitlePrimary'); await waitScreen(page, 'explore'); await sleep(850); s = await st(page); assert.ok(Math.abs(s.heroX - 1036) < 1); assert.equal(s.near, 'starlamp-startower');
    assert.equal(await page.locator('#wishCount').innerText(), '3 / 3'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和星灯鸮玩一次');
    const after = await save(page); for (const id of ['lulu', 'lingling-rabbit', 'starlamp-owl']) { assert.equal(after.progress.spirits[id].friend, true); assert.equal(after.progress.spirits[id].wins, 1); }
    pass('reload → 继续星旅 restores location, all three friends, wish 3/3 and CTA', { heroX: s.heroX });
    assert.equal(errs.length, 0, 'runtime errors: ' + errs.slice(0, 4).join(' | '));
    pass('desktop M1 chapter suite: zero page/console errors');
  } catch (e) { report.errors.push({ suite: 'desktop-m1-chapter', message: e.stack || String(e), runtimeErrors: errs.slice(0, 6) }); console.error('FAIL desktop-m1-chapter:', e.message); try { await page.screenshot({ path: path.join(SHOTS, 'fail-m1-desktop.png') }); } catch { /* ignore */ } }
  await ctx.close();
}

// ============================================================= LEGACY v1 SAVE IMPORT VIA PARENT CENTRE =============================================================
{
  const legacy = { schemaVersion: 1, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z', game: '萱萱的星灵世界', save: { schemaVersion: 1, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z', progress: { heroX: 420, offsetY: 0, regionIndex: 0, wishCount: 1, lulu: { met: true, friend: true, plays: 2, wins: 2, friendship: 2 }, flags: { introSeen: true }, totals: { answered: 10, correct: 8, wrong: 2 } }, settings: { mathMax: 20 }, parent: { customQuestions: [], overrides: {}, deletedBuiltinIds: [] } } };
  const legacyPath = path.join(QA, 'legacy-v1-save.json'); fs.writeFileSync(legacyPath, JSON.stringify(legacy, null, 2));
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 }); const page = await ctx.newPage(); const errs = []; attachErrors(page, errs);
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await sleep(500);
    await page.click('#btnTitleParent'); await sleep(250); await page.fill('#gateAnswer', '42'); await page.click('#gateGo'); await sleep(400); await page.locator('[data-tab="data"]').click(); await sleep(250);
    await page.setInputFiles('#pcImportSaveFile', legacyPath); await sleep(1000);
    let s = await st(page); assert.equal(s.screen, 'title'); assert.equal(s.modalOpen, false);
    const sv = await save(page); assert.equal(sv.schemaVersion, 2); assert.equal(sv.progress.spirits.lulu.friend, true); assert.equal(sv.progress.spirits.lulu.wins, 2); assert.equal(sv.progress.wishCount, 1); assert.equal(sv.progress.heroX, 420); assert.equal(sv.settings.mathMax, 20); assert.equal(sv.progress.lulu, undefined);
    assert.equal(await page.locator('#btnTitlePrimary').innerText(), '继续星旅'); assert.ok((await page.locator('#titleSaveNote').innerText()).includes('露露蜗是好朋友'));
    await page.click('#btnTitlePrimary'); await waitScreen(page, 'explore'); await sleep(850); s = await st(page); assert.ok(Math.abs(s.heroX - 420) < 1); assert.equal(await page.locator('#wishCount').innerText(), '1 / 3'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '去找铃铃兔');
    pass('legacy v1 save imported through the parent centre migrates to schema v2 / progress.spirits and keeps playing', { heroX: s.heroX, wish: sv.progress.wishCount });
    assert.equal(errs.length, 0, 'runtime errors: ' + errs.slice(0, 4).join(' | ')); pass('legacy migration suite: zero page/console errors');
  } catch (e) { report.errors.push({ suite: 'legacy-v1-import', message: e.stack || String(e), runtimeErrors: errs.slice(0, 6) }); console.error('FAIL legacy-v1-import:', e.message); try { await page.screenshot({ path: path.join(SHOTS, 'fail-m1-legacy.png') }); } catch { /* ignore */ } }
  await ctx.close();
}

// ============================================================= PORTRAIT PHONE: new opponent model on touch =============================================================
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); const errs = []; attachErrors(page, errs);
  try {
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForFunction(() => window.__XX__?.getState().booted, null, { timeout: 20000 }); await sleep(500);
    await page.tap('#btnTitlePrimary'); await waitScreen(page, 'explore'); await sleep(750);
    // test-only teleport to the rabbit's side (bypasses the walking barrier for this viewport check)
    await page.evaluate(() => window.__XX__.teleport(655)); await sleep(450); let s = await st(page); assert.equal(s.near, 'lingling-windmill'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '和铃铃兔打个招呼');
    await page.tap('#exploreCta'); await waitScreen(page, 'battle'); await waitPhase(page, 'choose'); await sleep(650);
    assert.equal(await page.locator('#hud-battle .opp-name').innerText(), '铃铃兔'); await page.screenshot({ path: path.join(SHOTS, 'm1-portrait-rabbit-choose.png') });
    await page.tap('[data-action="skill-enhanced"]'); await waitPhase(page, 'quiz'); await sleep(500); await page.screenshot({ path: path.join(SHOTS, 'm1-portrait-rabbit-quiz.png') });
    const bounds = await page.evaluate(() => Array.from(document.querySelectorAll('.option-btn')).map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
    assert.equal(bounds.length, 4); assert.ok(bounds.every(b => b[2] >= 44 && b[3] >= 44 && b[0] >= 0 && b[0] + b[2] <= 391), 'options must stay >=44px and on-screen: ' + JSON.stringify(bounds));
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); assert.equal(noOverflow, true);
    for (let guard = 0; guard < 22; guard++) { s = await st(page); if (s.phase === 'success') break; if (s.phase === 'choose') await page.tap('[data-action="skill-basic"]'); else if (s.phase === 'feedback') await page.tap('[data-action="continue-feedback"]'); else if (s.phase === 'invite-intro') await page.tap('[data-action="invite-start"]'); else if (s.phase === 'quiz') { s = await st(page); await page.tap(`.option-btn[data-index="${s.question.answer}"]`); } await sleep(450); }
    s = await st(page); assert.equal(s.phase, 'success'); const sv = await save(page); assert.equal(sv.progress.spirits['lingling-rabbit'].friend, true); assert.equal(sv.progress.wishCount, 1);
    await page.screenshot({ path: path.join(SHOTS, 'm1-portrait-rabbit-success.png') });
    await page.tap('[data-action="back-explore"]'); await waitScreen(page, 'explore'); await sleep(700); assert.equal(await page.locator('#wishCount').innerText(), '1 / 3'); assert.equal(await page.locator('#exploreCtaLabel').innerText(), '再和铃铃兔玩一次');
    pass('portrait 390×844: rabbit HUD/quiz/options ≥44px and no overflow; battle → friendship → wish 1/3 → CTA', { bounds });
    assert.equal(errs.length, 0, 'runtime errors: ' + errs.slice(0, 4).join(' | ')); pass('portrait rabbit suite: zero page/console errors');
  } catch (e) { report.errors.push({ suite: 'portrait-rabbit', message: e.stack || String(e), runtimeErrors: errs.slice(0, 6) }); console.error('FAIL portrait-rabbit:', e.message); try { await page.screenshot({ path: path.join(SHOTS, 'fail-m1-portrait.png') }); } catch { /* ignore */ } }
  await ctx.close();
}

await browser.close();
report.endedAt = new Date().toISOString(); report.ok = report.errors.length === 0;
fs.writeFileSync(path.join(QA, 'e2e-m1-report.json'), JSON.stringify(report, null, 2));
console.log('M1 E2E', report.ok ? 'ALL PASS' : 'FAILURES', 'tests:', report.tests.length, 'errors:', report.errors.length);
if (report.errors.length) process.exitCode = 1;
