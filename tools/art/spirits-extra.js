/* M0 new / rebuilt code-generated pixel art for 《萱萱的星灵世界》.
 * Windbell Sparrow is deliberately reconstructed with an unmistakable side-profile bird anatomy:
 * separate head, protruding two-part beak, white eye, swept crest, layered wing feathers, forked tail + brass bell.
 * No AI images, no external sprites. Uses the same PixelCore.Surface primitives as the approved pixel pipeline.
 */
(function (global) {
  'use strict';
  const { Surface } = global.PixelCore;
  const SW = 52, SH = 55;

  const C = {
    out: '#1c2d54', outSoft: '#2c4677',
    bodyDark: '#2381c4', body: '#47b6e8', bodyLight: '#8fe4fb', bodyPale: '#d7fcff', bodyHi: '#f4feff',
    belly: '#ffe6a8', bellyLight: '#fff6d6', bellyShade: '#e3b76b',
    orange: '#ff9f3d', orangeLight: '#ffd15c', orangeShade: '#cf642e',
    brassDark: '#7a5328', brass: '#e8b24a', brassLight: '#ffec9c', brassHi: '#fffbe0',
    pink: '#ffb1b0', pinkLight: '#ffd6c9',
    crestMid: '#6bd2f2', crestLight: '#bbf5ff'
  };

  function P(S, pts, color) { S.poly(pts, color); return S; }
  function thickLine(S, x0, y0, x1, y1, color, w) { S.line(x0, y0, x1, y1, color, 1, w || 1); }

  // A single tapered pixel feather with dark silhouette, blue vane and pale tip. Starts at base (bx,by), points along angle.
  function feather(S, bx, by, angleDeg, length, halfW, opts) {
    opts = opts || {};
    const a = angleDeg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const tip = [bx + dx * length, by + dy * length];
    const dark = opts.dark || C.out, base = opts.base || C.body, light = opts.light || C.bodyLight, tipc = opts.tip || C.bodyPale;
    // outline silhouette (slightly wider)
    P(S, [[bx + nx * (halfW + 1.2), by + ny * (halfW + 1.2)], [bx + dx * (length * 0.58) + nx * (halfW + 1.15), by + dy * (length * 0.58) + ny * (halfW + 1.15)], [tip[0] + dx * 0.7, tip[1] + dy * 0.7], [bx + dx * (length * 0.58) - nx * (halfW + 1.15), by + dy * (length * 0.58) - ny * (halfW + 1.15)], [bx - nx * (halfW + 1.2), by - ny * (halfW + 1.2)]], dark);
    // base color
    P(S, [[bx + nx * halfW, by + ny * halfW], [bx + dx * (length * 0.62) + nx * halfW, by + dy * (length * 0.62) + ny * halfW], [tip[0], tip[1]], [bx + dx * (length * 0.62) - nx * halfW, by + dy * (length * 0.62) - ny * halfW], [bx - nx * halfW, by - ny * halfW]], base);
    // mid light band
    P(S, [[bx + dx * (length * 0.3) + nx * halfW * 0.8, by + dy * (length * 0.3) + ny * halfW * 0.8], [bx + dx * (length * 0.65) + nx * halfW * 0.58, by + dy * (length * 0.65) + ny * halfW * 0.58], [tip[0], tip[1]], [bx + dx * (length * 0.65) - nx * halfW * 0.25, by + dy * (length * 0.65) - ny * halfW * 0.25]], light);
    // pale tip
    P(S, [[bx + dx * (length * 0.7) + nx * halfW * 0.56, by + dy * (length * 0.7) + ny * halfW * 0.56], [tip[0], tip[1]], [bx + dx * (length * 0.7) - nx * halfW * 0.2, by + dy * (length * 0.7) - ny * halfW * 0.2]], tipc);
    // quill line
    S.line(bx + dx * (length * 0.2), by + dy * (length * 0.2), tip[0] - dx * 1.2, tip[1] - dy * 1.2, opts.quill || C.outSoft);
    return S;
  }

  function drawBell(S, cx, cy, swing) {
    swing = swing || 0;
    // cord from tail to bell
    S.line(cx - 2 + swing * 0.4, cy - 11, cx + swing, cy - 6, '#8f5d24');
    S.line(cx - 2 + swing * 0.4 + 1, cy - 11, cx + swing + 1, cy - 6, C.brassLight);
    // bell silhouette
    const x = cx + swing;
    P(S, [[x - 3, cy - 5], [x + 3, cy - 5], [x + 5, cy - 1], [x + 6, cy + 3], [x + 7, cy + 4], [x - 7, cy + 4], [x - 6, cy + 3], [x - 5, cy - 1]], C.out);
    P(S, [[x - 2, cy - 3], [x + 2, cy - 3], [x + 4, cy], [x + 5, cy + 3], [x - 5, cy + 3], [x - 4, cy]], C.brass);
    P(S, [[x - 2, cy - 3], [x + 1, cy - 3], [x + 2, cy + 1], [x - 3, cy + 1], [x - 4, cy]], C.brassLight);
    S.rect(x - 3, cy - 4, 3, 1, C.brassHi); S.set(x - 4, cy - 1, C.brassHi); S.set(x + 3, cy + 1, C.brassDark);
    S.rect(x - 5, cy + 4, 10, 1, C.brassDark); S.rect(x - 1, cy + 5, 3, 2, C.out); S.set(x, cy + 6, C.brass);
    // sparkle
    S.set(x + 6, cy - 6, '#fffbe0'); S.set(x + 7, cy - 5, '#fff2b0'); S.set(x + 5, cy - 5, '#fff2b0'); S.set(x + 6, cy - 4, '#fff2b0');
    return S;
  }

  function drawNearWing(S, wingA, bob) {
    // near wing is painted before the head so that raised wings pass *behind* the face and never hide the eye or beak
    feather(S, 27.5, 22 + bob * 0.4, wingA + 15, 13, 3.1, { base: C.body, light: C.bodyLight, tip: C.bodyPale, dark: C.out, quill: C.outSoft });
    feather(S, 27.2, 21.4 + bob * 0.4, wingA + 1, 16, 3.6, { base: C.body, light: C.bodyLight, tip: C.bodyPale, dark: C.out, quill: C.outSoft });
    feather(S, 27.0, 21 + bob * 0.4, wingA - 13, 14, 3.1, { base: C.crestMid, light: C.bodyLight, tip: '#f0ffff', dark: C.out, quill: C.outSoft });
    S.ellipse(28.4, 21.6 + bob * 0.4, 4.6, 4.2, C.out);
    S.ellipse(28.4, 21.3 + bob * 0.4, 3.7, 3.3, C.bodyLight);
    S.ellipse(27.7, 20.5 + bob * 0.4, 2.3, 1.9, C.bodyPale);
    S.rect(27, 19 + Math.round(bob * 0.4), 2, 1, C.bodyHi);
    S.set(36, 22, '#f4feff'); S.set(20, 18, '#d7fcff');
  }

  function drawSparrowCore(S, f, idle) {
    const phase = f / 4 * Math.PI * 2; // four-frame wing cycle: up → mid → down → mid
    const flap = Math.sin(phase); // values approx 0, +1, 0, -1 depending on sign; we map explicit poses below
    const wingAngles = [-78, -36, 13, -28]; // shoulder degrees (screen y down): negative = raised
    const farAngles = [-104, -68, 6, -64];
    const bob = [0, -1, 0, 1][f] || 0;
    const wingA = wingAngles[f] !== undefined ? wingAngles[f] : -36;
    const farA = farAngles[f] !== undefined ? farAngles[f] : -68;
    const bodyCy = 22 + bob * 0.5;
    const headCy = 14 + bob * 0.45;

    // ---------- tail feathers behind body, clearly pointed & layered ----------
    feather(S, 17, 25 + bob * 0.5, 164 + f * 1.5, 15, 3.1, { base: C.bodyDark, light: C.body, tip: C.bodyLight, quill: C.out });
    feather(S, 18, 27 + bob * 0.5, 148 - f * 1.2, 13, 2.7, { base: C.body, light: C.bodyLight, tip: C.bodyPale, quill: C.outSoft });
    // bell cord hangs beneath the forked tail
    drawBell(S, 12, 36 + bob * 0.4, [1, 0, -1, 0][f] || 0);

    // ---------- far wing (behind body, darker) ----------
    feather(S, 27, 20 + bob * 0.5, farA + 12, 15, 2.8, { base: C.bodyDark, light: C.body, tip: C.bodyLight, quill: C.out });
    feather(S, 27, 21 + bob * 0.5, farA, 18, 3.1, { base: C.bodyDark, light: C.body, tip: C.bodyLight, quill: C.out });
    feather(S, 26, 22 + bob * 0.5, farA - 12, 15, 2.7, { base: C.bodyDark, light: C.body, tip: C.body, quill: C.out });

    // ---------- body: separate plump torso, dark outline ----------
    S.ellipse(24, bodyCy + 0.6, 11.4, 9.2, C.out);
    S.ellipse(24, bodyCy, 10.4, 8.1, C.bodyDark);
    S.ellipse(23.5, bodyCy - 0.7, 9.3, 7.0, C.body);
    S.ellipse(22.5, bodyCy - 2.0, 6.8, 4.6, C.bodyLight);
    S.ellipse(20.8, bodyCy - 3.1, 3.6, 2.2, C.bodyPale);
    S.ellipse(21.5, bodyCy - 3.3, 1.9, 1.0, C.bodyHi);
    // cream belly & golden lower fluff
    S.ellipse(28, bodyCy + 4.6, 7.2, 4.5, C.belly);
    S.ellipse(27, bodyCy + 3.8, 5.7, 3.2, C.bellyLight);
    S.ellipse(30, bodyCy + 6.3, 4.3, 2.3, C.bellyShade, 0.55);
    S.ellipse(27, bodyCy + 4.1, 4.2, 2.0, C.bellyLight);
    // feather tufts on breast
    S.line(23, bodyCy + 5, 25, bodyCy + 6, '#d8a85e'); S.line(27, bodyCy + 6, 30, bodyCy + 7, '#d8a85e');
    S.line(24, bodyCy + 3, 27, bodyCy + 4, '#fff9e6');
    // near wing sits on the torso, behind the head
    drawNearWing(S, wingA, bob);

    // ---------- tucked feet (tiny orange toes under belly) ----------
    S.line(26, bodyCy + 8, 25, bodyCy + 10, C.orangeShade, 2, 2); S.line(25, bodyCy + 10, 22, bodyCy + 10, C.orange, 1, 2);
    S.line(29, bodyCy + 8, 28, bodyCy + 10, C.orangeShade, 2, 2); S.line(28, bodyCy + 10, 31, bodyCy + 10, C.orange, 1, 2);
    S.set(22, bodyCy + 10, C.orangeLight); S.set(31, bodyCy + 10, C.orangeLight);

    // ---------- head: round & clearly distinct from torso ----------
    const hx = 35, hy = headCy;
    S.ellipse(hx, hy, 8.2, 7.8, C.out);
    S.ellipse(hx, hy, 7.1, 6.7, C.body);
    S.ellipse(hx - 1.6, hy - 1.9, 5.2, 4.4, C.bodyLight);
    S.ellipse(hx - 2.6, hy - 2.8, 2.8, 2.2, C.bodyPale);
    S.ellipse(hx + 0.6, hy + 3.2, 5.6, 3.6, C.bellyLight);
    S.ellipse(hx + 2.2, hy + 3.7, 3.8, 2.4, C.belly);
    // rosy cheek
    S.ellipse(hx - 0.8, hy + 3.2, 2.2, 1.4, C.pink, 0.92); S.rect(hx - 2, hy + 3, 1, 1, C.pinkLight);
    // eye — white sclera + dark pupil + highlight, unmistakable bird eye
    S.ellipse(37.6, hy - 0.6, 3.4, 3.8, C.out);
    S.ellipse(37.6, hy - 0.6, 2.6, 3.0, '#fffdf2');
    S.ellipse(38.3, hy - 0.4, 1.65, 2.15, '#172643');
    S.ellipse(38.5, hy + 0.4, 1.0, 1.3, '#3c5a86', 0.65);
    S.rect(37, hy - 2, 1, 1, '#ffffff'); S.set(39, hy + 1, '#dffbff');
    // thin eyebrow / eye-ring fluff
    S.line(35, hy - 4, 39, hy - 4, C.outSoft);

    // ---------- crest: three swept-back plumes on the crown ----------
    const cnx = 33, cny = hy - 6;
    feather(S, cnx - 1, cny + 1, -115 + (f === 1 ? 4 : f === 3 ? -3 : 0), 12, 2.0, { base: C.crestMid, light: C.crestLight, tip: '#e9fdff', dark: C.out, quill: C.outSoft });
    feather(S, cnx + 2, cny, -102 + (f === 1 ? 3 : f === 3 ? -4 : 0), 14, 2.2, { base: C.body, light: C.bodyLight, tip: C.bodyPale, dark: C.out, quill: C.outSoft });
    feather(S, cnx + 5, cny + 0.5, -86 + (f === 1 ? 2 : f === 3 ? -2 : 0), 12, 2.0, { base: C.crestMid, light: C.crestLight, tip: '#e9fdff', dark: C.out, quill: C.outSoft });

    // ---------- beak: prominent two-part orange triangular beak pointing right ----------
    // upper mandible
    P(S, [[41, 12.6], [50.2, 15.2], [43, 17.8], [41.5, 16.2]], C.out);
    P(S, [[42, 13.4], [48.6, 15.3], [42.8, 16.9], [42.2, 15.6]], C.orange);
    P(S, [[42.4, 13.7], [47.3, 15.15], [43.2, 15.4]], C.orangeLight);
    // lower mandible (slightly parted)
    P(S, [[42.6, 17.4], [49, 16.3], [44.2, 20.1], [41.9, 18.5]], C.out);
    P(S, [[42.9, 17.9], [47.4, 17.0], [44.1, 19.0], [42.6, 18.3]], C.orangeShade);
    P(S, [[43.4, 18.2], [46.2, 17.7], [44.1, 18.8]], C.orange);
    // nostril & beak glint
    S.set(43, 14, C.orangeShade); S.set(43, 14, C.out); S.set(45, 14, C.orangeLight);

    return S;
  }

  // Public frame painter: adds top breathing room so the three swept crest plumes are never clipped.
  function drawSparrowV2(S, f, idle) {
    const tmp = new Surface(52, 48);
    drawSparrowCore(tmp, f, idle);
    const oy = 7;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 52; x++) {
      const p = tmp.get(x, y);
      if (p && p[3] > 0) S.set(x, y + oy, p, p[3] / 255);
    }
    return S;
  }

  function bakeSparrow() {
    const frames = [];
    for (let f = 0; f < 4; f++) { const S = new Surface(SW, SH); drawSparrowV2(S, f, false); frames.push(S); }
    const sheet = new Surface(SW * 4, SH);
    frames.forEach((S, i) => { for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const p = S.get(x, y); if (p && p[3] > 0) sheet.set(i * SW + x, y, p, p[3] / 255); } });
    return { sheet, frames };
  }

  // Small overland sprite for the wild star spirit Lulu the dew snail (friendly, clearly a shelled snail)
  function drawLuluWorld(S) {
    const out = '#1c2b46';
    // slug body
    S.ellipse(22, 25, 15, 6.5, out); S.ellipse(22, 24.4, 14, 5.4, '#8ad9ae'); S.ellipse(24, 26.4, 11.5, 3.4, '#d8f1bd');
    S.ellipse(17, 23, 9, 3.3, '#6cc69e'); S.ellipse(30, 23.8, 5, 2.8, '#a7e5b9');
    // tail
    S.poly([[8, 24], [3, 28], [9, 29], [14, 27]], out); S.poly([[9, 25], [5, 27], [10, 27.5], [14, 26]], '#7bcfa4');
    // shell (large, blue spiral)
    S.ellipse(20, 17, 11.5, 10.5, out); S.ellipse(20, 16.6, 10.3, 9.2, '#227ba8'); S.ellipse(19.5, 15.6, 9.0, 7.9, '#42b6d5');
    S.ellipse(17.5, 13.4, 6.0, 5.0, '#77dcef'); S.ellipse(15.8, 11.8, 3.5, 2.6, '#c1f8fb'); S.ellipse(14.8, 11, 1.8, 1.1, '#ffffff');
    // spiral
    S.line(20, 16, 24, 15, '#1b668b', 3, 2); S.line(24, 15, 26, 18, '#1b668b', 2, 2); S.line(26, 18, 25, 21, '#1b668b', 2, 2); S.line(25, 21, 21, 23, '#1b668b', 2, 2); S.line(21, 23, 17, 22, '#1b668b', 2, 2); S.line(17, 22, 16, 19, '#1b668b', 2, 2); S.line(16, 19, 19, 17, '#9eeaf5', 2, 1);
    S.set(27, 14, '#d5ffff'); S.set(28, 15, '#a9eef8'); S.set(11, 13, '#8ee5f2');
    // little golden star-flower on the shell
    S.rect(25, 8, 2, 2, '#b96a2b'); S.rect(23, 6, 2, 3, '#ffd868'); S.rect(27, 6, 2, 3, '#ffd868'); S.rect(24, 4, 4, 2, '#ffd868'); S.rect(25, 8, 2, 2, '#ffe58c'); S.set(25, 6, '#fff3b0');
    // head + eye (facing right)
    S.ellipse(34, 22, 7, 6.3, out); S.ellipse(34, 21.8, 6.0, 5.4, '#b1eab7'); S.ellipse(35, 23.5, 4.6, 3.4, '#d7f4c2');
    S.ellipse(37.4, 20.6, 2.4, 2.8, out); S.ellipse(37.4, 20.6, 1.7, 2.1, '#fffdf1'); S.ellipse(37.9, 20.7, 1.0, 1.5, '#22304f'); S.set(37.2, 19.6, '#ffffff');
    S.rect(32, 23, 2, 1, '#f4a5a8'); S.rect(33, 24, 1, 1, '#f4a5a8');
    S.line(31, 25, 34, 25.2, '#5b3c3c'); S.line(31, 25, 30, 24, '#5b3c3c');
    // antennae with leaf tips
    S.line(33, 17, 31, 11, out, 2, 2); S.line(37, 16.5, 40, 10, out, 2, 2);
    S.ellipse(30.2, 9.8, 2.8, 2.1, out); S.ellipse(30.2, 9.5, 2.0, 1.4, '#5fcf9d');
    S.ellipse(40.5, 8.8, 2.8, 2.1, out); S.ellipse(40.5, 8.5, 2.0, 1.4, '#48b78e');
    return S;
  }

  function drawCompanionHeart(S) { /* reserved */ }
  global.PixelExtra = { SW, SH, drawSparrowV2, bakeSparrow, drawLuluWorld, C };
})(window);
