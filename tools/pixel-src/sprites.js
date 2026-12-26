/* Code-generated pixel sprites for 《萱萱的妖精世界》pixel direction.
 * Every frame is redrawn at 1x logical pixel resolution from pixel primitives (no cutout rotation, no AI images).
 * The runtime uses the baked frame canvases; this file is the editable art source.
 */
(function (global) {
  'use strict';
  const { Surface } = global.PixelCore;

  const C = {
    out: '#2b211e', outSoft: '#523a2e',
    hairDark: '#4a2d25', hairMid: '#704634', hairLight: '#9b6846', hairHi: '#c99060',
    skin: '#ffdcb9', skinLight: '#fff0d6', skinShade: '#edbd97', blush: '#f29a8d', mouth: '#9d5144',
    eye: '#2b211d', eyeHi: '#fff9e9',
    capeOut: '#22483f', capeDark: '#3e7360', capeMid: '#5c9980', capeLight: '#86c1a1', capeHi: '#b6dec0',
    cream: '#f3e1bd', creamLight: '#fff6de', creamDark: '#d7bf94', creamShade: '#b59c74',
    gold: '#e6b659', goldLight: '#ffe391', goldDark: '#a87833', goldDeep: '#7b5527',
    boot: '#e4ad36', bootLight: '#ffe07a', bootDark: '#b17b28', bootDeep: '#80521e', sole: '#4a3524',
    leather: '#8d5d3d', leatherDark: '#5c3c2a', buckle: '#f0cd76',
    leafDark: '#2d4a36', leafShade: '#4c7a4f', leafBase: '#77a85f', leafLight: '#a6cf78', leafHi: '#d8e896', leafPale: '#eaf3b6',
    bodyOut: '#2e4a35', bodyDark: '#588557', bodyShade: '#79aa63', bodyBase: '#8cb86c', bodyLight: '#b6d986', bodyHi: '#def0a9',
    belly: '#fff1c8', bellyShade: '#e7ce9c', bellyDark: '#c2a26d',
    dew: '#b4e8ef', dewLight: '#f2fdff', dewShade: '#6cb9cf',
    blueOut: '#1e314d', blueDark: '#355a87', blueBase: '#5d94ca', blueLight: '#8ec3e8', blueHi: '#d5eef9', bluePale: '#eef9ff',
    bellyGold: '#ffe5a1', bellyGoldShade: '#e6b65f', bellyGoldDark: '#bb843c', bellyGoldLight: '#fff2c6',
    beak: '#f3a04a', beakDark: '#bd6d2c', foot: '#e7a052', footDark: '#a96a2f',
    bell: '#e3ad45', bellLight: '#ffe38f', bellDark: '#95612b'
  };

  function r(S, x, y, w, h, c, a) { S.rect(x, y, w, h, c, a); return S; }
  function dots(S, pts, c) { for (const p of pts) S.set(p[0], p[1], c); return S; }

  /* ============================= 萱萱 · 正面 ============================= */
  function drawXuanFront(S, phase, idle) {
    const bob = idle ? 0 : ((phase === 1 || phase === 3) ? -1 : 0);
    const cx = 15, footY = 36;
    const leftLift = (!idle && phase === 0) ? -1 : 0;
    const rightLift = (!idle && phase === 2) ? -1 : 0;
    const leftDx = (!idle && phase === 0) ? -1 : 0;
    const rightDx = (!idle && phase === 2) ? 1 : 0;
    const armL = idle ? (idle === 1 ? 1 : 0) : (phase === 0 ? -1 : phase === 2 ? 1 : 0);
    const armR = -armL;
    const swing = idle ? (idle === 1 ? 1 : -1) : (phase === 1 ? 1 : phase === 3 ? -1 : 0);

    // legs & rain boots
    function boot(x, lift, dx) {
      const by = footY - 4 + lift, bx = x + dx;
      r(S, bx - 1, by - 2, 5, 2, C.out);
      r(S, bx, by - 2, 3, 2, C.boot);
      r(S, bx, by - 2, 1, 2, C.bootLight);
      r(S, bx + 3, by - 2, 1, 1, C.leather);
      r(S, bx - 1, by, 5, 3, C.out);
      r(S, bx, by, 3, 2, C.boot);
      r(S, bx, by, 1, 2, C.bootLight);
      r(S, bx + 2, by + 1, 1, 1, C.bootDark);
      r(S, bx - 1, by + 2, 5, 1, C.sole);
    }
    r(S, 10 + leftDx, 28 + bob, 3, 4 + leftLift, C.skin);
    r(S, 10 + leftDx, 30 + leftLift, 1, 2 + leftLift, C.skinShade);
    r(S, 18 + rightDx, 28 + bob, 3, 4 + rightLift, C.skin);
    r(S, 18 + rightDx, 30 + rightLift, 1, 2 + rightLift, C.skinShade);
    boot(10, leftLift, leftDx); boot(18, rightLift, rightDx);

    // dress silhouette & folds
    S.poly([[9, 21 + bob], [21, 21 + bob], [24, 28 + bob], [23, 29 + bob], [8, 29 + bob], [7, 28 + bob]], C.out);
    S.poly([[10, 22 + bob], [20, 22 + bob], [22, 28 + bob], [21, 28 + bob], [9, 28 + bob], [8, 28 + bob]], C.cream);
    r(S, 10, 23 + bob, 10, 2, C.creamLight);
    r(S, 9, 25 + bob, 2, 3, C.creamDark);
    r(S, 21, 24 + bob, 2, 4, C.creamDark);
    r(S, 13, 25 + bob, 1, 3, C.creamDark); r(S, 18, 25 + bob, 1, 3, C.creamShade);
    r(S, 9, 27 + bob, 14, 1, C.gold);
    for (let i = 11; i < 22; i += 3) r(S, i, 27 + bob, 1, 1, C.creamLight);
    r(S, 12, 24 + bob, 1, 1, C.goldLight); r(S, 15, 25 + bob, 1, 1, C.gold); r(S, 18, 24 + bob, 1, 1, C.goldLight);
    r(S, 11, 28 + bob, 10, 1, C.creamLight); r(S, 10, 29 + bob, 12, 1, C.creamShade);

    // puffed sleeves + hands
    function arm(x, swingV, side) {
      const y = 19 + bob;
      S.ellipse(x + 2, y + 1.5, 2.8, 2.6, C.out);
      S.ellipse(x + 2, y + 1.5, 2.0, 1.9, C.creamLight);
      r(S, x + 1, y + 2, 2, 1, C.creamDark);
      const hy = y + 4 + (swingV > 0 ? 1 : 0) - (swingV < 0 ? 1 : 0);
      r(S, x + 1, hy, 3, 3, C.out);
      r(S, x + 2, hy, 1, 2, C.skinLight);
      r(S, x + 1, hy + 2, 2, 1, C.skin);
    }
    arm(6, armL, -1); arm(19, armR, 1);

    // mint hooded capelet with gold clasp
    S.poly([[9, 16 + bob], [21, 16 + bob], [23, 18 + bob], [25, 21 + bob], [23, 23 + bob], [20, 22 + bob], [18, 23 + bob], [15, 22 + bob], [12, 23 + bob], [10, 22 + bob], [7, 23 + bob], [5, 21 + bob], [7, 18 + bob]], C.capeOut);
    S.poly([[9, 17 + bob], [21, 17 + bob], [22, 19 + bob], [24, 21 + bob], [22, 22 + bob], [19, 21 + bob], [17, 22 + bob], [15, 21 + bob], [13, 22 + bob], [11, 21 + bob], [8, 22 + bob], [6, 21 + bob], [7, 19 + bob]], C.capeMid);
    S.poly([[9, 17 + bob], [21, 17 + bob], [21, 19 + bob], [10, 19 + bob]], C.capeLight);
    r(S, 9, 17 + bob, 12, 1, C.capeHi);
    r(S, 7, 20 + bob, 3, 2, C.capeLight);
    r(S, 19, 20 + bob, 3, 2, C.capeDark); r(S, 18, 21 + bob, 2, 1, C.capeDark);
    r(S, 10, 20 + bob, 1, 2, C.capeDark); r(S, 14, 20 + bob, 1, 2, C.capeDark);
    dots(S, [[8, 21 + bob], [11, 21 + bob], [19, 21 + bob], [22, 21 + bob], [13, 20 + bob], [17, 20 + bob]], C.goldLight);
    dots(S, [[11, 21 + bob], [19, 21 + bob]], C.gold);
    // star clasp
    r(S, 14, 17 + bob, 3, 3, C.goldDark); r(S, 14, 17 + bob, 2, 2, C.goldLight); r(S, 16, 19 + bob, 1, 1, C.gold); r(S, 15, 18 + bob, 1, 1, C.goldDeep);

    // strap + satchel on her left hip (viewer right)
    S.line(11, 16 + bob, 19, 22 + bob, C.leatherDark);
    S.line(11, 15 + bob, 19, 21 + bob, C.leather);
    r(S, 18, 22 + bob, 8, 7, C.out);
    r(S, 19, 23 + bob, 6, 5, C.gold);
    r(S, 19, 23 + bob, 6, 2, C.goldLight);
    r(S, 19, 27 + bob, 6, 1, C.goldDark);
    r(S, 20, 23 + bob, 1, 1, C.leather); r(S, 23, 23 + bob, 1, 2, C.leatherDark);
    r(S, 21, 25 + bob, 3, 3, C.goldDeep); r(S, 22, 25 + bob, 2, 2, C.buckle); r(S, 23, 26 + bob, 1, 1, C.goldLight);

    // head / hair
    S.ellipse(cx, 10 + bob, 8.5, 7.5, C.out);
    S.ellipse(cx, 10 + bob, 7.2, 6.2, C.hairDark);
    S.ellipse(cx - 1, 9 + bob, 6, 5, C.hairMid);
    S.ellipse(cx - 2, 8 + bob, 4, 3, C.hairLight);
    r(S, 11, 5 + bob, 3, 1, C.hairHi); r(S, 10, 6 + bob, 2, 1, C.hairHi); r(S, 16, 5 + bob, 3, 1, C.hairLight);
    r(S, 9, 7 + bob, 1, 2, C.hairHi); r(S, 13, 4 + bob, 2, 1, C.hairLight);
    // face
    S.ellipse(cx, 12.6 + bob, 5.2, 4.6, C.outSoft);
    S.ellipse(cx, 12.6 + bob, 4.4, 3.9, C.skin);
    r(S, 12, 10 + bob, 5, 2, C.skinLight);
    // bangs (stepped)
    r(S, 9, 8 + bob, 12, 2, C.hairMid);
    r(S, 9, 10 + bob, 3, 2, C.hairMid); r(S, 19, 10 + bob, 3, 2, C.hairMid);
    r(S, 12, 10 + bob, 2, 1, C.hairDark); r(S, 17, 10 + bob, 2, 1, C.hairDark);
    r(S, 10, 10 + bob, 1, 1, C.hairLight); r(S, 14, 9 + bob, 3, 1, C.hairLight);
    // side locks
    r(S, 8, 11 + bob, 2, 4, C.hairDark); r(S, 8, 11 + bob, 1, 2, C.hairMid);
    r(S, 20, 11 + bob, 2, 4, C.hairDark); r(S, 20, 11 + bob, 1, 2, C.hairMid);
    // eyes
    for (const ex of [11, 17]) {
      r(S, ex, 12 + bob, 2, 2, C.eye); r(S, ex, 12 + bob, 1, 1, C.eyeHi);
      r(S, ex, 14 + bob, 1, 1, C.skinShade);
    }
    r(S, 11, 11 + bob, 2, 1, C.hairDark); r(S, 17, 11 + bob, 2, 1, C.hairDark);
    // blush, tiny dimple hints, smile
    r(S, 10, 14 + bob, 1, 1, C.blush); r(S, 19, 14 + bob, 1, 1, C.blush);
    r(S, 14, 15 + bob, 3, 1, C.mouth); r(S, 13, 15 + bob, 1, 1, C.mouth); r(S, 17, 15 + bob, 1, 1, C.mouth);
    r(S, 15, 16 + bob, 1, 1, '#d98578');
    dots(S, [[12, 15 + bob], [18, 15 + bob]], C.blush); // soft dimples

    // compact braids with yellow flowers (hang beside cape, not horizontally)
    function braid(side) {
      const bx = side < 0 ? 6 : 24; // tie center
      // green leaf accent behind flower
      dots(S, [[bx + (side < 0 ? -2 : 2), 11 + bob], [bx + (side < 0 ? -2 : 2), 12 + bob]], C.leafLight);
      // 5-petal little yellow flower (3x3)
      const fy = 12 + bob;
      dots(S, [[bx, fy - 1], [bx - 1, fy], [bx, fy], [bx + 1, fy], [bx, fy + 1]], C.goldLight);
      dots(S, [[bx, fy], [bx + (side < 0 ? -1 : 1), fy + 1]], C.gold);
      S.set(bx, fy, C.goldDark);
      // braid tail (2px wide, slightly swinging)
      let px = bx, py = fy + 2;
      const seq = side < 0 ? [0, -1, -1, 0] : [0, 1, 1, 0];
      for (let k = 0; k < 4; k++) {
        px += seq[k] + (k === 2 ? swing : 0);
        r(S, px - 1, py, 3, 2, C.out);
        r(S, px - 1, py, 3, 1, k % 2 ? C.hairMid : C.hairLight);
        r(S, px, py + 1, 1, 1, C.hairDark);
        py += 1;
      }
      r(S, px + (side < 0 ? -1 : 1), py, 2, 2, C.out);
      r(S, px + (side < 0 ? -1 : 1), py, 1, 1, C.hairLight); r(S, px + (side < 0 ? -1 : 1), py + 1, 1, 1, C.hairDark);
    }
    braid(-1); braid(1);
  }

  /* ============================= 萱萱 · 背面 ============================= */
  function drawXuanBack(S, phase, idle) {
    const bob = idle ? 0 : ((phase === 1 || phase === 3) ? -1 : 0);
    const cx = 15, footY = 36;
    const leftLift = (!idle && phase === 0) ? -1 : 0;
    const rightLift = (!idle && phase === 2) ? -1 : 0;
    const leftDx = (!idle && phase === 0) ? -1 : 0;
    const rightDx = (!idle && phase === 2) ? 1 : 0;
    const swing = idle ? (idle === 1 ? 1 : -1) : (phase === 1 ? 1 : phase === 3 ? -1 : 0);

    function boot(x, lift, dx) {
      const by = footY - 4 + lift, bx = x + dx;
      r(S, bx - 1, by - 2, 5, 2, C.out);
      r(S, bx, by - 2, 3, 2, C.boot); r(S, bx, by - 2, 1, 2, C.bootLight); r(S, bx + 3, by - 2, 1, 1, C.leatherDark);
      r(S, bx - 1, by, 5, 3, C.out);
      r(S, bx, by, 3, 2, C.boot); r(S, bx, by, 1, 2, C.bootLight); r(S, bx + 2, by + 1, 1, 1, C.bootDark);
      r(S, bx - 1, by + 2, 5, 1, C.sole);
    }
    r(S, 10 + leftDx, 28 + bob, 3, 4 + leftLift, C.skin); r(S, 10 + leftDx, 30 + leftLift, 1, 2 + leftLift, C.skinShade);
    r(S, 18 + rightDx, 28 + bob, 3, 4 + rightLift, C.skin); r(S, 18 + rightDx, 30 + rightLift, 1, 2 + rightLift, C.skinShade);
    boot(10, leftLift, leftDx); boot(18, rightLift, rightDx);

    S.poly([[9, 21 + bob], [21, 21 + bob], [24, 28 + bob], [23, 29 + bob], [8, 29 + bob], [7, 28 + bob]], C.out);
    S.poly([[10, 22 + bob], [20, 22 + bob], [22, 28 + bob], [21, 28 + bob], [9, 28 + bob], [8, 28 + bob]], C.cream);
    r(S, 10, 23 + bob, 10, 2, C.creamLight); r(S, 9, 25 + bob, 2, 3, C.creamDark); r(S, 21, 24 + bob, 2, 4, C.creamDark);
    r(S, 13, 25 + bob, 1, 3, C.creamDark); r(S, 18, 25 + bob, 1, 3, C.creamShade);
    r(S, 9, 27 + bob, 14, 1, C.gold);
    for (let i = 11; i < 22; i += 3) r(S, i, 27 + bob, 1, 1, C.creamLight);
    r(S, 11, 28 + bob, 10, 1, C.creamLight); r(S, 10, 29 + bob, 12, 1, C.creamShade);

    // puffed sleeves + hands
    const armL = idle ? (idle === 1 ? 1 : 0) : (phase === 0 ? -1 : phase === 2 ? 1 : 0);
    const armR = -armL;
    function arm(x, swingV) {
      const y = 19 + bob;
      S.ellipse(x + 2, y + 1.5, 2.8, 2.6, C.out); S.ellipse(x + 2, y + 1.5, 2.0, 1.9, C.creamLight); r(S, x + 1, y + 2, 2, 1, C.creamDark);
      const hy = y + 4 + (swingV > 0 ? 1 : 0) - (swingV < 0 ? 1 : 0);
      r(S, x + 1, hy, 3, 3, C.out); r(S, x + 2, hy, 1, 2, C.skinLight);
    }
    arm(6, armL); arm(19, armR);

    // cape back with hood & gold motif
    S.poly([[8, 16 + bob], [22, 16 + bob], [24, 18 + bob], [26, 21 + bob], [24, 24 + bob], [20, 23 + bob], [15, 24 + bob], [10, 23 + bob], [6, 24 + bob], [4, 21 + bob], [6, 18 + bob]], C.capeOut);
    S.poly([[9, 17 + bob], [21, 17 + bob], [23, 19 + bob], [24, 21 + bob], [23, 23 + bob], [19, 22 + bob], [15, 23 + bob], [11, 22 + bob], [7, 23 + bob], [6, 21 + bob], [7, 19 + bob]], C.capeMid);
    S.poly([[11, 16 + bob], [19, 16 + bob], [21, 20 + bob], [18, 22 + bob], [15, 20 + bob], [12, 22 + bob], [9, 20 + bob]], C.capeDark);
    S.poly([[11, 17 + bob], [19, 17 + bob], [20, 19 + bob], [17, 21 + bob], [15, 19 + bob], [13, 21 + bob], [10, 19 + bob]], C.capeLight);
    r(S, 11, 17 + bob, 8, 1, C.capeHi);
    r(S, 22, 20 + bob, 2, 3, C.capeDark); r(S, 6, 20 + bob, 2, 3, C.capeDark);
    dots(S, [[15, 18 + bob], [14, 19 + bob], [16, 19 + bob], [15, 20 + bob], [12, 21 + bob], [18, 21 + bob], [9, 22 + bob], [21, 22 + bob], [7, 22 + bob], [23, 22 + bob]], C.goldLight);
    dots(S, [[13, 22 + bob], [14, 22 + bob], [16, 22 + bob], [17, 22 + bob]], C.gold);

    // satchel on her left in back view = viewer left
    S.line(19, 16 + bob, 11, 22 + bob, C.leatherDark);
    S.line(19, 15 + bob, 11, 21 + bob, C.leather);
    r(S, 6, 22 + bob, 8, 7, C.out);
    r(S, 7, 23 + bob, 6, 5, C.gold); r(S, 7, 23 + bob, 6, 2, C.goldLight); r(S, 7, 27 + bob, 6, 1, C.goldDark);
    r(S, 8, 23 + bob, 1, 1, C.leather); r(S, 11, 23 + bob, 1, 2, C.leatherDark);
    r(S, 9, 25 + bob, 3, 3, C.goldDeep); r(S, 10, 25 + bob, 2, 2, C.buckle); r(S, 11, 26 + bob, 1, 1, C.goldLight);
    dots(S, [[12, 24 + bob], [11, 25 + bob]], C.creamLight);

    // back of head — chestnut hair with center part
    S.ellipse(cx, 10 + bob, 8.5, 7.5, C.out);
    S.ellipse(cx, 10 + bob, 7.2, 6.2, C.hairDark);
    S.ellipse(cx - 1, 9 + bob, 6, 5, C.hairMid);
    S.ellipse(cx - 2, 8 + bob, 3.6, 3, C.hairLight);
    r(S, 15, 5 + bob, 1, 5, C.hairDark);
    r(S, 14, 6 + bob, 1, 4, C.hairLight); r(S, 13, 5 + bob, 1, 2, C.hairHi);
    r(S, 10, 6 + bob, 1, 2, C.hairHi); r(S, 19, 7 + bob, 2, 1, C.hairLight);
    r(S, 8, 9 + bob, 2, 2, C.hairHi); r(S, 20, 10 + bob, 1, 3, C.hairDark);
    r(S, 11, 13 + bob, 1, 2, C.hairMid); r(S, 18, 13 + bob, 1, 2, C.hairMid);
    r(S, 13, 16 + bob, 4, 1, C.skinShade);

    function braid(side) {
      const bx = side < 0 ? 6 : 24, fy = 12 + bob;
      dots(S, [[bx + (side < 0 ? -2 : 2), 11 + bob], [bx + (side < 0 ? -2 : 2), 12 + bob]], C.leafLight);
      dots(S, [[bx, fy - 1], [bx - 1, fy], [bx, fy], [bx + 1, fy], [bx, fy + 1]], C.goldLight);
      dots(S, [[bx, fy], [bx + (side < 0 ? -1 : 1), fy + 1]], C.gold); S.set(bx, fy, C.goldDark);
      let px = bx, py = fy + 2;
      const seq = side < 0 ? [0, -1, -1, 0] : [0, 1, 1, 0];
      for (let k = 0; k < 4; k++) {
        px += seq[k] + (k === 2 ? swing : 0);
        r(S, px - 1, py, 3, 2, C.out);
        r(S, px - 1, py, 3, 1, k % 2 ? C.hairMid : C.hairLight);
        r(S, px, py + 1, 1, 1, C.hairDark); py += 1;
      }
      r(S, px + (side < 0 ? -1 : 1), py, 2, 2, C.out); r(S, px + (side < 0 ? -1 : 1), py, 1, 1, C.hairLight); r(S, px + (side < 0 ? -1 : 1), py + 1, 1, 1, C.hairDark);
    }
    braid(-1); braid(1);
  }

  /* ============================= 萱萱 · 侧面（朝右） ============================= */
  function drawXuanSide(S, phase, idle) {
    const bob = idle ? 0 : ((phase === 1 || phase === 3) ? -1 : 0);
    const footY = 36, cx = 15;
    // stride (phase 0: near leg forward; phase 2: far leg forward; phase 1/3: passing)
    let farDx = 0, farLift = 0, nearDx = 0, nearLift = 0;
    if (!idle) {
      if (phase === 0) { nearDx = 2; farDx = -2; nearLift = -1; }
      else if (phase === 2) { farDx = 2; nearDx = -2; farLift = -1; }
      else if (phase === 1) { nearLift = -1; }
      else { farLift = -1; }
    }
    function boot(x, lift, shaded) {
      const by = footY - 4 + lift;
      r(S, x - 1, by - 2, 6, 2, C.out);
      r(S, x, by - 2, 4, 2, shaded ? C.bootDark : C.boot);
      r(S, x, by - 2, 1, 2, shaded ? C.gold : C.bootLight); r(S, x + 3, by - 2, 1, 1, shaded ? C.bootDeep : C.leather);
      r(S, x - 1, by, 7, 3, C.out);
      r(S, x, by, 5, 3, shaded ? C.bootDark : C.boot);
      r(S, x, by, 1, 2, shaded ? C.gold : C.bootLight); r(S, x + 1, by + 1, 1, 1, shaded ? C.bootDeep : C.bootDark);
      r(S, x, by + 2, 5, 1, C.sole);
    }
    // far leg & boot (shaded)
    r(S, 16 + farDx, 28 + bob, 2, 4 + farLift, C.skinShade);
    boot(16 + farDx, farLift, true);

    // dress
    S.poly([[11, 21 + bob], [20, 21 + bob], [23, 28 + bob], [22, 29 + bob], [9, 29 + bob], [8, 28 + bob]], C.out);
    S.poly([[12, 22 + bob], [19, 22 + bob], [21, 28 + bob], [20, 28 + bob], [10, 28 + bob], [9, 28 + bob]], C.cream);
    r(S, 13, 23 + bob, 6, 2, C.creamLight); r(S, 10, 25 + bob, 2, 3, C.creamDark); r(S, 20, 24 + bob, 2, 4, C.creamDark);
    r(S, 15, 25 + bob, 1, 3, C.creamDark); r(S, 18, 25 + bob, 1, 3, C.creamShade);
    r(S, 10, 27 + bob, 12, 1, C.gold);
    for (let i = 11; i < 20; i += 3) r(S, i, 27 + bob, 1, 1, C.creamLight);
    r(S, 11, 28 + bob, 10, 1, C.creamLight);

    // near leg & boot on top of hem
    r(S, 14 + nearDx, 28 + bob, 2, 4 + nearLift, C.skin); r(S, 14 + nearDx, 30 + nearLift, 1, 2 + nearLift, C.skinShade);
    boot(13 + nearDx, nearLift, false);

    // near sleeve puff + hand
    const armSwing = idle ? 0 : (phase === 0 ? 1 : phase === 2 ? -1 : 0);
    S.ellipse(19, 21 + bob, 3.2, 3.0, C.out); S.ellipse(19, 21 + bob, 2.4, 2.2, C.creamLight); r(S, 18, 22 + bob, 2, 1, C.creamDark);
    r(S, 19, 24 + bob - (armSwing < 0 ? 1 : 0), 3, 3, C.out); r(S, 20, 24 + bob - (armSwing < 0 ? 1 : 0), 1, 2, C.skinLight);

    // cape let in profile
    S.poly([[10, 16 + bob], [20, 16 + bob], [22, 18 + bob], [24, 21 + bob], [23, 24 + bob], [19, 23 + bob], [16, 24 + bob], [12, 23 + bob], [8, 24 + bob], [6, 21 + bob], [7, 18 + bob]], C.capeOut);
    S.poly([[11, 17 + bob], [20, 17 + bob], [21, 19 + bob], [22, 21 + bob], [22, 23 + bob], [18, 22 + bob], [16, 23 + bob], [12, 22 + bob], [8, 23 + bob], [8, 21 + bob], [8, 19 + bob]], C.capeMid);
    S.poly([[11, 17 + bob], [20, 17 + bob], [21, 19 + bob], [17, 20 + bob], [11, 20 + bob]], C.capeLight);
    r(S, 11, 17 + bob, 9, 1, C.capeHi);
    r(S, 20, 20 + bob, 2, 3, C.capeDark); r(S, 9, 20 + bob, 2, 3, C.capeDark);
    dots(S, [[12, 21 + bob], [16, 21 + bob], [20, 21 + bob], [22, 22 + bob], [9, 22 + bob]], C.goldLight);
    // clasp front
    r(S, 18, 17 + bob, 3, 3, C.goldDark); r(S, 18, 17 + bob, 2, 2, C.goldLight); r(S, 19, 18 + bob, 1, 1, C.goldDeep);

    // satchel at front hip (her left side faces camera)
    S.line(17, 18 + bob, 20, 22 + bob, C.leatherDark);
    r(S, 14, 22 + bob, 9, 7, C.out);
    r(S, 15, 23 + bob, 7, 5, C.gold); r(S, 15, 23 + bob, 7, 2, C.goldLight); r(S, 15, 27 + bob, 7, 1, C.goldDark);
    r(S, 16, 23 + bob, 1, 1, C.leather); r(S, 19, 23 + bob, 1, 2, C.leatherDark);
    r(S, 18, 25 + bob, 3, 3, C.goldDeep); r(S, 19, 25 + bob, 2, 2, C.buckle); r(S, 20, 26 + bob, 1, 1, C.goldLight);

    // head: hair mass + profile face to the right
    S.ellipse(14, 10 + bob, 8.6, 7.5, C.out);
    S.ellipse(14, 10 + bob, 7.2, 6.2, C.hairDark);
    S.ellipse(13, 9 + bob, 6, 5, C.hairMid);
    S.ellipse(12, 8 + bob, 4, 3, C.hairLight);
    r(S, 11, 5 + bob, 3, 1, C.hairHi); r(S, 10, 6 + bob, 2, 1, C.hairHi); r(S, 16, 5 + bob, 2, 1, C.hairLight);
    r(S, 9, 7 + bob, 1, 2, C.hairHi);
    // face
    S.ellipse(19, 12.4 + bob, 4.8, 4.2, C.outSoft);
    S.ellipse(19, 12.4 + bob, 4.0, 3.5, C.skin);
    r(S, 20, 10 + bob, 2, 2, C.skinLight);
    // nose
    r(S, 23, 12 + bob, 1, 2, C.outSoft); r(S, 23, 12 + bob, 1, 1, C.skin);
    // bangs sweeping to the right, covering forehead
    S.poly([[10, 7 + bob], [19, 7 + bob], [23, 9 + bob], [23, 11 + bob], [21, 10 + bob], [19, 10 + bob], [17, 9 + bob], [14, 10 + bob], [11, 11 + bob], [9, 10 + bob]], C.hairMid);
    S.poly([[12, 7 + bob], [18, 7 + bob], [22, 9 + bob], [21, 10 + bob], [18, 9 + bob], [16, 8 + bob], [13, 9 + bob]], C.hairLight);
    r(S, 14, 7 + bob, 3, 1, C.hairHi); r(S, 19, 8 + bob, 2, 1, C.hairHi);
    // back hair lock
    r(S, 8, 10 + bob, 2, 5, C.hairDark); r(S, 9, 10 + bob, 1, 3, C.hairMid); r(S, 7, 13 + bob, 1, 2, C.hairDark);
    // eye, brow, cheek, smile
    r(S, 20, 12 + bob, 2, 2, C.eye); r(S, 20, 12 + bob, 1, 1, C.eyeHi); r(S, 20, 14 + bob, 1, 1, C.skinShade);
    r(S, 19, 11 + bob, 3, 1, C.hairDark);
    r(S, 18, 14 + bob, 1, 1, C.blush);
    r(S, 21, 15 + bob, 3, 1, C.mouth); r(S, 20, 15 + bob, 1, 1, C.mouth); r(S, 22, 16 + bob, 1, 1, '#d98578');
    dots(S, [[19, 15 + bob]], C.blush);

    // compact trailing braid behind head with yellow flower
    const bx = 8, fy = 12 + bob, sw = idle ? (idle === 1 ? 0 : 1) : (phase === 1 ? -1 : phase === 3 ? 1 : 0);
    dots(S, [[bx, fy - 1], [bx - 1, fy], [bx, fy], [bx + 1, fy], [bx, fy + 1]], C.goldLight);
    dots(S, [[bx, fy], [bx - 1, fy + 1]], C.gold); S.set(bx, fy, C.goldDark);
    let px = bx - 1, py = fy + 2;
    for (let k = 0; k < 4; k++) {
      px += (k === 0 ? -1 : 0) + (k === 2 ? sw : 0);
      r(S, px - 1, py, 3, 2, C.out); r(S, px - 1, py, 3, 1, k % 2 ? C.hairMid : C.hairLight); r(S, px, py + 1, 1, 1, C.hairDark); py += 1;
    }
    r(S, px - 1, py, 2, 2, C.out); r(S, px - 1, py, 1, 1, C.hairMid); r(S, px - 1, py + 1, 1, 1, C.out);
  }

  /* ============================= 芽芽 ============================= */
  function drawYaya(S, phase, idle) {
    // S = 30 x 28, baseline feet around y=25
    const cx = 15;
    let cy = 17.5, rx = 8.3, ry = 7.5, leafLift = 0, dewDy = 0;
    if (!idle) {
      if (phase === 0) { cy = 18.5; rx = 9.1; ry = 6.9; leafLift = 1; dewDy = 1; }
      else if (phase === 1) { cy = 16.5; rx = 7.9; ry = 8.2; leafLift = -1; dewDy = -1; }
      else if (phase === 2) { cy = 16.5; rx = 8.1; ry = 7.9; leafLift = -1; dewDy = 0; }
      else { cy = 18.5; rx = 9.0; ry = 7.0; leafLift = 1; dewDy = 1; }
    } else if (idle === 1) { cy = 18.2; rx = 8.6; ry = 7.3; leafLift = 1; dewDy = 1; }

    // feet nubs
    S.ellipse(10, 25, 3.0, 1.9, C.bodyOut); S.ellipse(10, 25, 2.2, 1.2, C.bodyBase); r(S, 9, 25, 1, 1, C.bodyHi);
    S.ellipse(20, 25, 3.0, 1.9, C.bodyOut); S.ellipse(20, 25, 2.2, 1.2, C.bodyDark); r(S, 19, 25, 1, 1, C.bodyBase);
    // arms
    S.ellipse(6.2, cy + 2.5, 2.2, 2.5, C.bodyOut); S.ellipse(6.2, cy + 2.5, 1.5, 1.8, C.bodyBase); r(S, 5, cy + 1, 1, 2, C.bodyHi);
    S.ellipse(23.8, cy + 2.5, 2.2, 2.5, C.bodyOut); S.ellipse(23.8, cy + 2.5, 1.5, 1.8, C.bodyDark);
    // body
    S.ellipse(cx, cy, rx + 1, ry + 1, C.bodyOut);
    S.ellipse(cx, cy, rx, ry, C.bodyBase);
    S.ellipse(cx - 2, cy - 2, rx - 2.6, ry - 2.8, C.bodyLight);
    S.ellipse(cx - 3.2, cy - 3.4, rx - 4.8, ry - 4.8, C.bodyHi);
    S.dither(5, Math.round(cy + 1), Math.round(rx * 2 - 2), Math.round(ry - 1), C.bodyDark, 0.20, 0.45);
    S.dither(20, Math.round(cy), 5, 5, C.bodyDark, 0.25, 0.45);
    // cream belly
    S.ellipse(cx + 0.5, cy + 2.7, rx - 2.5, ry - 2.3, C.belly);
    r(S, 11, Math.round(cy + 1.5), 4, 2, '#fff9e6'); r(S, 10, Math.round(cy + 2), 1, 2, C.belly);
    S.dither(19, Math.round(cy + 3), 4, 4, C.bellyShade, 0.35, 0.5);
    dots(S, [[16, Math.round(cy + 6)], [17, Math.round(cy + 6)], [18, Math.round(cy + 5)]], C.bellyShade);
    // face
    for (const ex of [11, 18]) {
      r(S, ex, Math.round(cy) - 2, 2, 3, C.eye); r(S, ex, Math.round(cy) - 2, 1, 1, C.eyeHi); r(S, ex + 1, Math.round(cy), 1, 1, '#5a4332');
    }
    r(S, 11, Math.round(cy) - 3, 2, 1, C.bodyOut); r(S, 18, Math.round(cy) - 3, 2, 1, C.bodyOut);
    r(S, 11, Math.round(cy) + 1, 2, 1, C.blush); r(S, 18, Math.round(cy) + 1, 2, 1, C.blush);
    // small open smile (3x2)
    const my = Math.round(cy) + 1;
    r(S, 14, my, 3, 2, C.bodyOut); r(S, 14, my + 1, 3, 1, C.mouth); r(S, 15, my, 1, 1, C.mouth); r(S, 15, my + 1, 1, 1, '#d98578');

    // ----- leaf cap (bold simplified shapes) -----
    const ly = leafLift;
    // small stem
    r(S, 14, 5 + ly, 2, 3, C.bodyOut); r(S, 15, 5 + ly, 1, 2, C.bodyShade);
    // sprouts (behind cap): left & right leaves
    S.poly([[15, 6 + ly], [12, 5 + ly], [9, 2 + ly], [6, 1 + ly], [6, 3 + ly], [9, 5 + ly], [13, 7 + ly]], C.leafDark);
    S.poly([[14, 6 + ly], [12, 4 + ly], [9, 2 + ly], [7, 2 + ly], [8, 4 + ly], [10, 5 + ly], [13, 6 + ly]], C.leafLight);
    r(S, 9, 2 + ly, 2, 1, C.leafHi); r(S, 10, 4 + ly, 2, 1, C.leafHi);
    S.poly([[15, 6 + ly], [18, 5 + ly], [21, 2 + ly], [25, 1 + ly], [25, 3 + ly], [22, 5 + ly], [18, 7 + ly]], C.leafDark);
    S.poly([[16, 6 + ly], [18, 4 + ly], [21, 2 + ly], [24, 2 + ly], [23, 4 + ly], [20, 5 + ly], [17, 6 + ly]], C.leafBase);
    r(S, 20, 2 + ly, 3, 1, C.leafHi); r(S, 19, 4 + ly, 2, 1, C.leafLight);
    // dew at right tip
    const dx0 = 25, dy0 = 5 + ly + dewDy;
    r(S, dx0 - 1, dy0 + 1, 4, 3, C.dewShade); r(S, dx0, dy0, 2, 1, C.dewShade); r(S, dx0, dy0 + 4, 2, 1, C.dewShade);
    r(S, dx0, dy0 + 1, 3, 3, C.dew); r(S, dx0 + 1, dy0, 1, 1, C.dew); r(S, dx0 + 2, dy0 + 4, 1, 1, C.dew);
    r(S, dx0, dy0 + 1, 1, 2, C.dewLight); r(S, dx0 + 1, dy0 + 3, 1, 1, '#ffffff');
    // drooping side leaves
    S.poly([[11, 9 + ly], [6, 9 + ly], [2, 11 + ly], [2, 13 + ly], [5, 14 + ly], [9, 12 + ly], [13, 11 + ly]], C.leafDark);
    S.poly([[10, 10 + ly], [6, 10 + ly], [3, 11 + ly], [3, 13 + ly], [5, 13 + ly], [9, 11 + ly], [12, 11 + ly]], C.leafLight);
    r(S, 5, 10 + ly, 3, 1, C.leafHi); r(S, 3, 11 + ly, 1, 2, C.leafHi);
    S.poly([[19, 9 + ly], [24, 9 + ly], [28, 11 + ly], [28, 13 + ly], [25, 14 + ly], [21, 12 + ly], [17, 11 + ly]], C.leafDark);
    S.poly([[20, 10 + ly], [24, 10 + ly], [27, 11 + ly], [27, 13 + ly], [25, 13 + ly], [21, 11 + ly], [18, 11 + ly]], C.leafBase);
    r(S, 22, 10 + ly, 3, 1, C.leafLight); r(S, 25, 11 + ly, 2, 2, C.leafShade);
    // central leaf cap
    S.poly([[8, 11 + ly], [11, 7 + ly], [15, 5 + ly], [20, 6 + ly], [24, 11 + ly], [20, 11 + ly], [17, 12 + ly], [15, 13 + ly], [12, 12 + ly], [9, 12 + ly]], C.leafDark);
    S.poly([[10, 11 + ly], [12, 8 + ly], [15, 6 + ly], [19, 7 + ly], [22, 11 + ly], [19, 10 + ly], [16, 11 + ly], [15, 12 + ly], [13, 11 + ly], [10, 11 + ly]], C.leafBase);
    S.poly([[11, 9 + ly], [13, 7 + ly], [15, 7 + ly], [18, 8 + ly], [20, 10 + ly], [16, 9 + ly], [13, 10 + ly]], C.leafLight);
    r(S, 13, 7 + ly, 3, 1, C.leafHi); r(S, 11, 9 + ly, 2, 1, C.leafHi);
    S.line(15, 7 + ly, 15, 12 + ly, C.leafShade, 1);
    S.line(13, 8 + ly, 11, 11 + ly, C.leafShade, 1); S.line(17, 8 + ly, 20, 11 + ly, C.leafShade, 1);
    // cap edge light & partial outline accents
    dots(S, [[9, 8 + ly], [20, 7 + ly]], C.leafHi);
  }

  /* ============================= 风铃雀 ============================= */
  function drawSparrow(S, phase, bobY) {
    // S = 34 x 30, faces right, hover/flap frames 0..3 (0 up, 1 mid, 2 down, 3 mid)
    const wing = phase == null ? 1 : phase;
    const oy = Math.round(bobY || 0);
    const cx = 18, cy = 16 + oy;
    // --- tail & brass bell (behind body) ---
    S.line(11, 19 + oy, 5, 24 + oy, C.blueOut, 1, 4);
    S.line(11, 18 + oy, 6, 23 + oy, C.blueBase, 1, 2);
    r(S, 8, 20 + oy, 2, 1, C.blueLight); r(S, 5, 23 + oy, 2, 1, C.blueDark);
    // bell (4x5)
    S.ellipse(4, 26 + oy, 2.8, 2.9, C.blueOut); S.ellipse(4, 26 + oy, 2.1, 2.2, C.bellDark);
    r(S, 3, 24 + oy, 2, 1, C.blueOut); r(S, 2, 26 + oy, 4, 2, C.bell); r(S, 3, 25 + oy, 2, 1, C.bell); r(S, 3, 25 + oy, 1, 1, C.bellLight);
    r(S, 4, 27 + oy, 1, 2, C.bellDark); r(S, 2, 28 + oy, 4, 1, C.bellDark); r(S, 2, 26 + oy, 1, 1, C.bellLight);

    // --- wings ---
    // wing feather positions for far (left/back) and near (right/front) wings, 3 rounded feathers each
    const W = {
      0: { far: [[11, 12], [8, 8], [5, 5]], near: [[23, 12], [26, 9], [29, 6]] },
      1: { far: [[10, 14], [7, 14], [4, 13]], near: [[23, 14], [26, 13], [29, 13]] },
      2: { far: [[11, 17], [8, 20], [5, 23]], near: [[23, 17], [25, 20], [27, 23]] },
      3: { far: [[10, 15], [7, 16], [4, 16]], near: [[23, 15], [26, 15], [29, 15]] }
    }[wing];
    // far wing (shaded)
    for (let i = 0; i < 3; i++) {
      const p = W.far[i], rad = 3.3 - i * 0.35;
      S.ellipse(p[0], p[1] + oy, rad + 1, rad * 0.86 + 1, C.blueOut);
      S.ellipse(p[0], p[1] + oy, rad, rad * 0.86, i === 2 ? C.blueBase : C.blueDark);
      r(S, p[0] - 1, p[1] - 2 + oy, 2, 1, i === 2 ? C.blueLight : C.blueBase);
    }
    // far wing pale tips
    const ft = W.far[2];
    r(S, ft[0] - 2, ft[1] - 2 + oy, 3, 1, C.blueLight); r(S, ft[0] - 3, ft[1] - 1 + oy, 2, 1, C.blueLight);

    // body
    S.ellipse(cx, cy, 9, 8, C.blueOut);
    S.ellipse(cx, cy, 8, 7, C.blueBase);
    S.ellipse(cx - 2, cy - 2, 6, 5, C.blueLight);
    S.ellipse(cx - 3, cy - 3, 4, 3, C.blueHi);
    // golden belly
    S.ellipse(cx + 1, cy + 3.2, 5.5, 4.3, C.bellyGold);
    S.ellipse(cx + 1.6, cy + 3.8, 4.1, 3.0, C.bellyGoldLight);
    S.dither(cx + 5, cy + 3, 3, 4, C.bellyGoldShade, 0.4, 0.6);
    S.dither(cx - 6, cy + 2, 4, 4, C.blueBase, 0.28, 0.45);
    // warm underside
    r(S, 14, cy + 6, 7, 1, C.bellyGoldShade, 0.7);
    // little feet
    r(S, 17, 23 + oy, 3, 2, C.footDark); r(S, 18, 23 + oy, 2, 1, C.foot); r(S, 21, 23 + oy, 2, 2, C.footDark); r(S, 22, 23 + oy, 1, 1, C.foot);

    // crest tuft (three curved feathers, swept up-right)
    S.poly([[15, 10 + oy], [13, 6 + oy], [11, 3 + oy], [14, 4 + oy], [17, 8 + oy]], C.blueOut);
    S.poly([[16, 9 + oy], [14, 6 + oy], [12, 4 + oy], [15, 5 + oy], [17, 8 + oy]], C.blueBase);
    r(S, 14, 5 + oy, 2, 1, C.blueLight);
    S.poly([[17, 9 + oy], [17, 5 + oy], [19, 1 + oy], [21, 4 + oy], [20, 9 + oy]], C.blueOut);
    S.poly([[18, 8 + oy], [18, 5 + oy], [19, 2 + oy], [20, 5 + oy], [19, 8 + oy]], C.blueLight);
    r(S, 19, 2 + oy, 1, 2, C.blueHi);
    S.poly([[19, 10 + oy], [23, 7 + oy], [26, 6 + oy], [24, 9 + oy], [21, 11 + oy]], C.blueOut);
    S.poly([[20, 10 + oy], [23, 8 + oy], [25, 7 + oy], [23, 9 + oy], [21, 10 + oy]], C.blueBase);
    r(S, 23, 7 + oy, 2, 1, C.blueHi);

    // face
    r(S, 21, 12 + oy, 4, 4, C.blueOut); r(S, 22, 13 + oy, 2, 2, C.eye); r(S, 22, 13 + oy, 1, 1, C.eyeHi); r(S, 23, 15 + oy, 1, 1, C.bellyGoldLight);
    r(S, 21, 11 + oy, 4, 1, C.blueOut); r(S, 22, 11 + oy, 2, 1, C.blueLight);
    r(S, 20, 16 + oy, 3, 1, C.blush); r(S, 21, 17 + oy, 1, 1, C.blush);
    // beak (open, singing)
    S.ellipse(27, 14 + oy, 3.2, 1.8, C.blueOut);
    r(S, 26, 14 + oy, 4, 2, C.beak); r(S, 26, 14 + oy, 2, 1, C.bellyGoldLight); r(S, 29, 15 + oy, 1, 1, C.beakDark);
    // lower beak
    S.ellipse(26.2, 18 + oy, 2.6, 1.8, C.blueOut);
    r(S, 25, 18 + oy, 4, 2, C.beakDark); r(S, 25, 18 + oy, 2, 1, C.beak); r(S, 24, 19 + oy, 2, 1, C.beakDark);
    // throat fluff
    r(S, 20, 19 + oy, 3, 2, C.blueHi); r(S, 21, 21 + oy, 2, 1, C.blueLight);

    // near wing (in front, lighter with pale tips)
    for (let i = 0; i < 3; i++) {
      const p = W.near[i], rad = 3.6 - i * 0.32;
      S.ellipse(p[0], p[1] + oy, rad + 1, rad * 0.9 + 1, C.blueOut);
      S.ellipse(p[0], p[1] + oy, rad, rad * 0.9, i === 2 ? C.blueLight : (i === 1 ? C.blueBase : C.blueBase));
    }
    // feather highlights & tips
    const n1 = W.near[1], n2 = W.near[2];
    r(S, n1[0] - 1, n1[1] - 2 + oy, 2, 1, C.blueHi);
    r(S, n2[0] - 1, n2[1] - 2 + oy, 2, 1, C.blueHi); r(S, n2[0], n2[1] - 1 + oy, 2, 1, C.blueLight);
    r(S, W.near[0][0] - 1, W.near[0][1] - 2 + oy, 2, 1, C.blueHi);
    // wing shoulder fluff
    S.ellipse(22, 14 + oy, 3, 2.8, C.blueOut); S.ellipse(22, 14 + oy, 2.2, 2.1, C.blueLight); r(S, 21, 13 + oy, 2, 1, C.bluePale);
  }

  /* ============================= bake all ============================= */
  function generate() {
    const hero = { down: [], up: [], side: [], idle: { down: [], up: [], side: [] } };
    for (const d of ['down', 'up', 'side']) {
      for (let f = 0; f < 4; f++) {
        const S = new Surface(30, 38);
        if (d === 'down') drawXuanFront(S, f, 0); else if (d === 'up') drawXuanBack(S, f, 0); else drawXuanSide(S, f, 0);
        hero[d].push(S.toCanvas());
      }
      for (let f = 0; f < 2; f++) {
        const S = new Surface(30, 38);
        if (d === 'down') drawXuanFront(S, 0, f + 1); else if (d === 'up') drawXuanBack(S, 0, f + 1); else drawXuanSide(S, 0, f + 1);
        hero.idle[d].push(S.toCanvas());
      }
    }
    const yaya = [];
    for (let f = 0; f < 4; f++) { const S = new Surface(30, 28); drawYaya(S, f, 0); yaya.push(S.toCanvas()); }
    for (let f = 1; f <= 2; f++) { const S = new Surface(30, 28); drawYaya(S, 0, f); yaya.push(S.toCanvas()); }
    const sparrow = [];
    for (let f = 0; f < 4; f++) { const S = new Surface(34, 30); drawSparrow(S, f, 0); sparrow.push(S.toCanvas()); }
    return { hero, yaya, sparrow, sizes: { hero: [30, 38], yaya: [30, 28], sparrow: [34, 30] } };
  }

  global.PixelSprites = { generate, C, drawXuanFront, drawXuanBack, drawXuanSide, drawYaya, drawSparrow };
})(window);
