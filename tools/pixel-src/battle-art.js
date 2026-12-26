/* Battle diorama art for the code-generated pixel proof: wild spirit "露露蜗", Xuanxuan back sprite, Yaya front sprite + background.
 * All drawn with PixelCore.Surface primitives at 1x logical resolution (480x270); no AI images.
 */
(function (global) {
  'use strict';
  const { Surface, rng } = global.PixelCore;
  const E = global.PixelWorld.E;
  const BW = 480, BH = 270;

  const C = {
    out: '#273d34', outSoft: '#4b5a40', hairOut: '#2c211d',
    hairDark: '#4a2e26', hairMid: '#714836', hairLight: '#9d6a47', hairHi: '#cb9464',
    skin: '#ffddbb', skinLight: '#fff0d8', skinShade: '#e7b690', blush: '#f19c90', mouth: '#9d5144',
    capeOut: '#1f433a', capeDark: '#386d5b', capeMid: '#57927b', capeLight: '#82bca0', capeHi: '#b3dcc0', capeDeep: '#173730',
    cream: '#f4e2bf', creamLight: '#fff7e1', creamDark: '#d1b68a', creamShade: '#ad9067', creamOut: '#3f3026',
    gold: '#e6b557', goldLight: '#ffe592', goldDark: '#a87833', goldDeep: '#765128',
    boot: '#e4ad35', bootLight: '#ffe27f', bootDark: '#b27b29', bootDeep: '#80521e', sole: '#4c3727', cuff: '#f3e5c4',
    leather: '#8d5d3b', leatherDark: '#563828', leatherLight: '#bd8958',
    bodyOut: '#2b4635', bodyDark: '#7a986b', bodyShade: '#aabb84', bodyBase: '#c7d6a2', bodyLight: '#e5efbd', bodyHi: '#f7f9d9',
    belly: '#fbf0cc', bellyShade: '#e4ce9d', bellyDark: '#bd9f6d',
    shellOut: '#163a48', shellDark: '#205565', shellShade: '#2b7281', shellBase: '#45929c', shellMid: '#64afb1', shellLight: '#90d0c7', shellHi: '#caefe4', shellWhite: '#f5fdf5',
    leafDark: '#234a38', leafOut: '#183a30', leafShade: '#4c7a50', leafBase: '#77aa60', leafLight: '#a7d078', leafHi: '#d8ea97', dew: '#b1e9f0', dewLight: '#f4feff', dewShade: '#69b7cb',
    eye: '#332520', eyeWarm: '#6f4c36', eyeHi: '#fff8e9', pink: '#f0a095', pinkLight: '#ffc3b7'
  };
  function r(S, x, y, w, h, c, a) { S.rect(x, y, w, h, c, a); return S; }
  function dots(S, pts, c, a) { for (const p of pts) S.set(p[0], p[1], c, a); return S; }

  /* ================================================================
     露露蜗 — wild dew-shell star spirit (82 x 68 canvas, baseline ~y=64)
     ================================================================ */
  function drawSnail(S, oy, blink) {
    oy = oy || 0;
    const cx = 40;
    // ---------- foot & body (slug-like base) ----------
    S.ellipse(cx + 2, 59 + oy, 34, 8.5, C.out);
    S.ellipse(cx + 2, 58 + oy, 33, 7.2, C.bodyShade);
    S.ellipse(cx - 4, 57 + oy, 28, 7, C.bodyBase);
    // lower foot folds
    for (const [fx, fw] of [[22, 8], [38, 10], [54, 7]]) { S.ellipse(fx, 61 + oy, fw * 0.5, 2.2, C.out, 1); S.ellipse(fx, 60.5 + oy, fw * 0.4, 1.4, C.bodyShade); }
    S.hline(16, 56 + oy, 30, C.bodyLight, 0.9); S.hline(44, 55 + oy, 18, C.bodyLight, 0.7);
    // small slime glisten on tail tip
    S.set(69, 56 + oy, C.bodyHi); S.set(68, 57 + oy, C.bodyLight); S.set(70, 58 + oy, C.bodyHi);
    // body main hump under the shell
    S.ellipse(44, 51 + oy, 26, 11, C.out);
    S.ellipse(44, 50 + oy, 24.5, 9.5, C.bodyBase);
    S.ellipse(40, 47 + oy, 19, 6.5, C.bodyLight);
    S.dither(44, 50 + oy, 22, 8, C.bodyDark, 0.22, 0.55);
    r(S, 22, 56 + oy, 44, 2, C.bodyDark, 0.5);
    // ---------- head ----------
    // neck / cheek silhouette
    S.ellipse(28, 40 + oy, 19, 17, C.out);
    S.ellipse(28, 40 + oy, 17.2, 15, C.bodyBase);
    S.ellipse(23, 34 + oy, 12, 9.5, C.bodyLight);
    S.ellipse(20, 31 + oy, 7, 5, C.bodyHi);
    S.dither(35, 42 + oy, 10, 11, C.bodyDark, 0.22, 0.5);
    // cheeks
    S.ellipse(17, 48 + oy, 4.6, 3.1, C.pink, 0.92); S.ellipse(43, 47 + oy, 4.4, 3.0, C.pink, 0.92);
    r(S, 15, 47 + oy, 2, 1, C.pinkLight); r(S, 42, 46 + oy, 2, 1, C.pinkLight);
    // ---------- antennae (behind cap leaves) ----------
    // left antenna
    S.line(20, 29 + oy, 15, 21 + oy, C.leafOut, 1, 4); S.line(15, 21 + oy, 11, 15 + oy, C.leafOut, 1, 3);
    S.line(20, 29 + oy, 15, 21 + oy, C.bodyBase, 1, 2); S.line(15, 21 + oy, 11, 15 + oy, C.bodyLight, 1, 1);
    S.poly([[11, 15 + oy], [5, 13 + oy], [2, 8 + oy], [7, 8 + oy], [12, 11 + oy]], C.leafOut);
    S.poly([[10, 14 + oy], [6, 12 + oy], [4, 9 + oy], [8, 10 + oy], [11, 12 + oy]], C.leafBase);
    r(S, 6, 10 + oy, 3, 1, C.leafLight); S.set(5, 11 + oy, C.leafHi);
    // right antenna
    S.line(33, 27 + oy, 35, 18 + oy, C.leafOut, 1, 4); S.line(35, 18 + oy, 39, 11 + oy, C.leafOut, 1, 3);
    S.line(33, 27 + oy, 35, 18 + oy, C.bodyBase, 1, 2); S.line(35, 18 + oy, 39, 11 + oy, C.bodyLight, 1, 1);
    S.poly([[38, 12 + oy], [43, 8 + oy], [49, 7 + oy], [48, 11 + oy], [43, 14 + oy]], C.leafOut);
    S.poly([[39, 12 + oy], [43, 9 + oy], [47, 8 + oy], [46, 11 + oy], [43, 13 + oy]], C.leafBase);
    r(S, 43, 9 + oy, 3, 1, C.leafHi); S.set(45, 10 + oy, C.leafLight);
    // dewdrop at right tip
    S.ellipse(48, 14 + oy, 3.6, 4.4, C.dewShade); S.ellipse(48, 14 + oy, 2.7, 3.5, C.dew); S.ellipse(47, 13 + oy, 1.4, 1.8, C.dewLight); S.set(47, 12 + oy, '#ffffff'); S.set(50, 16 + oy, C.dewShade);
    // ---------- eyes & face ----------
    function eye(cxE, cyE, big) {
      if (blink) {
        S.ellipse(cxE, cyE + 1, 5.0, 4.7, C.eyeWarm, 0.35); S.hline(cxE - 4, cyE + 1, 9, C.eye, 1); S.set(cxE - 4, cyE, C.eye); S.set(cxE + 4, cyE, C.eye); S.set(cxE - 3, cyE + 2, C.eyeWarm); S.set(cxE + 3, cyE + 2, C.eyeWarm);
        return;
      }
      // dark socket + warm brown iris
      S.ellipse(cxE, cyE, 5.4, 6.6, C.eye);
      S.ellipse(cxE, cyE + 1.6, 4.2, 4.3, C.eyeWarm);
      S.ellipse(cxE, cyE + 1.8, 2.2, 2.4, '#3b2a23');
      // glassy highlights
      S.ellipse(cxE - 2.0, cyE - 2.6, 1.9, 2.1, C.eyeHi);
      S.ellipse(cxE + 2.1, cyE + 2.3, 1.1, 1.2, C.eyeHi);
      S.set(cxE + 2.4, cyE - 1.2, '#d6b997');
      // lower lash / lid
      S.hline(cxE - 3, cyE - 5, 6, C.out, 0.8); S.set(cxE - 5, cyE - 4, C.out); S.set(cxE + 5, cyE - 3, C.out);
    }
    eye(21, 41 + oy, true); eye(38, 40 + oy, true);
    // brows (gentle, curious expression)
    S.hline(17, 33 + oy, 6, C.leafDark); S.set(23, 32 + oy, C.leafDark); S.set(16, 34 + oy, C.leafDark);
    S.hline(35, 32 + oy, 6, C.leafDark); S.set(34, 33 + oy, C.leafDark); S.set(41, 31 + oy, C.leafDark);
    // mouth: small soft open smile
    const my = 50 + oy;
    S.ellipse(30, my, 5.4, 3.4, C.out);
    S.ellipse(30, my + 0.4, 4.4, 2.5, C.mouth);
    S.ellipse(30, my + 1.2, 3.1, 1.5, '#d98679');
    S.ellipse(30, my + 1.7, 1.8, 0.9, '#f3a598');
    S.set(25, my - 2, C.blush); S.set(35, my - 2, C.blush);

    // ---------- big dew-drop spiral shell ----------
    const sx = 53, sy = 36 + oy;
    S.ellipse(sx + 1, sy + 2, 27, 26, C.shellOut);
    // outer rim / base bands
    S.ellipse(sx, sy, 25.2, 24.4, C.shellShade);
    S.ellipse(sx - 1, sy - 1, 23.8, 23.0, C.shellBase);
    S.ellipse(sx - 3, sy - 3, 20.2, 19.2, C.shellMid);
    S.ellipse(sx - 7, sy - 7, 14.6, 13.2, C.shellLight);
    S.ellipse(sx - 10, sy - 10, 8.4, 7.2, C.shellHi);
    // shade lower-right crescent
    S.ellipse(sx + 8, sy + 9, 15, 12.5, C.shellDark, 0.75);
    S.dither(50, 48 + oy, 24, 14, C.shellDark, 0.3, 0.55);
    S.ellipse(sx + 13, sy + 14, 8.5, 5.6, C.shellOut, 0.75);
    // spiral — two-tone pixel coil from the umbilicus out to the rim
    const startA = -0.9, turns = 3.8 * Math.PI * 2; let prevX = sx - 2, prevY = sy - 1;
    for (let k = 1; k <= 120; k++) {
      const f = k / 120, a = startA + f * turns, rad = 1.8 + f * 19.0;
      const px = Math.round(sx - 4 + Math.cos(a) * rad), py = Math.round(sy - 1 + Math.sin(a) * rad * 0.94);
      S.line(prevX, prevY, px, py, C.shellShade, 1, 2);
      S.line(prevX, prevY - 1, px, py - 1, C.shellLight, 0.72, 1);
      prevX = px; prevY = py;
    }
    // shell glassy highlights & bubbles
    S.ellipse(sx - 10, sy - 12, 4.6, 2.8, '#f0fcf6', 0.95); S.ellipse(sx - 12, sy - 13, 2.4, 1.3, '#ffffff');
    S.ellipse(sx - 16.5, sy - 5, 1.5, 1.2, '#ffffff', 0.9); S.ellipse(sx - 4, sy - 17, 1.2, 1.1, C.shellWhite, 0.9); S.ellipse(sx + 9, sy - 10, 1.1, 1.1, C.shellHi, 0.8);
    S.set(sx - 2, sy - 4, C.shellWhite); S.set(sx + 2, sy + 4, C.shellHi); S.set(sx + 7, sy + 10, C.shellLight, 0.9); S.set(sx - 15, sy + 3, C.shellHi, 0.8);
    // outer rim light (top-left)
    S.ellipse(sx - 4, sy - 3, 24.3, 23.3, C.shellOut, 0.4, false);
    for (let a = Math.PI * 1.05; a < Math.PI * 1.58; a += 0.09) { const x = Math.round(sx + Math.cos(a) * 24.2), y = Math.round(sy + Math.sin(a) * 23.6); S.set(x, y, C.shellHi, 0.9); S.set(x - 1, y + 1, C.shellLight, 0.8); }
    // shell leaf collar / mossy base
    S.poly([[35, 56 + oy], [40, 52 + oy], [46, 52 + oy], [44, 58 + oy], [39, 60 + oy], [34, 60 + oy]], C.leafOut);
    S.poly([[36, 56 + oy], [40, 53 + oy], [45, 54 + oy], [43, 58 + oy], [39, 59 + oy]], C.leafBase);
    S.set(41, 55 + oy, C.leafHi); S.set(43, 56 + oy, C.leafLight);
    S.poly([[62, 54 + oy], [67, 51 + oy], [73, 55 + oy], [70, 59 + oy], [64, 59 + oy]], C.leafOut);
    S.poly([[64, 54 + oy], [67, 52 + oy], [71, 55 + oy], [69, 58 + oy], [65, 58 + oy]], C.leafShade);
    // tiny star flower tucked at shell's upper-left
    const fx = 32, fy = 20 + oy;
    for (const [dx, dy] of [[0, -4], [-3, -3], [-4, 0], [-3, 3], [0, 4], [3, 3], [4, 0], [3, -3]]) { S.ellipse(fx + dx, fy + dy, 1.6, 1.6, C.goldLight); S.set(fx + dx, fy + dy, C.gold); }
    S.ellipse(fx, fy, 1.9, 1.9, C.goldDeep); S.set(fx - 1, fy - 1, C.creamLight); S.set(fx + 3, fy - 1, C.goldLight); S.set(fx - 3, fy + 2, C.goldLight);
    // little star freckles on forehead
    S.set(30, 32 + oy, C.bodyHi); S.set(29, 31 + oy, C.bodyHi); S.set(30, 31 + oy, C.bodyLight); S.set(31, 31 + oy, C.bodyHi); S.set(30, 30 + oy, C.bodyHi);
  }

  /* ================================================================
     萱萱 · 战斗背影（62 x 80 canvas, foot baseline ~ y=77）
     ================================================================ */
  function drawHeroBack(S, frame) {
    frame = frame || 0;
    const cx = 31, sway = [-1, 0, 1][frame % 3];

    // ---------- boots up to dress hem ----------
    function boot(x) {
      // cuff
      r(S, x - 2, 65, 14, 3, C.hairOut); r(S, x - 1, 65, 12, 2, C.cuff); r(S, x - 1, 66, 12, 1, C.creamDark); r(S, x + 1, 65, 3, 1, C.creamLight);
      // shaft
      r(S, x, 68, 10, 10, C.sole); r(S, x + 1, 68, 8, 8, C.boot);
      r(S, x + 1, 68, 3, 8, C.bootLight); r(S, x + 1, 68, 1, 7, '#fff2a6');
      r(S, x + 7, 70, 2, 6, C.bootDark); r(S, x + 6, 73, 3, 2, C.bootDark, 0.7);
      // small flower buckle on the boot side
      dots(S, [[x + 2, 73], [x + 1, 74], [x + 2, 74], [x + 3, 74], [x + 2, 75]], C.goldLight); S.set(x + 2, 74, C.goldDark);
      // heel / sole
      r(S, x - 1, 76, 12, 2, C.hairOut); r(S, x, 76, 10, 1, C.bootDeep); r(S, x - 1, 77, 12, 1, C.sole);
      r(S, x + 8, 70, 2, 2, C.leather); S.set(x + 8, 70, C.goldLight);
    }
    // legs
    r(S, 19, 58, 10, 9, C.outSoft); r(S, 20, 58, 8, 9, C.skin); r(S, 20, 58, 2, 8, C.skinLight); r(S, 26, 61, 2, 5, C.skinShade);
    r(S, 35, 58, 10, 9, C.outSoft); r(S, 36, 58, 8, 9, C.skin); r(S, 36, 58, 2, 8, C.skinLight); r(S, 42, 61, 2, 5, C.skinShade);
    boot(17); boot(36);

    // ---------- dress (cream with gold hem embroidery) ----------
    S.poly([[17, 44], [47, 44], [54, 62], [53, 66], [48, 68], [15, 68], [9, 66], [8, 62]], C.creamOut);
    S.poly([[19, 45], [45, 45], [52, 62], [51, 65], [47, 66], [16, 66], [11, 65], [10, 62]], C.cream);
    // lit left panels
    S.poly([[21, 46], [29, 46], [27, 65], [13, 64], [11, 62]], C.creamLight);
    S.poly([[22, 47], [25, 47], [22, 64], [15, 63]], '#fffcf0');
    // fold shadows
    for (const [x0, w, h] of [[24, 2, 19], [31, 2, 21], [38, 2, 20], [44, 3, 18]]) {
      S.poly([[x0, 46], [x0 + w, 46], [x0 + w + 4, 65], [x0 + 4, 65]], C.creamDark, 0.65);
      S.line(x0 + 1, 47, x0 + 1 + 2, 64, C.creamShade, 0.55);
    }
    // right side shadow dither
    S.dither(41, 47, 12, 19, C.creamDark, 0.35, 0.65);
    S.poly([[48, 52], [52, 62], [51, 65], [47, 66], [44, 52]], C.creamDark, 0.55);
    // gold hem band & tiny floral motif
    r(S, 11, 62, 40, 2, C.gold); r(S, 12, 62, 17, 1, C.goldLight); r(S, 38, 63, 13, 1, C.goldDark);
    for (let i = 14; i < 49; i += 6) { dots(S, [[i, 60], [i - 1, 61], [i, 61], [i + 1, 61], [i, 62]], C.goldLight); S.set(i, 61, C.gold); S.set(i - 2, 62, C.goldDark, 0.85); S.set(i + 2, 62, C.goldDark, 0.85); }
    for (const [x, y] of [[22, 58], [31, 58], [40, 58]]) { dots(S, [[x, y - 2], [x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x, y]], C.goldLight); S.set(x, y - 1, C.creamLight); }
    // white petticoat ruffle
    r(S, 13, 67, 37, 2, C.hairOut); r(S, 14, 67, 35, 1, C.creamLight); S.dither(14, 67, 35, 2, C.creamShade, 0.4, 0.8);
    for (const x of [17, 23, 29, 34, 40, 46]) r(S, x, 67, 1, 2, C.creamShade);

    // ---------- puffed sleeves + arms ----------
    S.ellipse(11, 45, 8.4, 7.4, C.hairOut); S.ellipse(11, 44.5, 7.2, 6.3, C.cream);
    S.ellipse(8.6, 42.5, 4.6, 3.8, C.creamLight); S.ellipse(7.5, 41.5, 2.3, 2, '#fffcf0');
    r(S, 8, 48, 5, 2, C.creamDark); r(S, 12, 49, 5, 2, C.creamShade, 0.7);
    S.ellipse(52, 45, 8.4, 7.4, C.hairOut); S.ellipse(52, 44.5, 7.2, 6.3, C.cream);
    S.ellipse(50, 42.5, 4.6, 3.8, C.creamLight); r(S, 50, 48, 5, 2, C.creamDark); r(S, 47, 49, 5, 2, C.creamShade, 0.7);
    // cuffs & hands
    r(S, 5, 51, 10, 3, C.hairOut); r(S, 6, 51, 8, 2, C.creamLight); r(S, 6, 52, 8, 1, C.creamDark); S.set(8, 51, C.goldLight); S.set(10, 51, C.goldLight);
    r(S, 48, 51, 10, 3, C.hairOut); r(S, 49, 51, 8, 2, C.creamLight); r(S, 49, 52, 8, 1, C.creamDark); S.set(52, 51, C.goldLight);
    S.ellipse(10, 56, 4.1, 4.2, C.outSoft); S.ellipse(9.5, 56, 3.1, 3.3, C.skin); r(S, 7, 56, 2, 2, C.skinLight); S.set(11, 58, C.skinShade);
    S.ellipse(52, 56, 4.1, 4.2, C.outSoft); S.ellipse(52.5, 56, 3.1, 3.3, C.skin); r(S, 51, 56, 2, 2, C.skinLight); S.set(54, 58, C.skinShade);

    // ---------- mint hooded capelet (seen from behind) ----------
    S.poly([[15, 30], [24, 26], [38, 26], [47, 30], [54, 36], [56, 44], [53, 51], [48, 52], [42, 49], [36, 47], [31, 49], [26, 47], [20, 51], [15, 52], [10, 50], [6, 43], [8, 36], [11, 32]], C.capeOut);
    S.poly([[16, 31], [24, 28], [38, 28], [46, 31], [52, 37], [54, 43], [51, 49], [47, 50], [42, 47], [36, 45], [31, 47], [26, 45], [20, 49], [16, 50], [12, 48], [9, 42], [10, 36], [13, 33]], C.capeMid);
    // light left flank
    S.poly([[16, 32], [26, 29], [29, 31], [22, 36], [16, 43], [13, 44], [11, 39], [13, 34]], C.capeLight);
    S.poly([[14, 34], [21, 31], [25, 31], [19, 36], [15, 40]], C.capeHi);
    // right-side shadow
    S.poly([[44, 33], [51, 38], [53, 43], [50, 49], [46, 48], [43, 41]], C.capeDark);
    S.dither(42, 38, 11, 12, C.capeDark, 0.25, 0.6);
    // hood fold in the centre
    S.poly([[22, 27], [40, 27], [44, 34], [37, 41], [31, 36], [25, 41], [18, 34]], C.capeDark);
    S.poly([[23, 28], [39, 28], [42, 34], [36, 39], [31, 34], [26, 39], [20, 34]], C.capeLight);
    S.poly([[25, 29], [31, 29], [32, 34], [29, 36], [26, 33]], C.capeHi);
    r(S, 31, 34, 1, 6, C.capeDark, 0.8); r(S, 37, 37, 3, 3, C.capeDark, 0.6); r(S, 22, 37, 3, 2, C.capeDark, 0.55);
    S.hline(17, 30, 25, C.capeHi, 0.8);
    // gold trim & embroidery on back
    dots(S, [[15, 44], [18, 45], [21, 45], [23, 44], [27, 42], [31, 44], [35, 42], [40, 44], [44, 45], [47, 46], [50, 46]], C.goldLight);
    dots(S, [[16, 45], [20, 45], [27, 43], [31, 45], [35, 43], [44, 46], [49, 47]], C.gold);
    // central star flower motif
    dots(S, [[31, 38], [30, 39], [31, 39], [32, 39], [31, 40]], C.goldLight); dots(S, [[28, 40], [34, 40], [31, 37]], C.gold);
    dots(S, [[24, 41], [38, 41]], C.creamLight, 0.85);
    // cape little sparkle stitches
    dots(S, [[17, 38], [46, 40], [21, 42], [41, 43]], C.goldLight, 0.9);

    // ---------- satchel + diagonal strap (her left hip = viewer left in back view) ----------
    // strap from right shoulder down-left across the back
    S.line(46, 33, 22, 52, C.leatherDark, 1, 4); S.line(46, 32, 22, 51, C.leather, 1, 3); S.line(45, 32, 23, 50, C.leatherLight, 1, 1);
    for (let k = 0; k < 8; k++) { const t = k / 7; S.set(Math.round(23 + (45 - 23) * t), Math.round(51 + (32 - 51) * t), C.leatherLight, 0.9); }
    // buckle on strap
    r(S, 32, 43, 5, 4, C.leatherDark); r(S, 33, 43, 3, 2, C.gold); r(S, 34, 44, 1, 1, C.goldLight);
    // bag body
    r(S, 7, 50, 19, 15, C.hairOut);
    r(S, 9, 51, 15, 12, C.gold); S.poly([[9, 51], [24, 51], [23, 54], [10, 54]], C.goldLight);
    r(S, 9, 60, 15, 3, C.goldDark); S.dither(9, 57, 15, 4, C.goldDark, 0.32, 0.7);
    r(S, 10, 51, 3, 10, C.goldLight, 0.7); r(S, 20, 54, 4, 9, '#c4923e', 0.75);
    // flap line & clasp
    S.line(9, 56, 23, 56, C.goldDeep); r(S, 9, 56, 15, 1, C.goldLight, 0.6); r(S, 14, 55, 5, 7, C.leatherDark); r(S, 15, 55, 3, 3, C.gold); S.set(16, 56, C.goldLight);
    // embossed flower on bag flap
    dots(S, [[17, 51], [16, 52], [17, 52], [18, 52], [17, 53]], C.leatherDark); S.set(17, 52, C.goldLight);
    // bag side shading & stitching
    for (let yy = 58; yy < 63; yy += 2) S.set(24, yy, C.goldDeep);
    S.set(10, 59, C.goldDark); S.set(12, 61, C.goldDeep); S.set(8, 64, C.hairOut);
    // leather loop attaching bag to strap
    r(S, 18, 48, 4, 5, C.leatherDark); r(S, 19, 48, 2, 4, C.leather); S.set(19, 49, C.leatherLight);

    // ---------- hair (back view, compact so the cape & satchel read clearly) ----------
    // nape / neck
    r(S, 25, 25, 13, 10, C.outSoft); r(S, 26, 25, 11, 9, C.skinShade); r(S, 28, 25, 6, 4, C.skin); S.dither(25, 29, 13, 6, C.hairOut, 0.2, 0.8);
    // hair silhouette — smaller than the shoulders, ends above the cape hem
    S.ellipse(cx, 15.5, 19.8, 15.4, C.hairOut);
    S.ellipse(cx, 15.5, 18.4, 14.1, C.hairDark);
    S.ellipse(cx - 2, 14, 15.8, 12, C.hairMid);
    S.ellipse(cx - 4, 12.2, 11.4, 8.6, C.hairLight);
    S.ellipse(cx - 6.5, 10, 6.5, 4.4, C.hairHi);
    // center part
    r(S, 31, 1, 1, 11, C.hairDark); r(S, 30, 2, 1, 9, C.hairLight, 0.85); r(S, 32, 3, 1, 8, C.hairMid, 0.8);
    // crown highlight arcs
    S.hline(19, 5, 8, C.hairLight, 0.9); S.hline(18, 6, 4, C.hairHi); S.hline(22, 3, 5, C.hairHi); S.set(17, 7, C.hairHi); S.set(15, 10, C.hairLight); S.set(14, 11, C.hairHi);
    S.hline(36, 4, 7, C.hairLight, 0.65); S.set(41, 6, C.hairHi); S.set(43, 8, C.hairLight);
    // strand lines flowing from crown to sides
    const strandPts = [[(31, 4), (22, 9), (15, 16)], [(31, 4), (23, 12), (16, 23)], [(32, 5), (40, 10), (47, 17)], [(32, 6), (40, 14), (46, 24)], [(30, 8), (26, 15), (22, 26)], [(33, 9), (38, 17), (42, 26)]];
    for (const [a, b, c] of strandPts) { S.line(a[0], a[1], b[0], b[1], C.hairDark, 0.75); S.line(b[0], b[1], c[0], c[1], C.hairMid, 0.8); }
    S.line(18, 13, 14, 21, C.hairHi, 0.65); S.line(24, 7, 19, 12, C.hairLight, 0.75); S.line(39, 7, 45, 14, C.hairLight, 0.55);
    // lower hair shading
    S.dither(38, 19, 12, 10, C.hairDark, 0.35, 0.65);
    S.hline(22, 27, 8, C.hairDark, 0.8); S.hline(35, 28, 8, C.hairDark, 0.8);

    // ---------- braids & yellow flowers ----------
    function braid(side) {
      const bx = side < 0 ? 11 : 51;   // flower centre x
      const fy = 23;
      // braid tail hanging down/outwards (3 chunky segments)
      let px = bx + (side < 0 ? 0 : 0), py = fy + 5;
      for (let k = 0; k < 4; k++) {
        const ox = (side < 0 ? -1 : 1) * (k === 0 ? 0 : k === 1 ? 0 : k === 2 ? 1 : 1) + (k === 2 ? sway : 0);
        const w = k === 3 ? 6 : 8;
        r(S, px - 4 + ox, py, w + 1, 5, C.hairOut); r(S, px - 3 + ox, py, w - 1, 4, C.hairDark);
        r(S, px - 2 + ox, py, k % 2 ? 4 : 5, 2, C.hairMid); r(S, px - 2 + ox, py, 2, 1, C.hairLight);
        r(S, px + (side < 0 ? -1 : 0) + ox, py + 3, w - 2, 1, C.hairDark);
        if (k === 3) { r(S, px - 5 + ox, py + 3, 3, 2, C.hairOut); r(S, px + 2 + ox, py + 2, 3, 2, C.hairMid); r(S, px - 4 + ox, py + 3, 2, 1, C.hairLight); }
        px += (side < 0 ? -1 : 1) * 0.8; py += 4;
      }
      // leaf accent
      S.ellipse(bx + (side < 0 ? -4 : 4), fy - 2, 3.2, 2.2, C.leafOut); S.ellipse(bx + (side < 0 ? -4 : 4), fy - 2, 2.2, 1.4, C.leafLight); S.set(bx + (side < 0 ? -5 : 5), fy - 3, C.leafHi);
      // 5-petal golden flower (radius ~5)
      const petals = [[0, -4], [-3.4, -2.6], [3.4, -2.6], [-3.4, 2.2], [3.4, 2.2], [0, 3.8], [-1.8, 0], [1.8, 0]];
      for (const [dx, dy] of petals) { S.ellipse(bx + dx, fy + dy, 2.5, 2.5, C.goldDark); S.ellipse(bx + dx, fy + dy, 1.9, 1.9, dy < -2 ? C.goldLight : C.gold); }
      S.ellipse(bx, fy, 2.2, 2.2, C.goldDeep); S.ellipse(bx - 0.7, fy - 0.7, 1.0, 1.0, C.goldLight); S.set(bx - 2, fy - 3, C.creamLight); S.set(bx + 2, fy + 2, C.goldLight, 0.9);
    }
    braid(-1); braid(1);
  }

  /* ================================================================
     芽芽 · 战斗正面（50 x 46 canvas, baseline feet ~ y=44）
     ================================================================ */
  function drawYayaBattle(S, frame) {
    frame = frame || 0;
    const oy = frame === 1 ? -1 : 0, oy2 = frame === 2 ? 1 : 0;
    const cx = 25;
    const cy = 28 + oy + oy2 * 0.5, rx = 15.4, ry = 13.8;
    // feet
    S.ellipse(16, 43, 5.6, 3.2, C.bodyOut); S.ellipse(16, 43, 4.5, 2.2, C.bodyShade); r(S, 14, 42, 3, 1, C.bodyLight);
    S.ellipse(35, 43, 5.6, 3.2, C.bodyOut); S.ellipse(35, 43, 4.5, 2.2, C.bodyDark); r(S, 34, 42, 2, 1, C.bodyShade);
    // arms
    S.ellipse(9, 33.5, 4.2, 4.8, C.bodyOut); S.ellipse(9, 33.5, 3.0, 3.5, C.bodyBase); r(S, 7, 31, 2, 3, C.bodyLight); S.set(8, 31, C.bodyHi);
    S.ellipse(41, 33.5, 4.2, 4.8, C.bodyOut); S.ellipse(41, 33.5, 3.0, 3.5, C.bodyDark); r(S, 39, 32, 2, 1, C.bodyBase);
    // body
    S.ellipse(cx, cy, rx + 1.4, ry + 1.4, C.bodyOut);
    S.ellipse(cx, cy, rx, ry, C.bodyBase);
    S.ellipse(cx - 4, cy - 4, rx - 5.2, ry - 5.2, C.bodyLight);
    S.ellipse(cx - 6, cy - 6, rx - 9.2, ry - 9.0, C.bodyHi);
    S.dither(7, Math.round(cy + 1), 30, 12, C.bodyDark, 0.20, 0.5);
    S.dither(37, Math.round(cy), 8, 8, C.bodyDark, 0.29, 0.55);
    // cream belly
    S.ellipse(cx + 0.6, cy + 4.4, rx - 4.5, ry - 4.0, C.belly);
    S.ellipse(cx - 2, cy + 2.3, rx - 8.5, ry - 7.0, '#fffaea');
    S.dither(34, Math.round(cy + 5), 8, 8, C.bellyShade, 0.4, 0.55);
    for (const [x, y] of [[26, 39], [27, 39], [28, 38], [30, 39]]) S.set(x, y + oy, C.bellyShade, 0.8);
    // face
    const ey = Math.round(cy) - 3;
    for (const ex of [18, 28]) {
      S.ellipse(ex, ey, 3.1, 4.2, C.eye); S.ellipse(ex, ey + 1.2, 2.3, 2.8, C.eyeWarm); S.ellipse(ex - 1.0, ey - 1.3, 1.2, 1.6, C.eyeHi); S.set(ex + 1, ey + 1.5, C.eyeHi); S.set(ex + 2, ey + 2, '#5a3e2d');
      S.hline(ex - 2, ey - 4, 4, C.bodyOut); S.set(ex - 3, ey - 3, C.bodyOut);
    }
    // cheeks & smile
    S.ellipse(15, ey + 6, 2.8, 1.8, C.pink, 0.92); S.ellipse(35, ey + 6, 2.8, 1.8, C.pink, 0.92);
    S.set(13, ey + 5, C.pinkLight); S.set(34, ey + 5, C.pinkLight);
    const my = ey + 5;
    S.ellipse(25, my + 1, 4.2, 2.7, C.bodyOut); S.ellipse(25, my + 1, 3.3, 1.9, C.mouth); S.ellipse(25, my + 1.7, 1.9, 1.0, '#dd8c80'); S.set(24, my + 1, '#f4b1a0'); S.set(22, my - 1, C.blush); S.set(28, my - 1, C.blush);

    // leaf cap — build on y positions shifted by oy
    const ly = oy;
    // sprouts
    r(S, 24, 7 + ly, 2, 4, C.leafOut); r(S, 25, 7 + ly, 1, 3, C.leafShade);
    S.poly([[25, 9 + ly], [20, 8 + ly], [15, 4 + ly], [9, 3 + ly], [10, 6 + ly], [15, 9 + ly], [21, 10 + ly]], C.leafOut);
    S.poly([[24, 8 + ly], [20, 7 + ly], [15, 4 + ly], [11, 4 + ly], [12, 6 + ly], [16, 8 + ly], [22, 9 + ly]], C.leafLight);
    S.ellipse(16, 5 + ly, 2.4, 1.0, C.leafHi); S.set(18, 7 + ly, C.leafHi);
    S.poly([[25, 9 + ly], [30, 8 + ly], [35, 4 + ly], [42, 2 + ly], [42, 5 + ly], [37, 8 + ly], [30, 10 + ly]], C.leafOut);
    S.poly([[26, 8 + ly], [30, 7 + ly], [35, 4 + ly], [40, 3 + ly], [40, 5 + ly], [36, 7 + ly], [30, 9 + ly]], C.leafBase);
    S.ellipse(36, 4 + ly, 2.6, 1.0, C.leafHi); S.ellipse(32, 6 + ly, 2.0, 0.9, C.leafLight);
    // dew at right tip
    const dx0 = 41, dy0 = 6 + ly;
    r(S, dx0 - 1, dy0 + 1, 5, 4, C.dewShade); r(S, dx0, dy0, 3, 1, C.dewShade); r(S, dx0, dy0 + 5, 3, 1, C.dewShade); r(S, dx0 + 1, dy0 + 6, 1, 1, C.dewShade);
    r(S, dx0, dy0 + 1, 3, 4, C.dew); r(S, dx0 + 1, dy0, 1, 1, C.dew); r(S, dx0 + 2, dy0 + 5, 1, 1, C.dew); r(S, dx0, dy0 + 1, 1, 3, C.dewLight); r(S, dx0 + 1, dy0 + 2, 1, 2, '#ffffff');
    // side drooping leaves
    S.poly([[19, 14 + ly], [12, 13 + ly], [4, 16 + ly], [2, 19 + ly], [6, 21 + ly], [12, 19 + ly], [20, 18 + ly]], C.leafOut);
    S.poly([[18, 15 + ly], [12, 14 + ly], [5, 17 + ly], [4, 19 + ly], [7, 20 + ly], [12, 18 + ly], [19, 18 + ly]], C.leafLight);
    S.poly([[13, 15 + ly], [8, 16 + ly], [5, 18 + ly], [9, 17 + ly]], C.leafHi); S.poly([[12, 19 + ly], [6, 20 + ly], [4, 19 + ly], [8, 18 + ly]], C.leafShade, 0.9);
    S.poly([[31, 14 + ly], [38, 13 + ly], [46, 16 + ly], [48, 19 + ly], [44, 21 + ly], [38, 19 + ly], [30, 18 + ly]], C.leafOut);
    S.poly([[32, 15 + ly], [38, 14 + ly], [45, 17 + ly], [46, 19 + ly], [43, 20 + ly], [38, 18 + ly], [31, 18 + ly]], C.leafBase);
    S.poly([[34, 15 + ly], [39, 15 + ly], [44, 17 + ly], [39, 17 + ly]], C.leafLight); S.ellipse(43, 19 + ly, 3, 1.2, C.leafShade, 0.8);
    // central leaf cap
    S.poly([[10, 18 + ly], [14, 11 + ly], [21, 7 + ly], [29, 7 + ly], [38, 11 + ly], [42, 18 + ly], [36, 18 + ly], [30, 19 + ly], [25, 21 + ly], [20, 19 + ly], [14, 19 + ly]], C.leafOut);
    S.poly([[13, 17 + ly], [16, 12 + ly], [22, 9 + ly], [28, 9 + ly], [36, 12 + ly], [39, 17 + ly], [35, 17 + ly], [30, 18 + ly], [25, 19 + ly], [20, 18 + ly], [15, 18 + ly]], C.leafBase);
    S.poly([[15, 15 + ly], [18, 12 + ly], [23, 10 + ly], [28, 10 + ly], [33, 12 + ly], [36, 16 + ly], [30, 15 + ly], [25, 16 + ly], [21, 15 + ly], [17, 16 + ly]], C.leafLight);
    S.poly([[18, 12 + ly], [23, 10 + ly], [28, 10 + ly], [31, 12 + ly], [25, 13 + ly], [20, 13 + ly]], C.leafHi);
    // veins
    S.line(25, 10 + ly, 25, 19 + ly, C.leafShade, 1); S.line(21, 11 + ly, 16, 17 + ly, C.leafShade, 1); S.line(29, 11 + ly, 34, 17 + ly, C.leafShade, 1);
    S.line(24, 10 + ly, 24, 17 + ly, C.leafHi, 0.7); S.set(19, 12 + ly, C.leafHi); S.set(31, 12 + ly, C.leafLight);
    // rim dapple
    for (const [x, y, c] of [[12, 12 + ly, C.leafHi], [30, 8 + ly, C.leafHi], [38, 14 + ly, C.leafLight], [11, 18 + ly, C.leafShade], [33, 18 + ly, C.leafDark]]) S.set(x, y, c);
  }

  /* ================================================================
     Battle background — a sunny pixel clearing with world tree and star tower hints
     ================================================================ */
  function buildBackground() {
    const S = new Surface(BW, BH);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    // sky bands (dawn-blue to warm gold)
    const bands = [[0, 18, '#1f4b72'], [18, 34, '#2e6789'], [34, 48, '#4383a0'], [48, 60, '#63a0ac'], [60, 72, '#8ab9af'], [72, 84, '#b2cca9'], [84, 96, '#d8d49b'], [96, 108, '#f4d99b']];
    for (const b of bands) S.rect(0, b[0], BW, b[1] - b[0], b[2]);
    for (let i = 0; i < bands.length - 1; i++) {
      const yb = bands[i][1], ca = bands[i][2], cb = bands[i + 1][2];
      for (let y = yb - 3; y < yb + 3; y++) for (let x = 0; x < BW; x++) { const d = (y - (yb - 3) + 0.5) / 6, th = (bayer[((y & 3) << 2) | (x & 3)] + 0.5) / 16; S.set(x, y, th < d ? cb : ca); }
    }
    // sun glow — upper centre-right
    for (const [rr, dens] of [[62, 0.03], [46, 0.05], [34, 0.09], [24, 0.14]]) {
      for (let y = Math.round(48 - rr); y <= 48 + rr; y++) for (let x = 0; x < BW; x++) {
        const nx = (x - 334) / rr, ny = (y - 48) / rr; if (nx * nx + ny * ny > 1) continue;
        if ((bayer[((y & 3) << 2) | (x & 3)] + 0.5) / 16 < dens) S.set(x, y, '#ffe6a2');
      }
    }
    S.ellipse(334, 48, 20, 20, '#ffe6a2', 0.55); S.ellipse(334, 48, 15, 15, '#ffe48f'); S.ellipse(333, 47, 10, 10, '#fff4c4'); S.ellipse(332, 46, 5, 5, '#fffbe6');
    // clouds
    function cloud(cx, cy, w, h) {
      S.ellipse(cx - w * 0.2, cy + h * 0.1, w * 0.25, h * 0.42, '#d7bba8'); S.ellipse(cx + w * 0.15, cy + h * 0.12, w * 0.3, h * 0.38, '#d7bba8'); S.ellipse(cx, cy, w * 0.26, h * 0.55, '#d7bba8');
      S.ellipse(cx - w * 0.22, cy, w * 0.22, h * 0.36, '#f2dcb8'); S.ellipse(cx + w * 0.04, cy - h * 0.12, w * 0.26, h * 0.5, '#f2dcb8'); S.ellipse(cx + w * 0.26, cy + h * 0.04, w * 0.2, h * 0.32, '#f2dcb8');
      S.ellipse(cx - w * 0.25, cy - h * 0.05, w * 0.15, h * 0.25, '#fff4d9'); S.ellipse(cx - w * 0.03, cy - h * 0.2, w * 0.17, h * 0.28, '#fff4d9'); S.ellipse(cx + w * 0.2, cy - h * 0.08, w * 0.13, h * 0.2, '#fff4d9');
      S.rect(cx - w * 0.32, cy + h * 0.4, w * 0.68, 2, '#d7bba8'); S.dither(cx - w * 0.24, cy + h * 0.32, w * 0.52, 4, '#d7bba8', 0.4, 0.8);
    }
    cloud(64, 34, 74, 19); cloud(212, 26, 54, 14); cloud(412, 68, 70, 16); cloud(150, 62, 42, 11);
    // distant mountains (simple layered ridges)
    function ridge(baseY, peaks, col, hi, sh) {
      const pts = [[-4, baseY]]; for (const [x, y] of peaks) pts.push([x, y]); pts.push([BW + 4, peaks[peaks.length - 1][1]]); pts.push([BW + 4, 170], [-4, 170]);
      S.poly(pts, col);
      for (let i = 1; i < peaks.length - 1; i++) {
        const [px, py] = peaks[i], [lx] = peaks[i - 1], [rx] = peaks[i + 1];
        S.poly([[px, py], [px - (px - lx) * 0.28, py + (baseY - py) * 0.38], [px - (px - lx) * 0.2, baseY], [px - 2, baseY], [px, py + 8]], hi, 0.55);
        S.poly([[px, py], [px + (rx - px) * 0.25, py + (baseY - py) * 0.35], [px + (rx - px) * 0.38, baseY], [px + 3, baseY], [px + 1, py + 8]], sh, 0.45);
      }
    }
    ridge(112, [[10, 87], [44, 69], [86, 86], [128, 74], [170, 92], [224, 78], [276, 93], [320, 79], [370, 96], [412, 80], [456, 92], [482, 84]], '#86a3c3', '#b9cfde', '#6d8baa');
    ridge(118, [[8, 95], [58, 81], [102, 100], [154, 88], [210, 104], [268, 89], [320, 102], [376, 87], [420, 100], [470, 91]], '#5d8a97', '#8fb6ad', '#416f7f');
    // horizon mist
    for (let i = 0; i < 18; i++) { const x = 12 + i * 27; S.dither(x, 102 + (i % 3) * 2, 38, 4, '#d8e0c3', 0.35, 0.65); }

    // ---- distant world tree on the left horizon ----
    S.ellipse(62, 86, 48, 21, '#326752'); S.ellipse(52, 80, 32, 17, '#3f7b5d'); S.ellipse(68, 82, 30, 17, '#3f7b5d'); S.ellipse(58, 73, 26, 15, '#5b996b'); S.ellipse(45, 80, 21, 11, '#74aa74'); S.ellipse(40, 75, 12, 7, '#9dc784');
    S.rect(57, 84, 9, 28, '#6b4c37'); r(S, 58, 86, 3, 24, '#9d744c'); S.line(60, 98, 50, 90, '#5a4030', 1, 2); S.line(62, 99, 72, 89, '#5a4030', 1, 2);
    // small star-like motes in tree
    for (const [x, y] of [[42, 73], [56, 66], [70, 78], [50, 84], [76, 72]]) { S.set(x, y, '#ffe6a0'); S.set(x + 1, y, '#ffe6a0', 0.8); }
    // ---- distant observatory/windmill on the right horizon ----
    S.poly([[366, 112], [382, 100], [410, 94], [440, 98], [466, 108], [482, 116], [482, 130], [364, 130]], '#3e7560');
    S.poly([[380, 105], [402, 96], [440, 98], [424, 108]], '#79a97c', 0.7);
    // star tower silhouette
    r(S, 414, 78, 19, 25, '#8b8290'); r(S, 416, 78, 5, 25, '#c1ad9c'); S.ellipse(423, 78, 13, 10, '#3e7a85'); S.ellipse(421, 76, 9, 6, '#5c9da1'); S.ellipse(418, 73, 4, 2, '#a7d3c7'); r(S, 426, 66, 2, 5, '#e5b75d'); S.set(426, 64, '#ffe594'); S.set(428, 66, '#ffe594'); S.set(424, 68, '#b3833e');
    for (const [x, y] of [[410, 56], [444, 62], [456, 46]]) { S.ellipse(x, y, 4, 3, '#777b85'); S.ellipse(x - 1, y - 2, 3, 1.3, '#7ba97b'); S.set(x - 2, y - 1, '#bde0bf'); }
    // tiny windmill silhouette to the right
    S.poly([[448, 118], [446, 98], [454, 98], [452, 118]], '#c7aa88'); S.poly([[441, 98], [450, 90], [459, 98]], '#a45a44'); S.line(450, 103, 438, 92, '#f1e3bd', 1, 2); S.line(450, 103, 462, 92, '#f1e3bd', 1, 2); S.line(450, 103, 438, 114, '#f1e3bd', 1, 2); S.line(450, 103, 462, 114, '#f1e3bd', 1, 2);

    // ---- near hills / tree line ----
    S.poly([[0, 128], [0, 108], [34, 103], [66, 110], [104, 105], [142, 111], [176, 107], [208, 114], [250, 113], [294, 119], [330, 112], [360, 116], [404, 110], [448, 115], [482, 109], [482, 150]], '#2e5c4b');
    for (const [cx, cy, rx, ry, col] of [[10, 108, 15, 10, '#3f7657'], [34, 105, 13, 9, '#4f8a60'], [60, 108, 16, 11, '#356c52'], [92, 107, 14, 9, '#4a8460'], [122, 110, 16, 10, '#3a7355'], [154, 107, 12, 8, '#518c62'], [190, 111, 15, 9, '#3b7356'], [236, 114, 12, 7, '#427b5a'], [278, 116, 14, 8, '#366e54'], [322, 113, 13, 8, '#447c5c'], [352, 115, 12, 8, '#3a7255'], [392, 112, 15, 9, '#4a8461'], [432, 114, 14, 8, '#3a7254'], [464, 111, 14, 9, '#4a8360']]) {
      S.ellipse(cx, cy, rx, ry, '#2d5b4a'); S.ellipse(cx - 1, cy - 1, rx - 2, ry - 1.6, col); S.ellipse(cx - rx * 0.3, cy - ry * 0.4, rx * 0.42, ry * 0.36, '#83b875', 0.7);
    }
    // framing trees left & right
    function edgeTree(x, baseY, h, flip) {
      S.rect(x - 4, baseY - h * 0.4, 9, h * 0.4, '#3e2f25'); S.rect(x - 3, baseY - h * 0.4, 3, h * 0.4, '#7c5a3e'); S.rect(x + 2, baseY - h * 0.35, 2, h * 0.3, '#2a211b');
      const cl = [[0, -h * 0.6, h * 0.42, h * 0.3, '#234c40'], [-h * 0.2, -h * 0.5, h * 0.3, h * 0.22, '#2f6250'], [h * 0.25, -h * 0.52, h * 0.3, h * 0.22, '#2c5d4d'], [h * 0.02, -h * 0.82, h * 0.33, h * 0.22, '#3f7b5c'], [-h * 0.18, -h * 0.74, h * 0.23, h * 0.17, '#5b976d'], [h * 0.1, -h * 0.92, h * 0.17, h * 0.1, '#88b875']];
      for (const [ox, oy, rx, ry, col] of cl) { S.ellipse(x + ox, baseY + oy, rx, ry, col); }
      for (let i = 0; i < 22; i++) { const a = i * 2.17, rr = 0.5 + (i % 5) * 0.08; S.ellipse(x + Math.cos(a) * h * 0.3 * rr, baseY - h * 0.64 + Math.sin(a) * h * 0.22 * rr, 2.6, 1.5, i % 3 ? '#82b574' : '#bdd58b', 0.8); }
    }
    edgeTree(18, 128, 118, false); edgeTree(470, 130, 108, true);

    // ---- ground ----
    for (let x = 0; x < BW; x++) {
      const ey = 116 + Math.round(2.2 * Math.sin(x * 0.04) + 1.2 * Math.sin(x * 0.11 + 0.7));
      for (let y = ey; y < BH; y++) S.set(x, y, y < 130 ? '#86a85f' : (y < 165 ? '#6c9c58' : (y < 205 ? '#588b50' : '#42744b')));
    }
    S.dither(0, 118, BW, 10, '#aec874', 0.25, 0.8); S.dither(0, 160, BW, 12, '#5b8e51', 0.3); S.dither(0, 194, BW, 10, '#42744b', 0.25);
    // sunlit patches
    for (const [cx, cy, rx, ry, den] of [[90, 156, 76, 16, 0.1], [250, 142, 80, 13, 0.09], [404, 170, 70, 16, 0.1], [310, 186, 92, 16, 0.07]]) {
      const rnd = rng(Math.round(cx * 3 + cy)); for (let y = Math.round(cy - ry); y <= cy + ry; y++) for (let x = Math.round(cx - rx); x <= cx + rx; x++) { const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny > 1) continue; if ((bayer[((y & 3) << 2) | (x & 3)] + 0.5) / 16 < den) S.set(x, y, '#a6c66e'); }
    }
    // grass tufts & flowers
    const rnd = rng(98341);
    for (let i = 0; i < 1350; i++) {
      const x = Math.floor(rnd() * BW), y = 119 + Math.floor(Math.pow(rnd(), 0.8) * 148);
      const c = rnd() < 0.35 ? '#a9cb72' : rnd() < 0.58 ? '#d0d47f' : rnd() < 0.82 ? '#4d7d50' : '#2f5c45';
      S.vline(x, y - (rnd() < 0.35 ? 2 : 1), 2, c, 0.7); if (rnd() < 0.4) S.set(x + 1, y - 1, c, 0.65);
    }
    const FCOL = ['#ee8b9c', '#ffc1c3', '#fff4d6', '#ffd45f', '#8bbfe8', '#a79ad7', '#f5a05a'];
    function flowerSpots(cx, cy, rx, ry, count) {
      for (let i = 0; i < count; i++) {
        const x = Math.round(cx + (rnd() - 0.5) * rx * 2), y = Math.round(cy + (rnd() - 0.5) * ry * 2); if (y > 264 || x < 2 || x > BW - 3) continue;
        const c = FCOL[Math.floor(rnd() * FCOL.length)]; S.vline(x, y - 4, 4, '#3b6a4b');
        S.set(x - 1, y - 5, c); S.set(x + 1, y - 5, c); S.set(x, y - 6, c); S.set(x, y - 4, c); S.set(x, y - 5, rnd() < 0.5 ? '#ffd45f' : '#fff4d6'); S.set(x - 2, y - 3, '#8fbd72', 0.85); S.set(x + 1, y - 2, '#4f7e51', 0.8);
      }
    }
    flowerSpots(38, 150, 34, 13, 22); flowerSpots(112, 137, 42, 9, 16); flowerSpots(196, 152, 46, 12, 20); flowerSpots(310, 136, 34, 8, 12); flowerSpots(430, 146, 38, 12, 20); flowerSpots(446, 182, 32, 10, 16); flowerSpots(70, 184, 36, 9, 14); flowerSpots(250, 172, 32, 8, 10); flowerSpots(232, 210, 45, 10, 16); flowerSpots(28, 212, 28, 10, 12); flowerSpots(430, 220, 45, 12, 16);

    // ---- mossy pedestal for Lulu Snail (wild spirit side) ----
    S.ellipse(132, 170, 67, 20, '#254a3c', 0.65);
    S.ellipse(131, 166, 63, 16, '#4f5749'); S.ellipse(131, 163, 60, 13, '#797a68'); S.ellipse(131, 161, 56, 11, '#999780');
    S.dither(76, 160, 110, 9, '#b3ad91', 0.35, 0.8);
    S.ellipse(131, 158, 48, 8, '#5d965e'); S.ellipse(126, 155, 40, 6, '#83b670'); S.dither(88, 152, 78, 8, '#a9ce7f', 0.35, 0.9);
    // stone chips & mossy rim
    for (const [x, y, w] of [[75, 168, 9], [184, 164, 10], [163, 176, 8], [94, 176, 7], [142, 180, 10]]) { S.ellipse(x, y, w / 2 + 1, 2.6, '#3c4f47'); S.ellipse(x, y - 1, w / 2, 1.8, '#8a8975'); S.set(x - 2, y - 2, '#c1b89b'); }
    for (const [x, y] of [[83, 160], [90, 159], [174, 157], [181, 160], [102, 174], [154, 177]]) { S.ellipse(x, y, 3, 1.5, '#5a985f'); S.set(x - 1, y - 1, '#9fc97b'); }

    // ---- soft flower ring for the hero's side ----
    S.ellipse(350, 180, 62, 15, '#3e6e4d', 0.45);
    S.ellipse(350, 176, 56, 11, '#6c9c58', 0.7); S.dither(296, 172, 108, 10, '#a4c96f', 0.22, 0.5);
    for (const [x, y, c] of [[293, 181, '#ffd45f'], [301, 188, '#ffc1c3'], [394, 180, '#fff4d6'], [402, 186, '#ee8b9c'], [412, 178, '#ffd45f'], [310, 192, '#8bbfe8'], [384, 193, '#ffd45f']]) { S.vline(x, y - 4, 4, '#3b6a4b'); S.set(x, y - 5, c); S.set(x - 1, y - 5, c); S.set(x + 1, y - 5, c); S.set(x, y - 6, c); S.set(x, y - 5, '#fff4d6'); }

    // subtle bottom ground darkening (helps the HUD panel settle)
    S.dither(0, 196, BW, 74, '#345d45', 0.22, 0.8);
    // extra grass foreground silhouettes at very bottom sides
    for (let i = 0; i < 28; i++) { const x = 2 + Math.floor(rnd() * 52), y = 266; const h = 5 + Math.floor(rnd() * 10); S.line(x, y, x + (rnd() - 0.5) * 8, y - h, i % 2 ? '#6c9c58' : '#42744b'); }
    for (let i = 0; i < 28; i++) { const x = 428 + Math.floor(rnd() * 50), y = 266; const h = 5 + Math.floor(rnd() * 10); S.line(x, y, x + (rnd() - 0.5) * 8, y - h, i % 2 ? '#6c9c58' : '#42744b'); }
    return S.toCanvas();
  }

  function buildBattleArt() {
    const bg = buildBackground();
    const snail = [];
    const snailDrawer = (global.PixelBattleArtV2 && global.PixelBattleArtV2.drawSnailBattle) || drawSnail;
    for (const oy of [0, -1]) for (const blink of [false, true]) { const S = new Surface(82, 68); snailDrawer(S, oy, blink); snail.push(S.toCanvas()); }
    const hero = [];
    for (let f = 0; f < 3; f++) { const S = new Surface(62, 80); drawHeroBack(S, f); hero.push(S.toCanvas()); }
    const yaya = [];
    for (let f = 0; f < 3; f++) { const S = new Surface(50, 46); drawYayaBattle(S, f); yaya.push(S.toCanvas()); }
    return { bg, snail, hero, yaya };
  }

  global.PixelBattleArt = { buildBattleArt, C };
})(window);
