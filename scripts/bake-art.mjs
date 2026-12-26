// Bake code-generated pixel art assets (rebuilt Windbell Sparrow, Lulu world sprite, HUD icons, world FX).
// Source: tools/art/bake.html + vendor pixel generators. No AI generation is used.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'assets', 'pixel');
const EXTRA = path.join(OUT, 'extra');
const ICONS = path.join(OUT, 'icons');
fs.mkdirSync(EXTRA, { recursive: true });
fs.mkdirSync(ICONS, { recursive: true });
const OPEN = path.join(OUT, 'open'); fs.mkdirSync(OPEN, { recursive: true });

function findPlaywright() {
  const candidates = ['playwright', 'C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright'];
  for (const c of candidates) { try { return require(c); } catch (e) { /* next */ } }
  throw new Error('Playwright not found; install playwright or set it in node_modules');
}
const { chromium } = findPlaywright();

function saveDataUrl(file, dataUrl) {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  fs.writeFileSync(file, buf);
  return buf.length;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(path.join(ROOT, 'tools', 'art', 'bake.html')).href, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.BAKE);

// Windbell Sparrow — rebuilt with unmistakable bird anatomy
const sheet = await page.evaluate(() => BAKE.sparrowSheet());
console.log('sparrow-v2 sheet', saveDataUrl(path.join(EXTRA, 'sparrow-v2-sheet.png'), sheet), 'bytes');
for (let i = 0; i < 4; i++) {
  const d = await page.evaluate(i => BAKE.sparrowFrame(i), i);
  saveDataUrl(path.join(EXTRA, `sparrow-v2-frame-${i}.png`), d);
}
// Lulu world sprite
const lulu = await page.evaluate(() => BAKE.luluWorld());
saveDataUrl(path.join(EXTRA, 'lulu-world.png'), lulu);
// M1 first-batch wild spirits: bellflower rabbit & star-lantern owl (world + two battle frames each)
const m1Files = [];
for (const [file, fn, arg] of [
  ['rabbit-world.png', 'rabbitWorld', 0], ['rabbit-battle-idle.png', 'rabbitBattle', 0], ['rabbit-battle-bob.png', 'rabbitBattle', 1],
  ['owl-world.png', 'owlWorld', 0], ['owl-battle-idle.png', 'owlBattle', 0], ['owl-battle-bob.png', 'owlBattle', 1],
]) { const d = await page.evaluate(([name, a]) => BAKE[name](a), [fn, arg]); saveDataUrl(path.join(EXTRA, file), d); m1Files.push(file); }
console.log('M1 spirit models baked:', m1Files.join(', '));
// M2 open-world species: rare Star-Tail Fox & legendary Star-Antler Deer
const m2Files = [];
for (const [file, fn, arg] of [
  ['starfox-world.png', 'foxWorld', 0], ['starfox-battle-idle.png', 'foxBattle', 0], ['starfox-battle-bob.png', 'foxBattle', 1],
  ['stardeer-world.png', 'deerWorld', 0], ['stardeer-battle-idle.png', 'deerBattle', 0], ['stardeer-battle-bob.png', 'deerBattle', 1],
]) { const d = await page.evaluate(([name, a]) => BAKE[name](a), [fn, arg]); saveDataUrl(path.join(EXTRA, file), d); m2Files.push(file); }
console.log('M2 spirit models baked:', m2Files.join(', '));
// M3 open-world species: Cloud Wool Sheep, Moon-Lantern Fish & Chestnut Quill Hedgehog
const m3Files = [];
for (const [file, fn, arg] of [
  ['yunmian-world.png', 'yunmianWorld', 0], ['yunmian-battle-idle.png', 'yunmianIdle', 0], ['yunmian-battle-bob.png', 'yunmianBob', 0],
  ['xingpao-world.png', 'xingpaoWorld', 0], ['xingpao-battle-idle.png', 'xingpaoIdle', 0], ['xingpao-battle-bob.png', 'xingpaoBob', 0],
  ['liliwei-world.png', 'liliweiWorld', 0], ['liliwei-battle-idle.png', 'liliweiIdle', 0], ['liliwei-battle-bob.png', 'liliweiBob', 0],
]) { const d = await page.evaluate(([name, a]) => BAKE[name](a), [fn, arg]); saveDataUrl(path.join(EXTRA, file), d); m3Files.push(file); }
console.log('M3 spirit models baked:', m3Files.join(', '));
// Open-world map (1600×960) + its matching collision grid, generated from the same layout pass.
const open = await page.evaluate(() => BAKE.openWorld());
const openBytes = saveDataUrl(path.join(OPEN, 'xingya-open-world.png'), open.png);
fs.writeFileSync(path.join(OPEN, 'open-world-collision.json'), JSON.stringify({ ...open.collision, meta: open.meta }, null, 2));
console.log('open world baked', openBytes, 'bytes; tiles', open.meta.totalTiles, 'blocked', open.meta.blockedTiles, 'trees', open.meta.treeCount);
// HUD icons (16x16 pixel)
const icons = await page.evaluate(() => BAKE.icons());
for (const [name, dataUrl] of Object.entries(icons)) saveDataUrl(path.join(ICONS, `${name}.png`), dataUrl);
const sparrowMeta = await page.evaluate(() => ({ w: PixelExtra.SW, h: PixelExtra.SH }));
// World animation frames
const ex = await page.evaluate(() => BAKE.worldExtras());
ex.rotor.forEach((d, i) => saveDataUrl(path.join(EXTRA, `rotor-${i}.png`), d));
ex.grass.forEach((d, i) => saveDataUrl(path.join(EXTRA, `grass-${i}.png`), d));
ex.flowers.forEach((d, i) => saveDataUrl(path.join(EXTRA, `flower-${i}.png`), d));
ex.butterflies.forEach((v, vi) => v.forEach((d, i) => saveDataUrl(path.join(EXTRA, `butterfly-${vi}-${i}.png`), d)));
const worldMeta = {
  sparrow: { file: 'extra/sparrow-v2-sheet.png', frameWidth: sparrowMeta.w, frameHeight: sparrowMeta.h, frames: 4, note: 'Rebuilt Windbell Sparrow (M0). Side-profile bird: separate head, two-part orange beak, white eye, swept crest, layered wing feathers, forked tail, brass bell.' },
  luluWorld: { file: 'extra/lulu-world.png', w: 42, h: 34 },
  icons: Object.keys(icons),
  worldFx: { rotorCount: ex.rotor.length, rotorOrigin: ex.rotorOrigin, rotorHub: ex.rotorHub, grassCount: ex.grass.length, flowerCount: ex.flowers.length, butterflyVariants: ex.butterflies.length, tallGrass: ex.tallGrass, flowerPatches: ex.flowerPatches, butterfliesPos: ex.butterfliesPos, starMotes: ex.starMotes },
  errors
};
fs.writeFileSync(path.join(OUT, 'extra-meta.json'), JSON.stringify(worldMeta, null, 2));
console.log('world fx counts', { rotor: ex.rotor.length, grass: ex.grass.length, flowers: ex.flowers.length, butterflies: ex.butterflies.length }, 'icons', Object.keys(icons).join(','));
console.log('errors', errors.length, errors.join(' | ').slice(0, 300));
await browser.close();
if (errors.length) process.exitCode = 1;
