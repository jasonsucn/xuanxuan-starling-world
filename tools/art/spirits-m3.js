/* Open-world species expansion (M3): code-pixel Cloud Wool Sheep (绵云咩, common dew),
 * Moon-Lantern Fish (星泡鱼, uncommon dew) & Chestnut Quill Hedgehog (栗栗猬, rare leaf).
 * Same design-unit painter as spirits-m1.js / spirits-m2.js: crisp world sprite + two larger battle
 * frames redrawn from the same shapes. No AI images are used.
 *
 * Recognizability gate: sheep = scalloped cloud-wool body + four stubby legs + curled horns + woolly forehead + star bell;
 * fish = circular plump moon-lantern body + glowing antenna bulb + big forked fan tail + side fin + bubbles;
 * hedgehog = layered spiky dome of chestnut/leaf quills + pointed snout + small round ears + four tiny paws. */
(function (global) {
  'use strict';
  const { painter, pixelStar } = global.PixelM1;
  const YUNMIAN_W = [54, 44], YUNMIAN_B = [86, 70];
  const XINGPAO_W = [54, 44], XINGPAO_B = [86, 70];
  const LILIWEI_W = [54, 44], LILIWEI_B = [86, 70];
  const YUNMIAN_K = YUNMIAN_B[0] / YUNMIAN_W[0];
  const XINGPAO_K = XINGPAO_B[0] / XINGPAO_W[0];
  const LILIWEI_K = LILIWEI_B[0] / LILIWEI_W[0];

  // ============================================================ 绵云咩 · cloud wool sheep ============================================================
  const YM = {
    out: '#28304d', outSoft: '#4b5878',
    woolDeep: '#a8bee0', woolShade: '#d0e0f4', wool: '#f1f7ff', woolLight: '#ffffff', woolHi: '#fbfdff',
    woolDew: '#cfe9f8',
    faceOut: '#49363b', faceShade: '#dfb28b', face: '#ffdfb8', faceLight: '#fff2dd', faceHi: '#fffdf3',
    hornOut: '#6b4a2b', hornDark: '#a97a45', horn: '#e2b775', hornLight: '#ffe1a6', hornHi: '#fff4d4',
    earIn: '#f2b0b0', earInLight: '#ffd9d6',
    eye: '#26233c', eyeLight: '#4c4670', eyeHi: '#ffffff', nose: '#c97e78', mouth: '#6f4a4a', blush: '#f6a8a8',
    leg: '#c8a47a', legShade: '#9e7a5a', hoof: '#473a52', hoofHi: '#6b5873',
    ribbonDark: '#1c6b78', ribbon: '#2ea4ae', ribbonLight: '#93eadc',
    goldDark: '#9c6528', gold: '#ffcb52', goldLight: '#fff0a1', goldHi: '#fffbe0',
    sparkle: '#dff6ff'
  };

  /** Short stubby sheep leg with a wool cuff and dark hoof. */
  function sheepLeg(T, x, y, near) {
    T.rect(x - 2.0, y, 4.0, 6.4, YM.out);
    T.rect(x - 1.25, y + 0.6, 2.5, 5.2, near ? YM.leg : YM.legShade);
    T.rect(x - 2.3, y + 5.4, 4.6, 2.6, YM.out);
    T.rect(x - 1.6, y + 5.8, 3.2, 1.8, YM.hoof);
    T.rect(x - 1.0, y + 5.8, 1.4, 0.65, YM.hoofHi, 0.85);
  }

  /** Small spiral ram horn (dark curl hole + warm gold rim) sitting on the sheep's crown. */
  function curledHorn(T, cx, cy, flip, r) {
    const s = r || 1;
    T.ellipse(cx, cy, 3.5 * s, 3.2 * s, YM.hornOut);
    T.ellipse(cx, cy, 2.7 * s, 2.4 * s, YM.hornDark);
    T.ellipse(cx + (flip ? 0.35 : -0.35), cy + 0.05, 2.1 * s, 1.85 * s, YM.horn);
    T.ellipse(cx + (flip ? -0.65 : 0.65), cy + 0.3 * s, 1.15 * s, 1.0 * s, YM.hornOut);
    T.ellipse(cx + (flip ? -0.7 : 0.7), cy + 0.3 * s, 0.5 * s, 0.45 * s, YM.faceShade);
    T.ellipse(cx - 0.9 * s, cy - 1.15 * s, 0.9 * s, 0.55 * s, YM.hornLight, 0.9);
    T.set(cx - 1.15 * s, cy - 1.4 * s, YM.hornHi);
  }

  /** One cloud-wool puff with its own crisp dark scalloped edge, shadow rim and bright top highlight. */
  function woolPuff(T, x, y, rx, ry, bright) {
    T.ellipse(x, y, rx + 0.6, ry + 0.6, YM.out);
    T.ellipse(x + 0.2, y + 1.0, rx - 0.45, ry - 0.45, YM.woolDeep);
    T.ellipse(x, y, rx - 0.85, ry - 0.85, YM.wool);
    if (bright) {
      T.ellipse(x - 1.0, y - 1.15, rx * 0.56, ry * 0.45, YM.woolLight, 0.9);
      T.ellipse(x - 1.35, y - 1.65, rx * 0.26, ry * 0.19, YM.woolHi, 0.95);
    } else {
      T.ellipse(x - 0.8, y - 0.9, rx * 0.42, ry * 0.32, YM.woolShade, 0.85);
    }
  }

  function drawYunmianDesign(T, phase) {
    const C = YM; const P = phase ? 1 : 0;
    const bob = P ? -0.9 : 0;           // head, ears, horns, bell rise gently
    const woolBob = P ? -0.45 : 0;      // cloud-wool body breathes subtly
    const tailWag = P ? 1.0 : 0;

    // far pair of stubby legs (behind the body)
    sheepLeg(T, 12.5, 34.2, false);
    sheepLeg(T, 29.5, 34.2, false);

    // little fluffy pom-pom tail (left, wags between frames)
    const tx = 5.6 - tailWag * 0.4, ty = 26.4 + woolBob - tailWag * 0.35;
    T.ellipse(tx, ty, 4.1, 3.9, C.out);
    T.ellipse(tx, ty, 3.05, 2.85, C.woolDeep);
    T.ellipse(tx - 0.3, ty - 0.35, 2.35, 2.15, C.wool);
    T.ellipse(tx - 0.9, ty - 1.1, 1.15, 0.95, C.woolLight, 0.9);

    // ********** SCALLOPED CLOUD-WOOL BODY **********
    // Painted back row -> middle row -> lower row so each puff's dark rim shows as a scallop contour.
    const backPuffs = [[14.2, 20.0, 6.2, 6.0], [22.2, 16.6, 6.9, 6.4], [30.0, 17.6, 6.3, 6.1]];
    const midPuffs = [[10.5, 26.4, 6.2, 6.0], [18.6, 24.7, 7.1, 6.7], [27.4, 24.8, 7.1, 6.7], [34.2, 25.8, 5.6, 5.6]];
    const lowPuffs = [[14.0, 30.6, 5.9, 5.3], [22.4, 31.0, 6.5, 5.5], [30.8, 31.0, 6.1, 5.3]];
    for (const [x, y, rx, ry] of backPuffs) woolPuff(T, x, y + woolBob, rx, ry, true);
    for (const [x, y, rx, ry] of midPuffs) woolPuff(T, x, y + woolBob, rx, ry, true);
    for (const [x, y, rx, ry] of lowPuffs) woolPuff(T, x, y + woolBob, rx, ry, false);
    // subtle cool dew tint on the wool belly + a few crisp cloud sparkles
    T.ellipse(21.5, 29.4 + woolBob, 9.5, 4.2, C.woolDew, 0.22);
    T.set(19.4 + P * 0.4, 12.0 + woolBob, C.sparkle, 0.95);
    T.set(28.2, 13.0 + woolBob - P * 0.4, C.woolLight);
    T.set(11.4 - P * 0.4, 22.2 + woolBob, C.sparkle, 0.9);

    // near pair of stubby legs (in front, clearly separated from the far pair)
    sheepLeg(T, 18.5, 35.2, true);
    sheepLeg(T, 35.5, 35.0, true);

    // ********** HEAD, EARS, CURLHORNS & STAR BELL **********
    // floppy ears (left ear over the wool, right ear sticking out cleanly)
    T.poly([[37.2, 21.0 + bob], [31.0, 18.4 + bob], [28.8, 21.2 + bob], [31.8, 24.4 + bob], [37.0, 24.2 + bob]], C.out);
    T.poly([[36.5, 21.6 + bob], [31.8, 19.6 + bob], [30.2, 21.3 + bob], [32.4, 23.4 + bob], [36.5, 23.3 + bob]], C.faceShade);
    T.poly([[35.0, 21.8 + bob], [31.9, 20.5 + bob], [31.2, 21.5 + bob], [32.8, 22.8 + bob]], C.earIn);
    T.poly([[47.0, 20.4 + bob], [52.8, 18.2 + bob], [53.4, 22.0 + bob], [49.8, 25.0 + bob], [46.2, 23.2 + bob]], C.out);
    T.poly([[47.2, 21.1 + bob], [51.9, 19.4 + bob], [52.2, 21.7 + bob], [49.4, 23.8 + bob], [47.0, 22.6 + bob]], C.face);
    T.poly([[47.8, 21.5 + bob], [51.4, 20.3 + bob], [51.1, 22.0 + bob], [49.2, 23.0 + bob]], C.earIn);

    // head dome + long gentle sheep muzzle (facing three-quarter right)
    T.ellipse(42.5, 24.6 + bob, 7.5, 6.5, C.faceOut);
    T.ellipse(42.5, 24.3 + bob, 6.5, 5.5, C.face);
    T.ellipse(41.5, 22.3 + bob, 4.4, 3.1, C.faceLight, 0.92);
    T.ellipse(40.7, 21.1 + bob, 2.0, 1.15, C.faceHi, 0.9);
    T.poly([[45.4, 25.0 + bob], [51.5, 26.2 + bob], [51.3, 30.2 + bob], [47.4, 31.4 + bob], [43.4, 29.2 + bob]], C.faceOut);
    T.poly([[46.0, 25.8 + bob], [50.7, 26.8 + bob], [50.5, 29.4 + bob], [47.3, 30.5 + bob], [44.4, 28.9 + bob]], C.faceLight);
    T.ellipse(47.6, 27.0 + bob, 2.1, 0.9, C.faceHi, 0.75);
    // soft pink nose + tiny smile
    T.poly([[49.8, 27.4 + bob], [51.3, 27.4 + bob], [50.5, 28.8 + bob]], C.faceOut);
    T.poly([[50.15, 27.65 + bob], [51.0, 27.65 + bob], [50.5, 28.5 + bob]], C.nose);
    T.line(50.4, 28.9 + bob, 48.8, 29.7 + bob, C.mouth, 0.9, 0.55);
    T.line(48.8, 29.7 + bob, 47.3, 29.1 + bob, C.mouth, 0.9, 0.5);
    // gentle eyes: far eye smaller, near eye larger with catchlight
    T.ellipse(39.2, 24.1 + bob, 1.35, 1.95, C.faceOut); T.ellipse(39.2, 24.0 + bob, 0.9, 1.45, C.eye); T.set(38.9, 23.3 + bob, C.eyeHi);
    T.ellipse(45.4, 23.5 + bob, 2.15, 2.6, C.faceOut); T.ellipse(45.4, 23.4 + bob, 1.65, 2.1, C.eye);
    T.ellipse(44.8, 22.5 + bob, 0.7, 0.9, C.eyeHi); T.set(46.0, 24.3 + bob, C.eyeLight, 0.9);
    T.line(43.6, 20.9 + bob, 44.4, 20.5 + bob, C.faceOut, 0.85, 0.5);
    // rosy cheeks
    T.ellipse(40.5, 27.0 + bob, 1.85, 1.05, C.blush, 0.78); T.ellipse(48.0, 27.2 + bob, 1.65, 0.95, C.blush, 0.72);
    // woolly forehead tuft (three small cloud puffs on the crown, below the horns)
    for (const [fx, fy, r] of [[39.4, 19.2, 2.35], [42.8, 18.2, 2.7], [46.1, 19.2, 2.25]]) {
      T.ellipse(fx, fy + bob, r + 0.5, r + 0.4, C.out);
      T.ellipse(fx, fy + bob, r - 0.15, r - 0.25, C.wool);
      T.ellipse(fx - 0.45, fy + bob - 0.55, r * 0.45, r * 0.3, C.woolLight, 0.92);
    }
    // two small curled horns sitting clearly on top of the head crown
    curledHorn(T, 38.7, 15.8 + bob, true, 0.86);
    curledHorn(T, 45.7, 15.2 + bob, false, 0.96);

    // dew-teal neck ribbon + small golden star bell (under the jaw, clear of the face)
    const ny = 31.6 + bob * 0.55;
    T.ellipse(37.6, ny, 4.8, 1.9, C.ribbonDark);
    T.ellipse(37.6, ny - 0.2, 4.2, 1.4, C.ribbon);
    T.line(34.8, ny - 0.4, 40.2, ny - 0.5, C.ribbonLight, 0.85, 0.55);
    const bx = 37.8, by = 35.6 + bob * 0.6;
    T.line(bx, ny + 1.0, bx, by - 2.5, C.goldDark, 0.9, 0.8);
    T.ellipse(bx, by, P ? 4.2 : 3.4, P ? 4.0 : 3.3, C.goldLight, P ? 0.22 : 0.14);
    pixelStar(T, bx, by, 2.75, C.out);
    pixelStar(T, bx, by, 2.05, C.gold);
    pixelStar(T, bx, by - 0.1, 1.1, C.goldLight);
    T.set(bx - 0.1, by - 0.5, C.goldHi);
    T.set(bx + 1.0, by + 1.0, C.goldDark, 0.9);
  }

  // ============================================================ 星泡鱼 · moon-lantern fish ============================================================
  const XP = {
    out: '#1b3550', outSoft: '#375b78',
    bodyDark: '#2b789e', body: '#48b2cf', bodyLight: '#8ee3e6', bodyHi: '#d7fff6',
    belly: '#fff3c6', bellyShade: '#e5d3a0',
    rib: '#2d8dae', ribLight: '#b6f3ee',
    fin: '#57c2d6', finDark: '#2b89a8', finLight: '#b4f2ec', finHi: '#eafffb',
    lantern: '#ffd85e', lanternLight: '#fff2a8', lanternHi: '#fffde8', lanternGlow: '#ffe98a',
    eyeOut: '#1b2845', eye: '#2b365c', iris: '#ffd370', eyeHi: '#ffffff', blush: '#ff9fae', mouth: '#b85f6e',
    bubble: '#d9fbff', bubbleShade: '#7bc8dd'
  };

  function bubble(T, x, y, r) {
    T.ellipse(x, y, r + 0.25, r + 0.25, XP.outSoft, 0.92);
    T.ellipse(x, y, r - 0.55, r - 0.55, XP.bubble, 0.85);
    T.set(x - r * 0.4, y - r * 0.45, XP.eyeHi);
  }

  function drawXingpaoDesign(T, phase) {
    const C = XP; const P = phase ? 1 : 0;
    const bob = P ? -0.7 : 0;
    const sway = P ? 1.4 : 0;       // tail sweep
    const flap = P ? 1.2 : 0;       // side fin flap

    // ********** BIG FORKED FAN TAIL (left) **********
    const tailOut = [[16.4, 21.4 + bob * 0.3], [10.2, 14.8 + sway * 0.5], [3.2, 11.0 + sway], [5.5, 19.0 + sway * 0.5],
      [9.8, 25.8], [5.5, 32.6 - sway * 0.5], [3.2, 40.4 - sway], [10.2, 36.6 - sway * 0.5], [16.4, 30.4 + bob * 0.3]];
    const tailIn = [[15.4, 22.4 + bob * 0.3], [10.4, 16.6 + sway * 0.5], [5.4, 13.6 + sway], [7.2, 19.6 + sway * 0.5],
      [10.5, 25.8], [7.2, 32.0 - sway * 0.5], [5.4, 37.8 - sway], [10.4, 34.8 - sway * 0.5], [15.4, 29.4 + bob * 0.3]];
    T.poly(tailOut, C.out);
    T.poly(tailIn, C.fin);
    T.poly([[14.6, 23.4 + bob * 0.3], [10.4, 18.6 + sway * 0.5], [7.2, 15.6 + sway], [9.0, 21.0 + sway * 0.5], [11.4, 25.8], [9.0, 30.6 - sway * 0.5], [7.2, 35.8 - sway], [10.4, 32.8 - sway * 0.5], [14.6, 28.4 + bob * 0.3]], C.finLight, 0.78);
    T.line(15.2, 25.6, 5.0 + sway * 0.6, 13.8 + sway, C.finDark, 0.85, 0.65);
    T.line(15.2, 25.8, 6.8 + sway * 0.3, 19.8 + sway * 0.5, C.finHi, 0.85, 0.55);
    T.line(15.2, 26.0, 6.8 - sway * 0.3, 32.0 - sway * 0.5, C.finHi, 0.85, 0.55);
    T.line(15.2, 26.2, 5.0 - sway * 0.6, 37.4 - sway, C.finDark, 0.85, 0.65);
    T.set(4.4 + sway, 12.6 + sway, C.finHi); T.set(4.4 - sway, 38.8 - sway, C.finHi);

    // scalloped dorsal fin on top of the round body
    T.poly([[21.5, 15.4 + bob * 0.4], [24.5, 8.2 + bob * 0.5], [28.0, 12.6 + bob * 0.4], [31.8, 6.4 + bob * 0.5], [35.4, 13.2 + bob * 0.4], [37.0, 16.2 + bob * 0.4]], C.out);
    T.poly([[22.8, 15.0 + bob * 0.4], [24.9, 10.2 + bob * 0.5], [28.0, 13.4 + bob * 0.4], [31.8, 8.8 + bob * 0.5], [34.4, 13.6 + bob * 0.4], [35.6, 15.6 + bob * 0.4]], C.fin);
    T.line(24.9, 14.4 + bob * 0.4, 24.9, 10.8 + bob * 0.5, C.finLight, 0.9, 0.6);
    T.line(31.8, 14.4 + bob * 0.4, 31.8, 9.4 + bob * 0.5, C.finLight, 0.9, 0.6);
    // small lower pelvic fins
    T.poly([[23.5, 36.0 + bob * 0.4], [25.5, 42.0 + bob * 0.4], [29.0, 38.4 + bob * 0.4], [32.5, 42.0 + bob * 0.4], [34.5, 36.0 + bob * 0.4]], C.out);
    T.poly([[24.6, 36.0 + bob * 0.4], [25.8, 40.2 + bob * 0.4], [29.0, 37.2 + bob * 0.4], [32.2, 40.2 + bob * 0.4], [33.4, 36.0 + bob * 0.4]], C.fin);
    T.line(25.8, 36.8 + bob * 0.4, 25.8, 39.6 + bob * 0.4, C.finHi, 0.85, 0.55);
    T.line(32.2, 36.8 + bob * 0.4, 32.2, 39.6 + bob * 0.4, C.finHi, 0.85, 0.55);

    // ********** GLOWING ANTENNA BULB (moon-lantern) **********
    const lx = 39.4, ly = 5.2 + bob * 0.8;
    T.line(35.0, 14.6 + bob * 0.4, 37.6, 9.6 + bob * 0.6, C.out, 1, 2.6);
    T.line(37.6, 9.6 + bob * 0.6, lx, ly + 2.6, C.out, 1, 2.6);
    T.line(35.0, 14.6 + bob * 0.4, 37.6, 9.6 + bob * 0.6, C.body, 1, 1.3);
    T.line(37.6, 9.6 + bob * 0.6, lx, ly + 2.6, C.bodyLight, 1, 1.2);
    T.ellipse(lx, ly, P ? 6.4 : 5.4, P ? 6.2 : 5.2, C.lanternGlow, P ? 0.28 : 0.18);
    // tiny light rays around the glowing bulb
    T.set(lx - 5.4, ly - 2.2, C.lantern, 0.8); T.set(lx + 5.4, ly - 1.8, C.lantern, 0.8);
    T.set(lx - 4.4, ly + 4.4, C.lanternLight, 0.8); T.set(lx + 4.6, ly + 4.0, C.lanternLight, 0.8);
    T.ellipse(lx, ly, 4.0, 3.9, C.out);
    T.ellipse(lx, ly, 3.05, 3.0, C.lantern);
    T.ellipse(lx - 0.5, ly - 0.6, 1.9, 1.8, C.lanternLight, 0.95);
    pixelStar(T, lx - 0.3, ly - 0.4, 1.25, C.lanternHi);
    T.set(lx - 0.6, ly - 0.9, C.eyeHi);

    // ********** CIRCULAR PLUMP MOON-LANTERN BODY **********
    const cx = 28.0, cy = 26.0 + bob * 0.4;
    T.ellipse(cx, cy, 14.8, 13.6, C.out);
    T.ellipse(cx, cy, 13.6, 12.4, C.bodyDark);
    T.ellipse(cx - 0.4, cy - 0.5, 12.2, 11.1, C.body);
    T.ellipse(cx - 1.6, cy - 2.2, 8.4, 6.8, C.bodyLight, 0.72);
    T.ellipse(cx - 2.4, cy - 3.4, 4.6, 3.5, C.bodyHi, 0.65);
    // warm glowing lantern belly
    T.ellipse(cx + 1.2, cy + 6.4, 9.2, 5.0, C.bellyShade, 0.75);
    T.ellipse(cx + 1.0, cy + 5.8, 8.2, 4.2, C.belly, 0.92);
    T.ellipse(cx + 0.5, cy + 4.8, 5.0, 2.1, C.lanternHi, 0.55);
    // curved lantern ribs across the round body
    T.line(21.8, cy - 11.4, 20.4, cy + 10.2, C.rib, 0.28, 0.65);
    T.line(22.4, cy - 11.2, 21.0, cy + 10.0, C.ribLight, 0.42, 0.5);
    T.line(29.8, cy - 12.6, 31.4, cy + 11.0, C.rib, 0.22, 0.6);
    T.line(30.4, cy - 12.4, 32.0, cy + 10.8, C.ribLight, 0.35, 0.5);
    T.line(16.6, cy + 1.0, 39.4, cy + 1.0, C.ribLight, 0.18, 0.5);
    // tiny glowing star lights inside the lantern body
    pixelStar(T, 21.0, cy - 3.6, 1.15, P ? C.lanternHi : C.lanternLight);
    pixelStar(T, 25.4, cy + 2.4, 0.9, C.lanternLight, 0.95);
    T.set(22.0, cy - 4.0, C.eyeHi); T.set(25.6, cy + 2.0, C.eyeHi, 0.9);
    T.set(15.6, cy - 4.2, C.bodyHi, 0.85); T.set(18.0, cy - 8.0, C.bodyHi, 0.8); T.set(20.8, cy - 9.6, C.bodyHi, 0.7);

    // gill arc + fan-shaped side (pectoral) fin
    T.line(32.2, cy - 4.6, 30.4, cy + 5.4, C.rib, 0.8, 0.75);
    T.line(31.6, cy - 4.4, 29.8, cy + 5.2, C.ribLight, 0.65, 0.5);
    T.poly([[31.2, cy + 1.0], [39.0, cy + 3.4 + flap], [40.2, cy + 8.6 + flap], [34.6, cy + 9.4 + flap * 0.6], [30.4, cy + 5.0]], C.out);
    T.poly([[31.8, cy + 1.8], [38.0, cy + 4.0 + flap], [38.8, cy + 7.8 + flap], [34.4, cy + 8.4 + flap * 0.6], [31.2, cy + 5.0]], C.fin);
    T.line(32.0, cy + 4.4, 37.8, cy + 4.2 + flap, C.finLight, 0.85, 0.6);
    T.line(31.8, cy + 5.2, 36.4, cy + 7.6 + flap, C.finHi, 0.8, 0.55);

    // big gentle round eye + cheek + little fish smile
    T.ellipse(35.6, cy - 3.6, 3.6, 3.65, C.out);
    T.ellipse(35.6, cy - 3.6, 2.95, 3.0, C.bodyHi);
    T.ellipse(36.1, cy - 3.5, 2.15, 2.35, C.eyeOut);
    T.ellipse(36.4, cy - 2.5, 0.85, 0.7, C.iris, 0.95);
    T.ellipse(34.9, cy - 4.7, 0.85, 1.0, C.eyeHi);
    T.set(37.0, cy - 2.1, C.eyeHi, 0.85);
    T.ellipse(39.4, cy + 2.0, 2.0, 1.2, C.blush, 0.72);
    // tiny pouty fish lips at the front edge
    T.poly([[40.9, cy + 1.2], [43.1, cy + 2.0], [42.7, cy + 4.2], [40.6, cy + 4.0]], C.out);
    T.poly([[41.2, cy + 1.9], [42.5, cy + 2.4], [42.2, cy + 3.6], [41.0, cy + 3.4]], C.mouth);
    T.set(41.2, cy + 2.0, C.blush, 0.8);

    // rising bubbles (outlined so they stay legible on any background; drift upward on the alternate frame)
    bubble(T, 46.6, 19.4 - P * 1.2, 2.35);
    bubble(T, 49.4, 13.2 - P * 1.0, 1.9);
    bubble(T, 44.8, 8.2 - P * 1.4, 1.6);
    bubble(T, 9.0, 7.8 - P * 1.0, 1.85);
  }

  // ============================================================ 栗栗猬 · chestnut quill hedgehog ============================================================
  const LW = {
    out: '#33201c', outSoft: '#5c3b2d',
    quillDark: '#6d3a26', quill: '#9b5332', quillMid: '#c07640', quillLight: '#e2a563', quillHi: '#f7d293',
    leafDark: '#4a7c3d', leaf: '#80c35e', leafLight: '#c0e88a',
    faceOut: '#5a3c2e', faceShade: '#ddb589', face: '#f6dfb9', faceLight: '#fff2d8', faceHi: '#fffdf0',
    earIn: '#e7a09e', earInLight: '#ffd2cd',
    eye: '#261a22', eyeLight: '#4e3842', eyeHi: '#ffffff', nose: '#322028', noseHi: '#6d525b', mouth: '#754d43', blush: '#ef9f9c',
    paw: '#c69a6d', pawShade: '#9e744f', pawHi: '#e9c79d', nail: '#5b3e38',
    dew: '#bceef5'
  };

  /** Pointed leaf-shaped quill with a dark outline, light edge stroke and optional green leaf tip. */
  function quill(T, bx, by, angDeg, len, w, base, hi, tip, tipPx) {
    const a = angDeg * Math.PI / 180;
    const dx = Math.cos(a), dy = Math.sin(a);
    const px = -dy, py = dx;
    const tx = bx + dx * len, ty = by + dy * len;
    const mx = bx + dx * len * 0.55, my = by + dy * len * 0.55;
    T.poly([[bx + px * w, by + py * w], [mx + px * w * 0.82, my + py * w * 0.82], [tx, ty], [mx - px * w * 0.82, my - py * w * 0.82], [bx - px * w, by - py * w]], LW.out);
    const iw = Math.max(0.5, w - 0.75), il = len - 0.9;
    T.poly([[bx + px * iw, by + py * iw], [mx + px * iw * 0.8, my + py * iw * 0.8], [bx + dx * il, by + dy * il], [mx - px * iw * 0.8, my - py * iw * 0.8], [bx - px * iw, by - py * iw]], base);
    T.line(bx + px * (w * 0.32), by + py * (w * 0.32), bx + dx * (len * 0.78) + px * (w * 0.16), by + dy * (len * 0.78) + py * (w * 0.16), hi, 0.88, 0.65);
    if (tip) {
      const tl = tipPx || 3.0, tw = w * 0.58;
      const sx = bx + dx * (len - tl), sy = by + dy * (len - tl);
      T.poly([[sx + px * tw, sy + py * tw], [tx - dx * 0.6, ty - dy * 0.6], [sx - px * tw, sy - py * tw]], tip);
    }
  }

  function hedgehogPaw(T, x, y, near) {
    T.ellipse(x, y, 3.4, 2.7, LW.out);
    T.ellipse(x, y - 0.15, 2.5, 1.85, near ? LW.paw : LW.pawShade);
    T.ellipse(x - 0.6, y - 0.7, 1.2, 0.65, LW.pawHi, 0.85);
    T.line(x + 0.4, y + 0.4, x + 0.6, y + 1.7, LW.nail, 0.85, 0.55);
    T.line(x + 1.6, y + 0.2, x + 1.8, y + 1.4, LW.nail, 0.85, 0.55);
  }

  function drawLiliweiDesign(T, phase) {
    const C = LW; const P = phase ? 1 : 0;
    const bob = P ? -0.6 : 0;
    const bristle = P ? 0.8 : 0;

    // far tiny paws
    hedgehogPaw(T, 15.0, 39.2, false);
    hedgehogPaw(T, 32.0, 39.4, false);

    // ********** SPIKY DOME OF LAYERED CHESTNUT / LEAF QUILLS **********
    T.ellipse(22.0, 30.2, 15.8, 11.4, C.out);
    T.ellipse(22.0, 30.4, 14.4, 10.0, C.quillDark);
    T.ellipse(22.8, 31.0, 12.6, 8.4, C.quill, 0.85);

    // back row: tall dark quills forming a sharp unmistakable hedgehog crown
    const backQuills = [
      [9.5, 29.0, -162, 10.0, 2.6, false], [11.0, 25.4, -146, 11.2, 2.8, true],
      [13.8, 22.2, -130, 11.6, 2.9, false], [17.4, 20.0, -114, 12.0, 3.0, false],
      [21.4, 19.0, -98, 12.2, 3.0, true], [25.4, 19.4, -82, 12.0, 2.9, false],
      [29.2, 21.0, -66, 11.2, 2.8, false], [32.4, 23.6, -50, 10.2, 2.7, true],
      [34.8, 26.4, -38, 9.0, 2.5, false]
    ];
    for (const [x, y, a, l, w, leaf] of backQuills) {
      quill(T, x, y, a, l + bristle, w, C.quillDark, C.quill, leaf ? C.leafDark : null, 3.4);
    }
    // middle row: warm chestnut quills with pale tips and a few leaf-green tips
    const midQuills = [
      [10.0, 31.4, -155, 8.6, 3.0, false], [13.0, 28.0, -138, 9.6, 3.1, true],
      [16.6, 25.4, -120, 10.0, 3.2, false], [20.6, 23.8, -104, 10.2, 3.2, false],
      [24.8, 24.0, -86, 9.8, 3.2, true], [28.6, 25.6, -68, 9.2, 3.1, false],
      [32.0, 28.0, -52, 8.4, 3.0, false]
    ];
    for (const [x, y, a, l, w, leaf] of midQuills) {
      quill(T, x, y, a, l + bristle * 0.7, w, C.quill, C.quillMid, leaf ? C.leaf : C.quillLight, 3.0);
    }
    // front row: shorter golden quills close to the face
    const frontQuills = [
      [11.5, 33.6, -150, 6.3, 3.0, false], [15.4, 30.8, -130, 7.0, 3.1, true],
      [19.6, 28.8, -110, 7.3, 3.2, false], [24.0, 28.4, -90, 7.3, 3.2, false],
      [28.2, 29.4, -70, 6.8, 3.1, false], [31.6, 31.6, -52, 6.2, 3.0, false]
    ];
    for (const [x, y, a, l, w, leaf] of frontQuills) {
      quill(T, x, y, a, l + bristle * 0.4, w, C.quillMid, C.quillHi, leaf ? C.leafLight : C.quillHi, 2.4);
    }

    // warm cream underside / belly fur below the quill skirt
    T.ellipse(24.0, 35.0, 11.8, 5.6, C.faceOut);
    T.ellipse(24.0, 34.7, 10.6, 4.6, C.faceShade);
    T.ellipse(25.2, 34.2, 8.6, 3.3, C.face);
    T.ellipse(25.6, 33.4, 5.2, 1.6, C.faceLight, 0.8);

    // near tiny paws (with a short cream foreleg connecting the front paw to the chest)
    T.rect(36.8, 33.2, 3.6, 6.2, C.out);
    T.rect(37.3, 33.4, 2.6, 5.8, C.faceShade);
    T.rect(37.6, 33.6, 1.4, 4.8, C.face, 0.8);
    hedgehogPaw(T, 21.5, 40.4, true);
    hedgehogPaw(T, 38.5, 40.2, true);

    // ********** POINTED SNOUT, ROUND EARS & CUTE FACE **********
    // clearly round ear with a warm pink inner, set high beside the face
    T.ellipse(36.0, 20.8 + bob, 4.0, 3.9, C.out);
    T.ellipse(36.0, 20.7 + bob, 3.0, 2.9, C.face);
    T.ellipse(36.2, 21.0 + bob, 1.9, 1.85, C.earIn);
    T.ellipse(35.7, 20.3 + bob, 0.9, 0.85, C.earInLight, 0.92);
    // little leaf sprout near the ear (leaf-element charm)
    T.line(33.8, 19.4 + bob, 32.8, 15.6 + bob, C.leafDark, 0.95, 0.85);
    T.poly([[32.8, 16.6 + bob], [29.8, 14.8 + bob], [30.4, 12.6 + bob], [33.4, 14.6 + bob]], C.out);
    T.poly([[32.7, 16.3 + bob], [30.4, 14.9 + bob], [30.8, 13.4 + bob], [33.0, 14.8 + bob]], C.leaf);
    T.line(31.0, 15.0 + bob, 32.4, 15.8 + bob, C.leafLight, 0.9, 0.55);
    T.set(31.8, 14.6 + bob + P * 0.3, C.dew, 0.95);

    // face dome
    T.ellipse(39.8, 27.8 + bob, 7.0, 6.4, C.out);
    T.ellipse(39.8, 27.5 + bob, 5.95, 5.35, C.faceShade);
    T.ellipse(39.6, 27.1 + bob, 5.2, 4.6, C.face);
    T.ellipse(38.4, 25.4 + bob, 3.2, 2.3, C.faceLight, 0.9);
    T.ellipse(37.8, 24.4 + bob, 1.5, 1.0, C.faceHi, 0.9);
    // long pointed hedgehog snout (right)
    T.poly([[42.4, 26.2 + bob], [51.8, 29.2 + bob], [52.4, 32.4 + bob], [47.0, 35.0 + bob], [40.8, 32.6 + bob]], C.out);
    T.poly([[42.8, 27.0 + bob], [51.0, 29.7 + bob], [51.4, 31.9 + bob], [46.8, 34.0 + bob], [41.4, 31.8 + bob]], C.face);
    T.poly([[43.2, 27.8 + bob], [50.0, 30.0 + bob], [49.0, 31.2 + bob], [43.0, 30.4 + bob]], C.faceLight);
    T.ellipse(46.2, 29.6 + bob, 2.4, 0.85, C.faceHi, 0.8);
    // shiny dark button nose at the tip
    T.ellipse(51.6, 30.0 + bob, 1.9, 1.65, C.out);
    T.ellipse(51.45, 29.85 + bob, 1.25, 1.05, C.nose);
    T.set(51.0, 29.4 + bob, C.noseHi);
    T.line(50.4, 32.0 + bob, 47.6, 33.2 + bob, C.mouth, 0.9, 0.6);
    T.line(47.6, 33.2 + bob, 46.2, 32.5 + bob, C.mouth, 0.9, 0.55);
    // bright round eye + rosy cheek
    T.ellipse(43.2, 26.5 + bob, 2.3, 2.75, C.out);
    T.ellipse(43.2, 26.4 + bob, 1.75, 2.2, C.eye);
    T.ellipse(42.6, 25.5 + bob, 0.75, 0.95, C.eyeHi);
    T.set(43.9, 27.4 + bob, C.eyeLight, 0.9);
    T.line(41.4, 23.8 + bob, 42.4, 23.4 + bob, C.out, 0.85, 0.5);
    T.ellipse(44.8, 30.4 + bob, 2.0, 1.15, C.blush, 0.72);
    T.set(47.4, 29.0 + bob, C.faceShade, 0.8); T.set(48.8, 29.6 + bob, C.faceShade, 0.75);
  }

  function drawYunmianWorld(S, phase) { drawYunmianDesign(painter(S, 1), phase || 0); }
  function drawYunmianBattle(S, phase) { drawYunmianDesign(painter(S, YUNMIAN_K), phase || 0); }
  function drawXingpaoWorld(S, phase) { drawXingpaoDesign(painter(S, 1), phase || 0); }
  function drawXingpaoBattle(S, phase) { drawXingpaoDesign(painter(S, XINGPAO_K), phase || 0); }
  function drawLiliweiWorld(S, phase) { drawLiliweiDesign(painter(S, 1), phase || 0); }
  function drawLiliweiBattle(S, phase) { drawLiliweiDesign(painter(S, LILIWEI_K), phase || 0); }

  global.PixelM3 = {
    YUNMIAN_W, YUNMIAN_B, XINGPAO_W, XINGPAO_B, LILIWEI_W, LILIWEI_B,
    YUNMIAN_K, XINGPAO_K, LILIWEI_K,
    drawYunmianDesign, drawXingpaoDesign, drawLiliweiDesign,
    drawYunmianWorld, drawYunmianBattle,
    drawXingpaoWorld, drawXingpaoBattle,
    drawLiliweiWorld, drawLiliweiBattle
  };
})(window);
