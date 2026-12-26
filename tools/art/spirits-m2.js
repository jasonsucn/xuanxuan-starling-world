/* Open-world species expansion (M2): code-pixel Star-Tail Fox (星尾狐, rare ember) & Star-Antler Deer (星角鹿, legendary star).
 * Same design-unit painter as spirits-m1.js: crisp world sprite + two larger battle frames redrawn from the same shapes.
 * Recognizability gate: fox = pointed snout + triangular ears + four legs + big bushy flame-tipped tail; deer = slender long
 * legs, long neck, leaf ears, branched starry antlers, spotted back & small tuft tail. No AI images. */
(function (global) {
  'use strict';
  const { painter, pixelStar } = global.PixelM1;
  const FOX_W = [54, 44], FOX_B = [86, 70];
  const DEER_W = [58, 58], DEER_B = [92, 92];
  const FOX_K = FOX_B[0] / FOX_W[0], DEER_K = DEER_B[0] / DEER_W[0];

  // ============================================================ 星尾狐 · star-tail fox ============================================================
  const FX = {
    out: '#3a2338', outSoft: '#643b4b',
    furDark: '#cf5f3b', furShade: '#e77344', fur: '#ff9750', furLight: '#ffbf74', furHi: '#ffe3a6',
    cream: '#fff1d3', creamShade: '#e7ba80', creamHi: '#fffbea',
    earIn: '#7e3e4e', earTip: '#402638', sock: '#4e2b44', paw: '#3a2236', pawHi: '#8b5660',
    tailTip: '#fff2c4', tailTipLight: '#fffbe6', tailTipShade: '#ffd27a', ember: '#ffd35e', emberLight: '#fff2a8', emberCore: '#fffae0',
    eye: '#291b2f', iris: '#ffb34d', eyeHi: '#ffffff', nose: '#2b1b2b', mouth: '#5a3040', blush: '#ff9a9f',
    scarf: '#228d98', scarfDark: '#145d6b', scarfLight: '#8de9d8', gold: '#ffcb52', goldLight: '#fff0a1', goldDark: '#9a6225'
  };

  function drawFoxDesign(T, phase) {
    const C = FX; const P = phase ? 1 : 0; const sway = phase ? 1.3 : 0; const bob = phase ? -0.8 : 0;
    // bushy tail: flame-like sweep from the rump upward, pale ember tip (large & unmistakable fox brush)
    const tailOuter = [[19, 33], [14, 37.6], [8.2, 36.4], [4.0, 32.3], [7.6 + sway * 0.4, 27.2], [2.6 + sway * 0.6, 22.8], [7.6 + sway, 18.6], [4.6 + sway * 1.2, 12.2], [10.6 + sway, 14.0], [10.2 + sway * 1.2, 6.4 + (phase ? 0.5 : 0)], [16.4 + sway * 0.5, 10.2], [20.2, 13.4], [22.8, 20.0], [23.0, 29.0]];
    T.poly(tailOuter, C.out);
    const tailBase = [[18.8, 32.2], [14.3, 35.6], [9.6, 34.8], [6.6, 31.9], [9.6 + sway * 0.4, 27.4], [5.0 + sway * 0.6, 22.8], [9.8 + sway, 19.4], [7.0 + sway * 1.2, 14.0], [11.6 + sway, 15.2], [12.2 + sway * 1.1, 8.8 + (phase ? 0.5 : 0)], [16.0 + sway * 0.5, 11.8], [18.8, 14.8], [20.8, 20.6], [21.2, 28.6]];
    T.poly(tailBase, C.furDark);
    T.poly([[17.6, 29.8], [14.6, 32.6], [11.8, 31.8], [12.0 + sway * 0.3, 27.6], [8.4 + sway * 0.4, 23.6], [11.4 + sway * 0.8, 20.8], [10.4 + sway * 0.9, 16.0], [14.2 + sway * 0.7, 17.2], [16.6, 22.8], [18.2, 28.2]], C.fur);
    T.poly([[15.4, 25.2], [12.0 + sway * 0.4, 22.6], [13.0 + sway * 0.8, 19.2], [16.4, 21.0], [17.2, 24.4]], C.furLight);
    // layered flame streaks
    T.line(16.2 + sway * 0.3, 30.0, 10.4 + sway * 0.7, 22.0, C.furShade, 0.9, 0.8);
    T.line(14.0 + sway * 0.3, 28.6, 8.8 + sway * 0.7, 22.8, C.furDark, 0.9, 0.65);
    T.line(13.0 + sway * 0.6, 18.0, 11.6 + sway * 0.9, 12.4, C.furLight, 0.9, 0.7);
    T.line(17.2 + sway * 0.3, 26.0, 14.4 + sway * 0.5, 20.2, C.furHi, 0.8, 0.5);
    // pale golden tail tip shaped like little ember flame
    T.poly([[6.4 + sway * 0.7, 16.0], [7.4 + sway * 1.1, 10.8], [10.2 + sway * 1.1, 7.6 + (phase ? 0.4 : 0)], [12.0 + sway, 11.0], [12.6 + sway * 0.8, 15.2], [9.6 + sway * 0.6, 18.0]], C.ember);
    T.poly([[7.6 + sway * 0.8, 14.6], [8.4 + sway * 1.0, 10.8], [10.2 + sway * 1.1, 8.8 + (phase ? 0.4 : 0)], [11.2 + sway, 11.2], [11.0 + sway * 0.8, 14.6], [9.4 + sway * 0.6, 16.2]], C.tailTip);
    T.set(10.2 + sway * 1.1, 9.8, C.tailTipLight); T.set(8.8 + sway * 0.8, 12.2, C.emberLight);
    pixelStar(T, 8.2 + sway, 6.2 + (phase ? -0.6 : 0), 1.25, C.emberCore); T.set(8.0 + sway, 5.4 + (phase ? -0.6 : 0), '#ffffff');
    // little floating embers around tail (brighter on alternate frame)
    T.set(2.8, 9.0 + P * 0.8, C.emberLight); T.set(4.8, 4.4 + P, C.ember); T.set(18.4, 5.4 + P * 1.3, C.emberLight); T.set(21.0, 9.4 - P * 0.6, C.emberCore, 0.9);

    // far legs (behind body)
    T.line(25.0, 34.0, 24.2, 40.6, C.out, 1, 3.8); T.line(25.0, 34.0, 24.2, 40.2, C.furDark, 1, 2.4); T.rect(22.5, 39.6, 3.4, 2.8, C.out); T.rect(23.2, 39.8, 2.2, 2.1, C.sock);
    T.line(36.4, 33.6, 36.0, 39.8, C.out, 1, 3.6); T.line(36.4, 33.6, 36.0, 39.4, C.furDark, 1, 2.2); T.rect(34.4, 39.0, 3.4, 2.6, C.out); T.rect(35.1, 39.2, 2.2, 1.9, C.sock);

    // fox body: lean oval, deep chest and cream belly
    T.ellipse(28.2, 30.6 + bob * 0.4, 14.2, 8.6, C.out);
    T.ellipse(28.2, 30.4 + bob * 0.4, 13.0, 7.4, C.furShade);
    T.ellipse(27.6, 29.4 + bob * 0.4, 11.2, 5.9, C.fur);
    T.ellipse(26.8, 27.8 + bob * 0.4, 7.6, 3.0, C.furLight, 0.8);
    T.ellipse(30.2, 33.0 + bob * 0.35, 8.6, 4.2, C.cream);
    T.ellipse(29.0, 32.0 + bob * 0.35, 6.0, 2.3, C.creamHi, 0.8);
    T.set(18.2, 28.2 + bob * 0.4, C.furDark); T.set(19.2, 26.8 + bob * 0.4, C.furHi, 0.85); T.set(21.2, 26.2 + bob * 0.4, C.furLight);
    // cream chest ruff at neck
    T.poly([[36.0, 25.8 + bob * 0.5], [42.4, 27.2 + bob * 0.5], [40.0, 35.2 + bob * 0.35], [36.8, 33.2 + bob * 0.35], [34.4, 29.0 + bob * 0.5]], C.out);
    T.poly([[36.6, 26.8 + bob * 0.5], [40.8, 28.0 + bob * 0.5], [39.0, 33.6 + bob * 0.35], [36.8, 32.0 + bob * 0.35], [35.6, 29.2 + bob * 0.5]], C.cream);
    T.poly([[37.0, 27.6 + bob * 0.5], [39.2, 28.4 + bob * 0.5], [37.8, 32.2 + bob * 0.35], [36.4, 29.8 + bob * 0.5]], C.creamShade, 0.7);

    // near hind leg (haunch + slim lower leg + dark sock/paw)
    T.ellipse(21.4, 34.6 + bob * 0.2, 5.2, 6.1, C.out); T.ellipse(21.4, 34.4 + bob * 0.2, 4.1, 5.0, C.furShade); T.ellipse(20.4, 33.2 + bob * 0.2, 2.8, 2.6, C.fur);
    T.line(21.0, 35.8 + bob * 0.2, 20.2, 41.4, C.out, 1, 4.2); T.line(20.9, 35.8 + bob * 0.2, 20.3, 40.9, C.furShade, 1, 2.7);
    T.rect(18.2, 40.3, 4.6, 2.2, C.out); T.rect(18.4, 40.5, 3.6, 1.6, C.sock); T.rect(19.0, 40.9, 1.4, 0.7, C.pawHi); T.set(21.8, 41.4, C.paw);
    // near front leg (straight proud fox leg)
    T.line(38.4, 33.8 + bob * 0.3, 39.2, 41.5, C.out, 1, 4.3); T.line(38.4, 33.8 + bob * 0.3, 39.0, 41.0, C.fur, 1, 2.8);
    T.rect(37.0, 40.3, 4.8, 2.3, C.out); T.rect(37.3, 40.5, 3.7, 1.7, C.sock); T.rect(38.0, 40.9, 1.5, 0.8, C.pawHi); T.set(41.0, 41.5, C.paw);
    T.ellipse(37.2, 35.2 + bob * 0.3, 3.1, 2.6, C.furLight, 0.8);

    // head: round cheeks + pointed fox muzzle
    const hx = 41.6, hy = 19.0 + bob;
    // back ear (left): triangle with dark tip
    T.poly([[34.0, 15.0 + bob], [32.2, 8.0 + bob], [32.8, 3.4 + bob], [37.4, 8.6 + bob], [39.4, 14.2 + bob]], C.out);
    T.poly([[34.8, 13.8 + bob], [33.4, 8.0 + bob], [33.7, 5.2 + bob], [36.6, 9.3 + bob], [38.0, 13.4 + bob]], C.furDark);
    T.poly([[34.7, 8.2 + bob], [34.2, 5.6 + bob], [36.0, 8.8 + bob], [36.4, 10.8 + bob]], C.earTip);
    T.poly([[34.9, 11.4 + bob], [34.4, 8.0 + bob], [36.2, 9.8 + bob], [37.0, 12.6 + bob]], C.earIn);
    // front ear (right): larger, perky
    T.poly([[41.0, 13.4 + bob], [41.4, 6.0 + bob], [43.6, 2.2 + bob], [47.0, 7.2 + bob], [47.2, 13.4 + bob]], C.out);
    T.poly([[41.8, 12.6 + bob], [42.2, 6.6 + bob], [43.6, 3.9 + bob], [45.8, 7.6 + bob], [46.0, 12.8 + bob]], C.fur);
    T.poly([[43.0, 7.2 + bob], [43.7, 4.4 + bob], [45.0, 7.0 + bob], [45.2, 9.2 + bob]], C.earTip);
    T.poly([[42.6, 11.8 + bob], [42.9, 7.6 + bob], [44.0, 5.5 + bob], [45.1, 7.8 + bob], [45.0, 11.4 + bob]], C.earIn);
    // fuzzy cheek tufts
    T.poly([[33.2, 20.0 + bob], [29.8, 21.6 + bob], [32.2, 23.2 + bob], [31.4, 25.2 + bob], [35.2, 24.8 + bob]], C.out);
    T.poly([[33.8, 20.9 + bob], [31.6, 21.9 + bob], [33.0, 23.0 + bob], [32.8, 24.0 + bob], [35.0, 23.7 + bob]], C.cream);
    // head dome
    T.ellipse(hx, hy, 9.4, 8.1, C.out);
    T.ellipse(hx, hy - 0.3, 8.2, 6.9, C.fur);
    T.ellipse(hx - 1.3, hy - 2.0, 5.4, 3.8, C.furLight, 0.85);
    T.ellipse(hx - 2.4, hy - 3.0, 2.4, 1.5, C.furHi, 0.9);
    // long pointed muzzle (facing right)
    T.poly([[46.2, 18.2 + bob], [52.8, 19.6 + bob], [53.0, 21.8 + bob], [48.8, 24.4 + bob], [43.8, 23.2 + bob]], C.out);
    T.poly([[46.6, 19.0 + bob], [52.0, 20.0 + bob], [52.0, 21.3 + bob], [48.5, 23.1 + bob], [44.6, 22.2 + bob]], C.fur);
    T.poly([[45.2, 22.0 + bob], [48.6, 22.4 + bob], [51.8, 21.5 + bob], [50.8, 23.4 + bob], [47.2, 25.0 + bob], [43.6, 24.0 + bob]], C.cream);
    T.ellipse(52.8, 20.6 + bob, 1.45, 1.2, C.out); T.ellipse(52.5, 20.3 + bob, 0.72, 0.5, C.pawHi, 0.65);
    T.line(48.4, 23.4 + bob, 51.4, 22.6 + bob, C.mouth, 0.9, 0.65); T.line(48.4, 23.4 + bob, 47.0, 24.4 + bob, C.mouth, 0.9, 0.6);
    // far eye small, near eye bright amber/white highlight
    T.ellipse(37.6, 18.9 + bob, 1.35, 2.0, C.out); T.ellipse(37.6, 18.8 + bob, 0.9, 1.5, C.eye); T.set(37.2, 18.2 + bob, C.eyeHi);
    T.ellipse(43.6, 18.2 + bob, 2.35, 2.9, C.out); T.ellipse(43.6, 18.1 + bob, 1.85, 2.35, C.eye);
    T.ellipse(44.0, 19.2 + bob, 1.0, 0.85, C.iris, 0.9); T.ellipse(42.9, 17.2 + bob, 0.82, 1.0, C.eyeHi); T.set(44.5, 19.6 + bob, C.eyeHi, 0.9);
    T.line(45.2, 15.2 + bob, 46.0, 14.6 + bob, C.out, 0.9, 0.55); T.set(38.0, 15.7 + bob, C.out); // sly little brows
    // nose bridge highlight + cheek blush
    T.ellipse(46.8, 19.5 + bob, 2.6, 0.85, C.furHi, 0.7); T.ellipse(41.8, 22.3 + bob, 2.5, 1.2, C.blush, 0.68);
    // whisker dots & tiny smile
    T.set(49.6, 21.6 + bob, C.outSoft, 0.8); T.set(50.4, 21.0 + bob, C.outSoft, 0.7);
    T.line(46.2, 22.0 + bob, 54.6, 20.9 + bob, C.outSoft, 0.65, 0.42); T.line(46.4, 23.0 + bob, 54.6, 23.2 + bob, C.outSoft, 0.6, 0.42);

    // teal neck scarf + golden star charm (identity accent)
    const sy = 26.0 + bob * 0.5;
    T.poly([[35.2, sy - 1.3], [41.0, sy + 0.4], [41.8, sy + 3.0], [36.4, sy + 2.2]], C.scarfDark);
    T.poly([[35.6, sy - 0.9], [40.6, sy + 0.7], [41.1, sy + 2.4], [36.6, sy + 1.7]], C.scarf);
    T.line(36.2, sy, 39.6, sy + 1.0, C.scarfLight, 0.9, 0.6);
    T.line(41.0, sy + 3.0, 42.2, sy + 6.0, C.scarfDark, 0.9, 1.2); T.poly([[41.8, sy + 5.4], [44.0, sy + 7.2], [41.6, sy + 8.0], [40.4, sy + 6.8]], C.scarf);
    pixelStar(T, 39.6, sy + 4.6, 2.1, C.out); pixelStar(T, 39.6, sy + 4.6, 1.55, C.gold); pixelStar(T, 39.6, sy + 4.5, 0.75, C.goldLight); T.set(39.4, sy + 4.2, '#ffffff');
    // sparkle near charm
    T.set(44.8, sy - 1.0 + P * 0.6, C.emberLight); T.set(46.2, sy + 3.0 - P * 0.4, C.emberCore, 0.85);
  }

  // ============================================================ 星角鹿 · star-antler deer ============================================================
  const DR = {
    out: '#1f2744', outSoft: '#3e4d70',
    coatDark: '#98a8d0', coatShade: '#bcc8e6', coat: '#dfe4f6', coatLight: '#f8f5ff', coatHi: '#ffffff',
    chest: '#fff6e2', chestShade: '#e1d0ae', legShade: '#8999c1',
    saddleDark: '#254c62', saddle: '#3b7085', saddleLight: '#6eb0b7', saddleHi: '#b8e6df',
    spots: '#fff0a8', spotsLight: '#fffbe0', hoof: '#28304d', hoofLight: '#ffd469', hoofHi: '#fff1a6',
    antlerDark: '#275b6d', antler: '#8ad4ca', antlerLight: '#d7fff2', antlerGold: '#ffd36b', antlerCore: '#fff6c0',
    eye: '#25203a', iris: '#ffd46e', eyeLight: '#ffb95c', eyeHi: '#ffffff', nose: '#2a2239', mouth: '#5c3b50', earIn: '#f3b0c1', earInLight: '#ffd6dd', blush: '#f4a7b7',
    mane: '#2d5c6e', maneLight: '#6bb6b2', star: '#fff3a0', starHi: '#ffffff', glow: '#9af1dd', gold: '#ffd05b', goldLight: '#fff0a6', goldDark: '#94602a'
  };

  function antlerSegment(T, x0, y0, x1, y1, w) {
    const C = DR; T.line(x0, y0, x1, y1, C.out, 1, (w || 1.7) + 1.5); T.line(x0, y0, x1, y1, C.antlerDark, 1, w || 1.7); T.line(x0 - 0.35, y0 - 0.35, x1 - 0.35, y1 - 0.35, C.antler, 0.95, Math.max(0.7, (w || 1.7) - 0.9));
  }
  function antlerTip(T, x, y, golden, core) {
    const C = DR; T.ellipse(x, y, 1.25, 1.25, C.out); T.ellipse(x, y, 0.9, 0.9, golden ? C.antlerGold : C.antlerLight); if (core) { pixelStar(T, x, y - 0.5, 1.0, C.starHi); }
  }

  function drawDeerDesign(T, phase) {
    const C = DR; const P = phase ? 1 : 0; const bob = phase ? -0.75 : 0; const glow = phase ? 1 : 0;
    // small fluffy tail behind the rump
    T.poly([[16.2, 33.4], [11.4, 31.2], [9.0, 33.6], [10.8, 36.4], [15.8, 36.8]], C.out);
    T.poly([[15.0, 33.8], [11.8, 32.4], [10.4, 33.8], [11.6, 35.4], [15.0, 35.7]], C.coatLight);
    T.set(10.8 + (phase ? 0.8 : 0), 32.8 - (phase ? 0.4 : 0), C.coatHi);

    // far legs: slender, darker, tiny gold-rimmed hooves
    T.poly([[25.4, 39.0], [28.8, 39.2], [27.8, 47.2], [28.4, 53.6], [25.6, 53.8], [24.6, 47.0]], C.out);
    T.poly([[25.8, 40.0], [27.8, 40.1], [27.0, 47.2], [27.4, 52.8], [26.2, 52.9], [25.4, 47.0]], C.legShade);
    T.poly([[25.6, 52.6], [28.6, 52.4], [28.9, 54.9], [25.2, 55.1]], C.out); T.poly([[26.0, 53.0], [28.0, 52.9], [28.2, 54.4], [25.7, 54.6]], C.hoof); T.line(26.1, 53.2, 27.9, 53.0, C.hoofLight, 0.95, 0.65);
    T.poly([[45.2, 38.0], [48.4, 38.2], [47.6, 46.4], [48.2, 52.4], [45.6, 52.7], [44.5, 46.6]], C.out);
    T.poly([[45.5, 39.2], [47.4, 39.2], [46.8, 46.4], [47.3, 51.8], [46.0, 52.0], [45.0, 46.6]], C.legShade);
    T.poly([[45.4, 51.6], [48.4, 51.3], [48.6, 53.7], [45.0, 54.0]], C.out); T.poly([[45.8, 52.0], [47.8, 51.8], [48.0, 53.2], [45.5, 53.5]], C.hoof); T.line(45.9, 52.1, 47.7, 52.0, C.hoofLight, 0.95, 0.65);

    // body: smooth rounded deer torso, pale coat with starry saddle patch
    T.ellipse(29.4, 35.2 + bob * 0.25, 16.0, 9.5, C.out);
    T.ellipse(29.4, 35.0 + bob * 0.25, 14.8, 8.3, C.coatShade);
    T.ellipse(29.0, 34.0 + bob * 0.25, 12.9, 6.7, C.coat);
    T.ellipse(27.0, 32.0 + bob * 0.25, 8.6, 3.4, C.coatLight, 0.85);
    T.ellipse(30.4, 38.2 + bob * 0.25, 10.6, 4.0, C.chestShade, 0.55);
    T.ellipse(30.2, 38.2 + bob * 0.25, 8.8, 3.0, C.coatLight, 0.85);
    // starry saddle over back
    T.poly([[19.2, 31.0 + bob * 0.25], [25.6, 27.8 + bob * 0.25], [34.4, 28.0 + bob * 0.25], [39.0, 30.4 + bob * 0.25], [36.2, 33.4 + bob * 0.25], [27.8, 34.2 + bob * 0.25], [21.4, 33.6 + bob * 0.25]], C.saddleDark);
    T.poly([[20.6, 30.8 + bob * 0.25], [26.0, 28.6 + bob * 0.25], [33.6, 28.8 + bob * 0.25], [37.4, 30.5 + bob * 0.25], [35.0, 32.3 + bob * 0.25], [27.6, 33.0 + bob * 0.25], [22.2, 32.5 + bob * 0.25]], C.saddle);
    T.poly([[24.4, 29.4 + bob * 0.25], [30.0, 28.8 + bob * 0.25], [33.2, 30.0 + bob * 0.25], [28.0, 31.2 + bob * 0.25]], C.saddleLight, 0.85);
    // glowing star spots on the saddle & flank (constellation)
    const spots = [[22.6, 31.6, 0.62], [26.4, 30.3, 0.72], [30.2, 30.4, 0.52], [33.4, 30.6, 0.62], [28.4, 32.0, 0.42], [35.0, 31.1, 0.38]];
    spots.forEach(([sx, sy, r], i) => { const tw = (i + P) % 3 === 0 ? 1 : 0; pixelStar(T, sx, sy + bob * 0.25, r + tw * 0.12, tw ? C.starHi : C.spots); T.set(sx, sy + bob * 0.25 - 0.2, C.starHi); });
    T.set(39.4, 34.0 + bob * 0.25, C.saddleDark); T.set(20.2, 34.6 + bob * 0.25, C.saddleDark);
    // tiny cream spots along flank
    T.ellipse(22.2, 35.4 + bob * 0.25, 0.95, 0.75, C.coatHi, 0.95); T.ellipse(25.4, 36.4 + bob * 0.25, 0.7, 0.52, C.coatHi, 0.9); T.ellipse(18.6, 35.8 + bob * 0.25, 0.62, 0.52, C.coatHi, 0.8);

    // near hind leg: strong thigh, long slim limb, dark hoof with gold rim
    T.ellipse(20.4 + P * 0.25, 37.8 + bob * 0.2, 5.6, 5.4, C.out); T.ellipse(20.4 + P * 0.25, 37.7 + bob * 0.2, 4.4, 4.2, C.coat); T.ellipse(19.4 + P * 0.25, 36.6 + bob * 0.2, 2.4, 2.1, C.coatLight, 0.9);
    T.poly([[17.4 + P * 0.3, 38.6], [22.4 + P * 0.3, 38.6], [21.8, 46.2], [21.2, 52.8], [18.6, 53.0], [17.6, 46.0]], C.out);
    T.poly([[18.3 + P * 0.3, 39.2], [21.5 + P * 0.3, 39.2], [20.9, 46.2], [20.4, 52.4], [19.1, 52.5], [18.4, 46.0]], C.coat);
    T.poly([[18.8, 46.4], [20.9, 46.4], [20.4, 52.3], [19.1, 52.4]], C.coatShade, 0.7);
    T.poly([[18.5, 51.8], [21.5, 51.6], [22.0, 54.2], [22.8, 56.0], [18.1, 56.2], [17.9, 54.0]], C.out); T.poly([[18.9, 52.3], [21.0, 52.2], [21.6, 54.5], [22.0, 55.3], [18.6, 55.5], [18.5, 54.1]], C.hoof);
    T.line(18.9, 52.6, 20.9, 52.5, C.hoofLight, 0.95, 0.8); T.set(19.0, 53.6, C.hoofLight);
    // near front leg from chest
    T.poly([[39.8, 35.8 + bob * 0.3], [44.4, 35.2 + bob * 0.3], [43.8, 45.0], [43.8, 52.6], [41.2, 52.9], [40.0, 45.8]], C.out);
    T.poly([[40.5, 36.3 + bob * 0.3], [43.6, 36.0 + bob * 0.3], [43.0, 45.0], [43.0, 52.3], [41.8, 52.5], [40.7, 45.8]], C.coat);
    T.poly([[41.1, 45.9], [43.0, 45.9], [43.0, 52.3], [41.8, 52.5]], C.coatShade, 0.72);
    T.ellipse(42.0, 37.2 + bob * 0.3, 2.5, 2.4, C.coatLight, 0.9);
    T.poly([[41.0, 51.8], [44.0, 51.5], [44.4, 54.1], [45.0, 55.8], [40.4, 56.0], [40.2, 53.8]], C.out); T.poly([[41.4, 52.3], [43.5, 52.1], [43.9, 54.2], [44.3, 55.1], [41.0, 55.3], [40.8, 54.0]], C.hoof);
    T.line(41.4, 52.6, 43.4, 52.4, C.hoofLight, 0.95, 0.8); T.set(41.5, 53.6, C.hoofLight);

    // neck: graceful rising column from chest to head
    const nx = 43.0, ny = 24.0 + bob * 0.4;
    T.poly([[36.0, 34.4 + bob * 0.3], [40.4, 32.2 + bob * 0.35], [45.6, 23.0 + bob * 0.6], [50.8, 21.8 + bob * 0.65], [51.8, 27.4 + bob * 0.6], [47.0, 31.6 + bob * 0.45], [42.8, 37.4 + bob * 0.3]], C.out);
    T.poly([[37.2, 33.8 + bob * 0.3], [41.0, 32.2 + bob * 0.35], [46.1, 23.8 + bob * 0.6], [50.0, 22.8 + bob * 0.65], [50.4, 27.0 + bob * 0.6], [46.2, 30.6 + bob * 0.45], [42.2, 36.0 + bob * 0.3]], C.coat);
    T.poly([[37.6, 34.2 + bob * 0.3], [41.2, 32.6 + bob * 0.35], [45.0, 26.6 + bob * 0.55], [47.0, 27.8 + bob * 0.5], [43.0, 32.6 + bob * 0.4], [41.2, 35.2 + bob * 0.3]], C.chest);
    T.poly([[38.0, 33.6 + bob * 0.3], [40.4, 32.4 + bob * 0.35], [42.2, 31.4 + bob * 0.4], [41.0, 34.2 + bob * 0.3], [39.8, 33.8 + bob * 0.3]], C.chestShade, 0.8);
    // starry mane crest along the back of the neck
    T.poly([[36.6, 32.6 + bob * 0.25], [39.6, 27.0 + bob * 0.45], [43.4, 21.0 + bob * 0.65], [45.4, 19.8 + bob * 0.7], [46.0, 22.6 + bob * 0.6], [43.2, 26.0 + bob * 0.5], [40.2, 30.6 + bob * 0.35], [38.4, 33.8 + bob * 0.25]], C.out);
    T.poly([[37.6, 31.8 + bob * 0.25], [40.2, 27.2 + bob * 0.45], [43.8, 21.8 + bob * 0.65], [44.8, 21.2 + bob * 0.7], [45.0, 22.6 + bob * 0.6], [42.6, 25.8 + bob * 0.5], [39.8, 30.2 + bob * 0.35], [38.6, 32.6 + bob * 0.25]], C.mane);
    T.line(40.2, 28.6 + bob * 0.45, 42.8, 24.0 + bob * 0.6, C.maneLight, 0.9, 0.8); T.set(41.0, 26.8 + bob * 0.5, C.star); T.set(42.8, 23.6 + bob * 0.6, C.starHi); T.set(39.6, 29.8 + bob * 0.4, C.maneLight);

    // ********** HEAD **********
    const hx = 47.4, hy = 15.0 + bob;
    // far ear (behind head, to the left)
    T.poly([[42.2, 12.6 + bob], [35.0, 8.8 + bob], [34.6, 6.2 + bob], [38.8, 6.0 + bob], [43.6, 10.2 + bob]], C.out);
    T.poly([[42.2, 11.6 + bob], [36.2, 8.6 + bob], [36.0, 7.2 + bob], [39.0, 7.1 + bob], [42.6, 10.2 + bob]], C.coatShade);
    T.poly([[41.4, 11.2 + bob], [36.8, 8.3 + bob], [38.9, 8.1 + bob], [42.0, 10.4 + bob]], C.earIn, 0.9);
    // near ear (perky leaf, upper right behind antler beam)
    T.poly([[47.0, 10.6 + bob], [51.2, 5.0 + bob], [54.0, 4.4 + bob], [53.0, 8.6 + bob], [49.8, 11.8 + bob]], C.out);
    T.poly([[47.8, 10.6 + bob], [51.4, 6.0 + bob], [52.8, 5.8 + bob], [52.0, 8.4 + bob], [49.4, 10.9 + bob]], C.coat);
    T.poly([[48.8, 10.0 + bob], [51.2, 6.8 + bob], [52.0, 6.6 + bob], [51.3, 8.4 + bob], [49.4, 10.1 + bob]], C.earIn);
    T.set(51.6 + P * 0.3, 6.2 + bob, C.earInLight);

    // antlers: two branched, glowing star-tipped beams (clearly antlers, not ears)
    // left (far) beam
    antlerSegment(T, 43.2, 10.2 + bob, 41.4, 6.4 + bob, 1.7);
    antlerSegment(T, 41.4, 6.4 + bob, 38.4, 3.2 + bob, 1.5);
    antlerSegment(T, 41.8, 7.2 + bob, 37.0, 7.6 + bob, 1.25);
    antlerSegment(T, 40.0, 5.0 + bob, 35.2, 4.0 + bob, 1.25);
    antlerSegment(T, 41.4, 6.4 + bob, 42.2, 2.4 + bob, 1.05);
    antlerTip(T, 38.4, 3.0 + bob, false, glow === 1); antlerTip(T, 37.0, 7.6 + bob, true, false); antlerTip(T, 35.2, 4.0 + bob, false, glow === 0); antlerTip(T, 42.2, 2.3 + bob, true, false);
    // right (near) beam
    antlerSegment(T, 47.0, 10.0 + bob, 49.2, 6.2 + bob, 1.85);
    antlerSegment(T, 49.2, 6.2 + bob, 51.6, 3.0 + bob, 1.55);
    antlerSegment(T, 49.4, 7.4 + bob, 54.2, 7.8 + bob, 1.3);
    antlerSegment(T, 50.4, 4.9 + bob, 55.2, 4.2 + bob, 1.25);
    antlerSegment(T, 50.8, 5.4 + bob, 48.0, 2.2 + bob, 1.0);
    antlerTip(T, 51.6, 2.8 + bob, false, glow === 1); antlerTip(T, 54.2, 7.8 + bob, true, false); antlerTip(T, 55.2, 4.2 + bob, false, glow === 0); antlerTip(T, 48.0, 2.1 + bob, true, glow === 1);
    // soft starry dots on the beams
    T.set(49.6, 6.8 + bob, C.antlerCore, 0.9); T.set(50.8, 5.0 + bob, C.antlerLight); T.set(41.7, 6.6 + bob, C.antlerCore, 0.85); T.set(40.2, 4.9 + bob, C.antlerGold);
    // floating sparkles around the star antlers
    T.set(33.2, 8.4 + bob - P * 0.8, C.starHi, 0.95); T.set(56.4, 6.2 + bob + P * 0.4, C.antlerGold, 0.95); T.set(45.6, 1.0 + bob - P * 0.4, C.star, 0.9); T.set(37.8, 1.6 + bob, C.glow, 0.85);

    // head dome
    T.ellipse(hx, hy, 8.1, 7.1, C.out);
    T.ellipse(hx, hy - 0.3, 6.9, 5.9, C.coat);
    T.ellipse(hx - 0.8, hy - 1.4, 4.6, 3.4, C.coatLight, 0.9);
    T.ellipse(hx - 1.8, hy - 2.6, 2.2, 1.4, C.coatHi, 0.9);
    // antler roots sit on the crown (drawn after the head so they connect visibly to it)
    antlerSegment(T, 43.0, 11.2 + bob, 41.5, 6.8 + bob, 1.7);
    antlerSegment(T, 47.2, 10.8 + bob, 49.2, 6.2 + bob, 1.85);
    // forehead star mark
    pixelStar(T, 47.0, 11.4 + bob, 0.78, C.spots); T.set(47.0, 11.1 + bob, C.starHi);
    // deer muzzle: slim, gentle, extending right
    T.poly([[50.4, 14.6 + bob], [55.6, 16.8 + bob], [55.4, 20.0 + bob], [51.2, 21.4 + bob], [46.8, 20.2 + bob], [47.4, 16.4 + bob]], C.out);
    T.poly([[50.4, 15.6 + bob], [54.8, 17.4 + bob], [54.6, 19.3 + bob], [51.0, 20.4 + bob], [47.9, 19.3 + bob], [48.2, 16.8 + bob]], C.coatLight);
    T.ellipse(49.8, 18.8 + bob, 3.4, 1.55, C.chest, 0.95);
    T.ellipse(55.2, 17.7 + bob, 1.25, 1.05, C.out); T.ellipse(55.0, 17.5 + bob, 0.62, 0.46, C.coatHi, 0.65);
    T.line(51.4, 19.5 + bob, 54.0, 19.0 + bob, C.mouth, 0.9, 0.6); T.line(51.4, 19.5 + bob, 50.2, 20.5 + bob, C.mouth, 0.9, 0.55);
    // eyes: large gentle eyes with golden iris & white catchlights (far eye smaller)
    T.ellipse(43.6, 15.2 + bob, 1.55, 2.25, C.out); T.ellipse(43.6, 15.1 + bob, 1.1, 1.75, C.eye); T.ellipse(43.7, 15.7 + bob, 0.55, 0.62, C.iris, 0.9); T.set(43.2, 14.3 + bob, C.eyeHi);
    T.ellipse(49.0, 14.7 + bob, 2.35, 3.05, C.out); T.ellipse(49.0, 14.55 + bob, 1.85, 2.5, C.eye);
    T.ellipse(49.3, 15.6 + bob, 0.95, 0.9, C.iris, 0.9); T.ellipse(49.5, 15.9 + bob, 0.42, 0.42, C.out, 0.85); T.ellipse(48.2, 13.5 + bob, 0.8, 1.05, C.eyeHi); T.set(49.8, 16.2 + bob, C.eyeHi, 0.85);
    T.line(50.8, 12.0 + bob, 51.8, 11.5 + bob, C.out, 0.9, 0.5); T.set(45.1, 12.3 + bob, C.out, 0.85); T.line(48.4, 11.3 + bob, 49.2, 11.1 + bob, C.out, 0.9, 0.45); // lashes
    // rosy cheek + soft muzzle highlight
    T.ellipse(46.6, 18.4 + bob, 2.05, 1.05, C.blush, 0.74); T.ellipse(52.4, 16.8 + bob, 1.85, 0.62, C.coatHi, 0.85);
    T.set(53.2, 16.4 + bob, C.coatHi, 0.8);

    // small gold star bell / pendant at the chest (identity of a star spirit)
    const py = 27.6 + bob * 0.5;
    T.line(40.8, 24.8 + bob * 0.55, 40.6, py - 1.6, C.goldDark, 0.9, 0.8); T.ellipse(40.6, py, 2.3, 2.3, C.out); T.ellipse(40.6, py - 0.1, 1.7, 1.65, C.gold); pixelStar(T, 40.6, py - 0.15, 1.25, C.goldLight); T.set(40.3, py - 0.5, '#ffffff'); T.set(41.4, py + 1.0, C.goldDark, 0.85);
    // little sparkle on rump
    T.set(15.8 + P * 0.8, 30.8 + bob * 0.2 - P * 0.6, C.starHi, 0.9); T.set(17.4 + P * 0.8, 32.2 + bob * 0.2, C.spots, 0.85);
  }

  function drawFoxWorld(S, phase) { drawFoxDesign(painter(S, 1), phase || 0); }
  function drawFoxBattle(S, phase) { drawFoxDesign(painter(S, FOX_K), phase || 0); }
  function drawDeerWorld(S, phase) { drawDeerDesign(painter(S, 1), phase || 0); }
  function drawDeerBattle(S, phase) { drawDeerDesign(painter(S, DEER_K), phase || 0); }

  global.PixelM2 = { FOX_W, FOX_B, DEER_W, DEER_B, FOX_K, DEER_K, drawFoxDesign, drawDeerDesign, drawFoxWorld, drawFoxBattle, drawDeerWorld, drawDeerBattle };
})(window);
