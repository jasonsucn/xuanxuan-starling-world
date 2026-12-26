/* Refined battle sprites (v2) for 露露蜗 — head fully readable beside the dew-drop spiral shell. */
(function (global) {
  'use strict';
  const C = global.PixelBattleArt.C;
  function r(S, x, y, w, h, c, a) { S.rect(x, y, w, h, c, a); return S; }

  function drawSnailBattle(S, oy, blink) {
    oy = oy || 0;
    // ---------- slug foot & body under the shell ----------
    S.ellipse(41, 59 + oy, 33, 8.2, C.out);
    S.ellipse(41, 58 + oy, 31.8, 6.8, C.bodyShade);
    S.ellipse(38, 57 + oy, 27, 6.4, C.bodyBase);
    S.ellipse(30, 55 + oy, 18, 4.2, C.bodyLight);
    // foot folds
    for (const [fx, fw] of [[21, 8], [36, 10], [52, 9], [65, 6]]) { S.ellipse(fx, 61 + oy, fw * 0.5, 2.1, C.out); S.ellipse(fx, 60.5 + oy, fw * 0.4, 1.3, C.bodyShade); }
    S.hline(17, 56 + oy, 24, C.bodyLight, 0.9); S.hline(46, 55 + oy, 18, C.bodyLight, 0.7);
    S.set(69, 55 + oy, C.bodyHi); S.set(68, 56 + oy, C.bodyLight); S.set(70, 57 + oy, C.bodyHi); S.set(67, 58 + oy, C.bodyLight);
    // body hump (mostly beneath the shell)
    S.ellipse(44, 51 + oy, 24, 10, C.out); S.ellipse(44, 50 + oy, 22.5, 8.6, C.bodyBase); S.ellipse(38, 48 + oy, 15, 5.4, C.bodyLight);
    S.dither(45, 50 + oy, 20, 8, C.bodyDark, 0.23, 0.55);

    // ---------- head, fully visible to the left of the shell ----------
    S.ellipse(24, 40 + oy, 17, 16, C.out);
    S.ellipse(24, 40 + oy, 15.4, 14.2, C.bodyBase);
    S.ellipse(19, 34 + oy, 11, 9, C.bodyLight);
    S.ellipse(16, 31 + oy, 6.5, 4.8, C.bodyHi);
    S.dither(29, 42 + oy, 10, 10, C.bodyDark, 0.23, 0.5);
    S.hline(12, 49 + oy, 22, C.bodyDark, 0.45);
    // cheeks
    S.ellipse(11.8, 47.2 + oy, 4.2, 2.8, C.pink, 0.95); S.ellipse(36.2, 46.4 + oy, 4.0, 2.7, C.pink, 0.95);
    r(S, 10, 46 + oy, 2, 1, C.pinkLight); r(S, 35, 45 + oy, 2, 1, C.pinkLight);

    // antennae: left leaf-tipped feeler
    S.line(17, 29 + oy, 12, 21 + oy, C.leafOut, 1, 4); S.line(12, 21 + oy, 8, 15 + oy, C.leafOut, 1, 3);
    S.line(17, 29 + oy, 12, 21 + oy, C.bodyBase, 1, 2); S.line(12, 21 + oy, 8, 15 + oy, C.bodyLight, 1, 1);
    S.poly([[8, 16 + oy], [2, 14 + oy], [0, 9 + oy], [5, 9 + oy], [10, 12 + oy]], C.leafOut);
    S.poly([[8, 15 + oy], [3, 13 + oy], [2, 10 + oy], [6, 11 + oy], [9, 13 + oy]], C.leafBase);
    r(S, 4, 11 + oy, 3, 1, C.leafLight); S.set(3, 12 + oy, C.leafHi); S.set(6, 13 + oy, C.leafHi);
    // right feeler with leaf tip + dewdrop
    S.line(29, 27 + oy, 31, 18 + oy, C.leafOut, 1, 4); S.line(31, 18 + oy, 35, 11 + oy, C.leafOut, 1, 3);
    S.line(29, 27 + oy, 31, 18 + oy, C.bodyBase, 1, 2); S.line(31, 18 + oy, 35, 11 + oy, C.bodyLight, 1, 1);
    S.poly([[34, 12 + oy], [39, 8 + oy], [45, 7 + oy], [45, 11 + oy], [40, 14 + oy]], C.leafOut);
    S.poly([[35, 12 + oy], [39, 9 + oy], [43, 8 + oy], [43, 11 + oy], [40, 13 + oy]], C.leafBase);
    r(S, 39, 9 + oy, 3, 1, C.leafHi); S.set(41, 10 + oy, C.leafLight); S.set(38, 12 + oy, C.leafHi);
    S.ellipse(45, 15 + oy, 3.2, 4.0, C.dewShade); S.ellipse(45, 15 + oy, 2.4, 3.2, C.dew); S.ellipse(44.2, 14 + oy, 1.2, 1.6, C.dewLight); S.set(44, 13 + oy, '#ffffff'); S.set(46, 17 + oy, C.dewShade);
    // sparkly forehead star freckle
    S.set(21, 31 + oy, C.bodyHi); S.set(20, 30 + oy, C.bodyHi); S.set(21, 30 + oy, C.bodyLight); S.set(22, 30 + oy, C.bodyHi); S.set(21, 29 + oy, C.bodyHi);

    // eyes
    function eyeSnail(ex, ey, blinking) {
      if (blinking) {
        S.hline(ex - 4, ey + 1, 8, C.eye); S.set(ex - 5, ey, C.eye); S.set(ex + 4, ey, C.eye); S.set(ex - 3, ey + 2, C.eyeWarm); S.set(ex + 3, ey + 2, C.eyeWarm); S.set(ex - 5, ey - 1, C.eye); S.set(ex + 5, ey - 1, C.eye);
        return;
      }
      S.ellipse(ex, ey, 4.6, 6.0, C.eye);
      S.ellipse(ex, ey + 1.6, 3.5, 3.8, C.eyeWarm);
      S.ellipse(ex, ey + 2.0, 1.9, 2.1, '#38271f');
      S.ellipse(ex - 1.6, ey - 2.2, 1.7, 1.9, C.eyeHi);
      S.ellipse(ex + 1.7, ey + 2.2, 1.0, 1.0, C.eyeHi);
      S.set(ex + 2, ey - 1, '#d6b997'); S.hline(ex - 3, ey - 5, 6, C.out, 0.85); S.set(ex - 5, ey - 4, C.out); S.set(ex + 5, ey - 3, C.out);
    }
    eyeSnail(16.5, 40.4 + oy, blink); eyeSnail(30.6, 39.8 + oy, blink);
    // brows
    S.hline(12, 32 + oy, 6, C.leafDark); S.set(18, 31 + oy, C.leafDark); S.set(11, 33 + oy, C.leafDark);
    S.hline(28, 31 + oy, 6, C.leafDark); S.set(27, 32 + oy, C.leafDark); S.set(34, 30 + oy, C.leafDark);
    // tiny smile
    const my = 48 + oy;
    S.ellipse(24, my, 4.4, 2.9, C.out); S.ellipse(24, my + 0.3, 3.5, 2.1, C.mouth); S.ellipse(24, my + 1.0, 2.3, 1.2, '#d98679'); S.ellipse(24, my + 1.45, 1.3, 0.7, '#f3a598'); S.set(19, my - 2, C.blush); S.set(29, my - 2, C.blush);

    // ---------- dew-drop spiral shell ----------
    const sx = 58.6, sy = 32.5 + oy;
    S.ellipse(sx + 0.6, sy + 1.4, 22.6, 21.8, C.shellOut);
    S.ellipse(sx, sy, 21.4, 20.6, C.shellShade);
    S.ellipse(sx - 0.8, sy - 0.8, 20.2, 19.4, C.shellBase);
    S.ellipse(sx - 2.6, sy - 2.6, 17.0, 16.2, C.shellMid);
    S.ellipse(sx - 5.5, sy - 5.5, 12.0, 11.0, C.shellLight);
    S.ellipse(sx - 8.5, sy - 8.5, 6.6, 5.6, C.shellHi);
    S.ellipse(sx + 7, sy + 7.2, 12.6, 10.6, C.shellDark, 0.72);
    S.dither(51, 41 + oy, 20, 13, C.shellDark, 0.3, 0.55);
    S.ellipse(sx + 11, sy + 12, 7.0, 4.6, C.shellOut, 0.75);
    // spiral coil
    const startA = -0.9, turns = 3.8 * Math.PI * 2; let prevX = sx - 2, prevY = sy - 1;
    for (let k = 1; k <= 130; k++) {
      const f = k / 130, a = startA + f * turns, rad = 1.7 + f * 16.0;
      const px = Math.round(sx - 3 + Math.cos(a) * rad), py = Math.round(sy - 1 + Math.sin(a) * rad * 0.95);
      S.line(prevX, prevY, px, py, C.shellShade, 1, 2);
      S.line(prevX, prevY - 1, px, py - 1, C.shellLight, 0.72, 1);
      prevX = px; prevY = py;
    }
    // glass highlights & bubbles
    S.ellipse(sx - 8.5, sy - 10.5, 4.0, 2.4, '#f0fcf6', 0.96); S.ellipse(sx - 10, sy - 11.2, 2.0, 1.1, '#ffffff');
    S.ellipse(sx - 13.5, sy - 4, 1.3, 1.0, '#ffffff', 0.9); S.ellipse(sx - 3, sy - 14.5, 1.1, 1.0, C.shellWhite, 0.9); S.ellipse(sx + 8, sy - 8.5, 1.0, 1.0, C.shellHi, 0.8);
    S.set(sx - 1, sy - 4, C.shellWhite); S.set(sx + 2, sy + 4, C.shellHi); S.set(sx + 6, sy + 9, C.shellLight, 0.9); S.set(sx - 12, sy + 3, C.shellHi, 0.8); S.set(sx - 7, sy + 8, C.shellHi, 0.7);
    for (let a = Math.PI * 1.02; a < Math.PI * 1.66; a += 0.08) { const x = Math.round(sx + Math.cos(a) * 20.8), y = Math.round(sy + Math.sin(a) * 20.0); S.set(x, y, C.shellHi, 0.9); S.set(x - 1, y + 1, C.shellLight, 0.75); }
    // mossy leaf collar at the shell base
    S.poly([[35, 52 + oy], [40, 48 + oy], [47, 48 + oy], [45, 54 + oy], [40, 56 + oy], [34, 56 + oy]], C.leafOut);
    S.poly([[36, 52 + oy], [40, 49 + oy], [45, 50 + oy], [43, 54 + oy], [39, 55 + oy]], C.leafBase); S.set(40, 51 + oy, C.leafHi); S.set(42, 52 + oy, C.leafLight); S.set(37, 53 + oy, C.leafLight);
    S.poly([[65, 49 + oy], [70, 46 + oy], [76, 50 + oy], [73, 55 + oy], [67, 55 + oy]], C.leafOut);
    S.poly([[67, 49 + oy], [70, 47 + oy], [74, 50 + oy], [72, 54 + oy], [68, 54 + oy]], C.leafShade); S.set(71, 49 + oy, C.leafLight);
    // tiny golden star flower tucked at shell top-left
    const fx = 37.5, fy = 19 + oy;
    for (const [dx, dy] of [[0, -4], [-3, -3], [-4, 0], [-3, 3], [0, 4], [3, 3], [4, 0], [3, -3]]) { S.ellipse(fx + dx, fy + dy, 1.5, 1.5, C.goldLight); S.set(fx + dx, fy + dy, C.gold); }
    S.ellipse(fx, fy, 1.8, 1.8, C.goldDeep); S.set(fx - 1, fy - 1, C.creamLight); S.set(fx + 3, fy - 1, C.goldLight); S.set(fx - 3, fy + 2, C.goldLight);
  }

  global.PixelBattleArtV2 = { drawSnailBattle };
})(window);
