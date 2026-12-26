/* M1 code-generated pixel spirits for 《萱萱的星灵世界》.
 * Each creature is designed in small integer "design units" and re-drawn at a larger crisp scale for battle, so the
 * same recognizable anatomy is preserved in both the overworld and the star-energy stage. No AI images are used.
 *
 * Recognizability gate (user rule): if a creature is not instantly recognizable without text, rebuild rather than patch.
 *  - Bellflower Rabbit (铃铃兔): two long upright leaf-shaped rabbit ears with pink inners, round cotton tail, buck teeth,
 *    long hind feet, upright pear body, teal neck ribbon with a gold bell and a little bellflower at the ear base.
 *  - Star-Lantern Owl (星灯鸮): big round owl head with two short feathered ear tufts, two large forward-facing golden eyes
 *    on a cream heart-shaped facial disc, short hooked beak, folded scalloped wings, golden talons and a glowing star lantern.
 */
(function (global) {
  'use strict';
  const { Surface } = global.PixelCore;
  const RABBIT_W = [46, 44], RABBIT_B = [78, 75];
  const OWL_W = [52, 50], OWL_B = [81, 78];
  const RABBIT_K = RABBIT_B[0] / RABBIT_W[0];
  const OWL_K = OWL_B[0] / OWL_W[0];

  /** Painter working in design units on a Surface, with nearest-pixel scaling of every primitive. */
  function painter(S, k) {
    const R = v => Math.round(v * k);
    return {
      k,
      rect(x, y, w, h, c, a) { S.rect(R(x), R(y), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c, a); },
      ellipse(cx, cy, rx, ry, c, a) { S.ellipse(R(cx), R(cy), Math.max(0.55, rx * k), Math.max(0.55, ry * k), c, a); },
      poly(pts, c, a) { S.poly(pts.map(p => [p[0] * k, p[1] * k]), c, a); },
      line(x0, y0, x1, y1, c, a, t) { S.line(x0 * k, y0 * k, x1 * k, y1 * k, c, a, Math.max(1, Math.round((t || 1) * Math.min(k, 2.2) * 0.8))); },
      set(x, y, c, a) { const s = Math.max(1, Math.round(k)); S.rect(R(x), R(y), s, s, c, a); },
    };
  }
  function pixelStar(T, cx, cy, r, color, alpha) {
    T.poly([[cx, cy - r * 1.6], [cx + r * 0.55, cy - r * 0.45], [cx + r * 1.6, cy], [cx + r * 0.55, cy + r * 0.45], [cx, cy + r * 1.6], [cx - r * 0.55, cy + r * 0.45], [cx - r * 1.6, cy], [cx - r * 0.55, cy - r * 0.45]], color, alpha);
  }

  // ============================================================ 铃铃兔 · bellflower rabbit ============================================================
  const RB = {
    out: '#26294a', outSoft: '#424872',
    furDark: '#cdbfe6', fur: '#efe3fb', furLight: '#fff8ff', furHi: '#ffffff', furShade: '#b5a4d1',
    earIn: '#ef9db5', earInLight: '#ffd4dd', earShade: '#cf7f98',
    eye: '#2d2548', eyeLight: '#57527d', eyeHi: '#ffffff', nose: '#ec7f96',
    ribbonDark: '#176270', ribbon: '#2b9ba0', ribbonLight: '#8ee8d9',
    bellDark: '#9a6529', bell: '#ffc552', bellLight: '#ffe99a', bellHi: '#fffbe2',
    petal: '#ffb8cf', petalLight: '#ffe1ea', petalShade: '#de8eab', core: '#ffe17a', blush: '#f7a3b8', tooth: '#fffef7', mouth: '#5d3b4b'
  };

  function drawRabbitDesign(T, phase) {
    const bob = phase ? -1 : 0; // alternate frame: head/ears/ribbon rise 1 design px, tail wags
    const C = RB;
    // cotton tail behind the haunch (round, fluffy, unmistakable rabbit tail)
    T.ellipse(7.8, 32.6, 6.0, 5.8, C.out); T.ellipse(7.8, 32.6, 4.9, 4.7, C.furLight);
    T.ellipse(6.5, 31.2, 2.4, 1.9, C.furHi); T.ellipse(9.4, 34.4, 2.0, 1.5, C.furDark, 0.7); T.set(phase ? 5 : 6, phase ? 30 : 31, C.furShade);

    // far ear: long, upright, slightly leaning left (rabbit, not cat/bear)
    T.poly([[21.5, 15.2], [18.2, 8.8], [16.7, 3.4], [18.7, 0.8], [21.5, 4.2], [25.3, 10.4], [27.2, 15.7]], C.out);
    T.poly([[22, 14.2], [19.2, 8.5], [18.2, 4.0], [19.3, 2.5], [21.4, 5.4], [24.4, 10.5], [25.7, 14.6]], C.furShade);
    T.poly([[22.5, 13.3], [20.2, 8.7], [19.1, 4.3], [19.8, 3.5], [21.2, 6.0], [23.5, 10.4], [24.2, 13.4]], C.earIn);
    T.line(20.5, 11.2, 20.0, 5.3, C.earInLight, 0.9, 0.7);
    T.set(19.8, 3.3, C.furLight);

    // far hind haunch
    T.ellipse(20.5, 34.6, 11.2, 8.8, C.out); T.ellipse(20.5, 34.4, 10.1, 7.7, C.furDark);
    T.ellipse(19.2, 33.0, 6.6, 4.8, C.fur, 0.9); T.ellipse(17.4, 31.3 + bob * 0.3, 2.8, 1.8, C.furLight, 0.9);

    // torso: upright pear/egg
    T.ellipse(26.2, 28.4 + bob * 0.45, 11.0, 12.4, C.out);
    T.ellipse(26.2, 28.1 + bob * 0.45, 9.9, 11.3, C.fur);
    T.ellipse(23.4, 25.6 + bob * 0.45, 6.1, 7.6, C.furLight, 0.72);
    T.ellipse(24.2, 23.4 + bob * 0.45, 2.7, 2.6, C.furHi, 0.85);
    T.ellipse(31.0, 31.2 + bob * 0.45, 6.0, 8.0, C.furLight);
    T.ellipse(30.4, 28.6 + bob * 0.45, 3.9, 4.3, C.furHi, 0.8);
    T.set(18.2, 30.8, C.furShade); T.set(19.0, 32.2, C.furDark);

    // long hind feet pointing right, tiny toe lines (rabbit feet)
    T.ellipse(36.4, 40.1, 7.4, 3.2, C.out); T.ellipse(36.4, 39.9, 6.3, 2.3, C.fur);
    T.ellipse(35.4, 39.2, 4.4, 1.0, C.furHi, 0.8); T.line(39.8, 40.2, 42.2, 39.7, C.furShade, 0.9, 0.7); T.line(38.4, 40.9, 41.5, 40.8, C.furShade, 0.9, 0.6);
    T.ellipse(28.0, 41.0, 5.6, 2.9, C.out); T.ellipse(28.0, 40.8, 4.6, 2.0, C.furShade);
    T.ellipse(27.4, 40.3, 3.0, 0.8, C.fur, 0.85);
    T.set(43.2, 39.8, C.furLight); T.set(43.5, 40.5, C.outSoft);

    // near ear: taller, leaning right with a slightly floppy tip
    T.poly([[29.3, 15.2], [30.6, 7.4], [33.2, 2.0], [36.4, 0.3], [40.0, 2.2], [40.6, 6.2], [37.2, 12.6], [37.0, 16.4]], C.out);
    T.poly([[30.8, 14.2 + bob * 0.25], [31.9, 7.7], [34.2, 3.2], [36.5, 1.7], [38.7, 3.0], [39.1, 6.0], [36.0, 12.1], [35.8, 14.9]], C.fur);
    T.poly([[33.2, 13.1 + bob * 0.25], [33.5, 8.1], [35.1, 4.6], [36.9, 3.1], [38.1, 3.7], [38.2, 6.1], [35.6, 11.6], [35.3, 13.6]], C.earIn);
    T.line(34.2, 11.4 + bob * 0.25, 36.3, 5.2, C.earInLight, 0.95, 0.8);
    T.line(31.6, 12.8, 32.8, 6.7, C.furHi, 0.9, 0.65);
    T.set(37.0, 2.2, C.furHi); T.set(37.8, 2.6, C.furShade);

    // little bellflower at the base of the near ear (identity motif, does not obscure the rabbit ears)
    const fx = 34.2, fy = 13.0 + bob * 0.25;
    for (let i = 0; i < 5; i++) { const a = (-90 + i * 72) * Math.PI / 180; T.ellipse(fx + Math.cos(a) * 2.15, fy + Math.sin(a) * 2.1, 1.65, 1.65, C.petalShade); T.ellipse(fx + Math.cos(a) * 1.85, fy + Math.sin(a) * 1.8, 1.35, 1.35, C.petal); T.ellipse(fx + Math.cos(a) * 1.65 - 0.3, fy + Math.sin(a) * 1.65 - 0.3, 0.55, 0.55, C.petalLight); }
    T.ellipse(fx, fy, 1.6, 1.6, C.bellDark); T.ellipse(fx, fy, 1.25, 1.25, C.core); T.set(fx - 0.5, fy - 0.5, C.bellHi);

    // head: round with full cheeks, facing three-quarter right
    T.ellipse(31.0, 20.2 + bob, 12.2, 10.8, C.out);
    T.ellipse(31.0, 19.9 + bob, 11.0, 9.6, C.fur);
    T.ellipse(28.8, 17.4 + bob, 7.0, 5.7, C.furLight, 0.78);
    T.ellipse(27.6, 15.6 + bob, 3.0, 2.2, C.furHi, 0.9);
    T.ellipse(22.0, 23.8 + bob, 3.0, 3.8, C.furShade, 0.42);
    // pink cheeks (soft blush)
    T.ellipse(24.0, 23.8 + bob, 2.3, 1.35, C.blush, 0.9); T.ellipse(41.4, 22.2 + bob, 2.1, 1.25, C.blush, 0.88);

    // eyes: big dark rabbit eyes with white highlight (far eye slightly smaller)
    T.ellipse(26.8, 19.2 + bob, 2.0, 2.8, C.out); T.ellipse(26.8, 19.1 + bob, 1.5, 2.25, C.eye); T.ellipse(26.4, 18.3 + bob, 0.62, 0.82, C.eyeHi); T.set(27.2, 20.2 + bob, C.eyeLight);
    T.ellipse(37.3, 18.9 + bob, 2.65, 3.35, C.out); T.ellipse(37.3, 18.8 + bob, 2.1, 2.8, C.eye); T.ellipse(36.6, 17.8 + bob, 0.92, 1.2, C.eyeHi); T.ellipse(38.0, 20.0 + bob, 0.48, 0.62, C.eyeLight);
    // tiny lash strokes
    T.line(35.1, 16.9 + bob, 35.9, 16.2 + bob, C.out, 0.9, 0.55); T.set(38.9, 16.6 + bob, C.out);

    // muzzle, nose, buck teeth & smile
    T.ellipse(37.6, 24.0 + bob, 4.8, 3.5, C.furLight);
    T.ellipse(37.6, 23.6 + bob, 3.4, 1.75, C.furHi, 0.85);
    T.poly([[38.2, 22.0 + bob], [40.6, 22.0 + bob], [39.3, 23.7 + bob]], C.out);
    T.poly([[38.6, 22.35 + bob], [40.1, 22.35 + bob], [39.3, 23.3 + bob]], C.nose); T.set(39.0, 22.5 + bob, C.petalLight);
    T.line(39.3, 23.6 + bob, 39.3, 24.5 + bob, C.mouth, 0.9, 0.6);
    T.line(39.3, 24.5 + bob, 36.9, 25.1 + bob, C.mouth, 0.9, 0.55); T.line(39.3, 24.5 + bob, 41.2, 25.2 + bob, C.mouth, 0.9, 0.55);
    // two front teeth: clear bunny buck teeth
    T.rect(37.6, 25.1 + bob, 3.3, 2.6, C.out); T.rect(38.0, 25.4 + bob, 1.15, 2.1, C.tooth); T.rect(39.15, 25.4 + bob, 1.15, 2.1, C.tooth); T.set(39.2, 26.2 + bob, C.furShade);
    // whiskers
    T.line(34.2, 23.7 + bob, 30.5, 23.2 + bob, C.outSoft, 0.75, 0.45); T.line(34.2, 24.7 + bob, 30.8, 25.4 + bob, C.outSoft, 0.75, 0.45);
    T.line(41.9, 23.5 + bob, 44.6, 22.9 + bob, C.outSoft, 0.75, 0.45); T.line(42.0, 24.5 + bob, 44.7, 24.9 + bob, C.outSoft, 0.75, 0.45);

    // neck ribbon, side bow and gold bell (hanging on the chest, clear of the face)
    const ny = 29.9 + bob * 0.45;
    T.ellipse(28.8, ny, 8.3, 2.55, C.ribbonDark); T.ellipse(28.8, ny - 0.15, 7.7, 1.95, C.ribbon);
    T.ellipse(28.6, ny - 0.7, 6.4, 0.75, C.ribbonLight, 0.85);
    // bow loops at the left of the neck
    T.poly([[22.2, ny - 0.4], [17.2, ny - 2.2], [16.2, ny - 0.1], [17.4, ny + 1.6], [22.2, ny + 0.8]], C.out);
    T.poly([[22.3, ny + 0.3], [17.6, ny - 1.3], [17.0, ny - 0.05], [18.0, ny + 0.7], [22.3, ny + 0.55]], C.ribbon);
    T.poly([[19.0, ny - 1.0], [22.2, ny - 0.6], [22.0, ny + 0.3], [18.6, ny - 0.2]], C.ribbonLight, 0.8);
    T.poly([[22.4, ny + 0.2], [17.8, ny + 2.4], [16.6, ny + 3.0], [18.2, ny + 3.4], [22.5, ny + 1.05]], C.out);
    T.poly([[21.8, ny + 0.6], [18.1, ny + 2.3], [18.0, ny + 2.7], [21.8, ny + 0.95]], C.ribbonDark);
    T.ellipse(22.3, ny + 0.25, 1.75, 1.6, C.out); T.ellipse(22.3, ny + 0.2, 1.15, 1.05, C.ribbon);
    // bell hanging in the middle of the chest
    const bxx = 30.0, byy = 34.0 + bob * 0.45;
    T.line(bxx, ny + 1.2, bxx, byy - 2.5, C.bellDark, 0.9, 0.8);
    T.ellipse(bxx, byy, 3.1, 3.0, C.out); T.ellipse(bxx, byy, 2.35, 2.25, C.bell); T.ellipse(bxx - 0.7, byy - 0.7, 1.05, 0.9, C.bellLight); T.set(bxx - 1.0, byy - 1.0, C.bellHi);
    T.line(bxx - 1.4, byy + 0.5, bxx + 1.5, byy + 0.5, C.bellDark, 0.9, 0.65); T.ellipse(bxx, byy + 1.6, 0.8, 0.7, C.bellDark); T.set(bxx + 1.3, byy - 0.4, C.bellDark);

    // front paws (resting at the sides of the bell)
    T.ellipse(23.2, ny + 4.1, 2.9, 4.2, C.out); T.ellipse(23.2, ny + 4.0, 2.1, 3.3, C.fur);
    T.ellipse(22.6, ny + 3.1, 0.9, 1.55, C.furLight, 0.9); T.line(22.6, ny + 5.1, 22.5, ny + 6.4, C.furShade, 0.75, 0.5);
    T.ellipse(37.8, ny + 4.5, 3.25, 4.45, C.out); T.ellipse(37.8, ny + 4.4, 2.4, 3.55, C.fur);
    T.ellipse(37.2, ny + 3.4, 1.0, 1.65, C.furLight, 0.9); T.line(38.0, ny + 5.6, 37.8, ny + 7.0, C.furShade, 0.75, 0.5);
    // sparkle near the bell
    T.set(34.6, 32.8 + bob * 0.4, C.bellHi); T.set(35.2, 33.5 + bob * 0.4, C.bellLight);
  }

  // ============================================================ 星灯鸮 · star-lantern owl ============================================================
  const OW = {
    out: '#161c34', outSoft: '#2c365a',
    plumDark: '#25335c', plum: '#3a4e82', plumLight: '#5c76b0', plumeEdge: '#829dd4', plumeHi: '#b9d0f4',
    faceOut: '#4c3650', faceShade: '#c99e64', face: '#ffe4a8', faceLight: '#fff6d9', faceHi: '#fffef3',
    eyeOut: '#2a1d32', irisDark: '#b36b28', iris: '#ffc44f', irisLight: '#ffe98b', pupil: '#1b1730', eyeHi: '#ffffff',
    beakOut: '#4c2d22', beak: '#f29c3e', beakLight: '#ffd06c', beakShade: '#b45d2a',
    chestShade: '#c3a776', chest: '#f2ddb0', chestLight: '#fff2ce', chestHi: '#fffdf0',
    wingDark: '#213058', wing: '#3f5c95', wingMid: '#5e82bd', wingLight: '#9abbe8', wingHi: '#d4e9ff',
    talonOut: '#3d2a22', talon: '#f8b844', talonLight: '#ffe892', talonShade: '#b8752d',
    goldDark: '#8e5c24', gold: '#ffc950', goldLight: '#fff0a1', goldHi: '#fffce0', glow: '#ffe27c',
    branch: '#6e4b2f', branchLight: '#9c734c', branchDark: '#3f2a1e'
  };

  function owlEye(T, cx, cy, r, lookX, lookY, blink) {
    const C = OW;
    if (blink) {
      T.line(cx - r * 0.8, cy + 0.2, cx + r * 0.8, cy + 0.2, C.eyeOut, 1, 1.25);
      T.line(cx - r * 0.45, cy + 0.9, cx + r * 0.55, cy + 0.9, C.faceShade, 0.85, 0.7);
      return;
    }
    T.ellipse(cx, cy, r, r, C.eyeOut);
    T.ellipse(cx, cy, r * 0.83, r * 0.83, C.irisDark);
    T.ellipse(cx, cy, r * 0.72, r * 0.72, C.iris);
    T.ellipse(cx - r * 0.12, cy - r * 0.1, r * 0.54, r * 0.54, C.irisLight);
    T.ellipse(cx + lookX, cy + lookY, r * 0.41, r * 0.43, C.pupil);
    T.ellipse(cx + lookX - r * 0.21, cy + lookY - r * 0.23, r * 0.18, r * 0.19, C.eyeHi);
    T.ellipse(cx + lookX + r * 0.22, cy + lookY + r * 0.22, r * 0.075, r * 0.08, C.irisLight, 0.95);
    // lower rim reflection and tiny feather lashes at the top corners
    T.line(cx - r * 0.78, cy + r * 0.5, cx - r * 0.52, cy + r * 0.78, C.iris, 0.55, 0.55);
  }

  function drawOwlDesign(T, phase) {
    const C = OW; const bob = phase ? 1 : 0; // alternate frame: gentle settle, eyelids and lantern brighten slightly
    // both idle frames keep the great golden eyes open; the alternate frame settles the body and brightens the lantern
    const blink = false;
    const hy = 19.0 + bob * 0.7; // head centre y
    const lx = phase ? 0.25 : 0.55, ly = 0.15; // pupils look slightly right toward the party

    // short tail fan behind the body (feather tips)
    T.poly([[27, 42], [30, 46.8], [33.2, 45.2], [36, 46.8], [40, 42], [34, 43.2]], C.out);
    T.poly([[29, 42.4], [31, 45.2], [33.3, 44.0], [35.5, 45.2], [38.0, 42.4]], C.plumDark);
    T.line(33.2, 44.1, 33.2, 45.8, C.plumLight, 0.85, 0.6);

    // body: big warm egg (owl body)
    T.ellipse(27.8, 34.8, 16.0, 13.6, C.out);
    T.ellipse(27.8, 34.5, 14.9, 12.4, C.plumDark);
    T.ellipse(26.2, 33.2, 12.4, 10.6, C.plum);
    T.ellipse(23.8, 31.2, 7.4, 6.5, C.plumLight, 0.55);
    // breast/belly feather bib: warm cream oval with scalloped scallop marks
    T.ellipse(28.5, 37.0, 9.8, 9.4, C.chestShade);
    T.ellipse(28.4, 36.6, 8.6, 8.2, C.chest);
    T.ellipse(27.7, 35.7, 6.0, 5.6, C.chestLight);
    // scalloped feather rows on the belly
    for (let row = 0; row < 3; row++) {
      const yy = 34.0 + row * 2.45 + bob * 0.35;
      for (let col = 0; col < 4 - (row % 2); col++) {
        const xx = 23.5 + col * 3.3 + (row % 2) * 1.6;
        T.line(xx - 1.05, yy, xx, yy + 0.95, C.chestShade, 0.8, 0.5); T.line(xx, yy + 0.95, xx + 1.05, yy, C.chestShade, 0.8, 0.5);
        T.set(xx, yy + 0.2 + 0.1, C.chestHi, 0.8);
      }
    }

    // folded wings: two feathered shields at both sides of the body, with layered scalloped feathers
    // far wing (left side)
    T.poly([[14.4, 24.5], [9.8, 30.0], [8.8, 37.6], [10.8, 43.6], [15.2, 45.8], [17.5, 42.8], [18.4, 33.4]], C.out);
    T.poly([[14.3, 26.2], [10.9, 30.8], [10.0, 37.2], [11.7, 42.4], [14.8, 44.0], [16.3, 41.8], [16.8, 33.6]], C.wingDark);
    T.ellipse(13.0, 32.8, 3.2, 5.8, C.wing, 0.9);
    for (let i = 0; i < 3; i++) { const yy = 31.8 + i * 3.3; T.line(11.0, yy, 13.4, yy + 1.6, C.wingLight, 0.8, 0.65); T.line(13.4, yy + 1.6, 15.8, yy, C.wingMid, 0.9, 0.55); T.set(11.2, yy + 0.6, C.wingMid); }
    T.line(10.8, 29.6, 13.2, 27.2, C.plumLight, 0.9, 0.65);

    // near wing (right side, larger, wraps over the flank)
    T.poly([[37.0, 23.6], [43.0, 27.0], [47.2, 34.0], [46.9, 40.0], [43.4, 45.2], [39.0, 46.4], [35.0, 43.2], [34.6, 33.2]], C.out);
    T.poly([[37.3, 25.4], [42.0, 28.4], [45.3, 34.4], [45.1, 39.4], [42.2, 43.4], [39.0, 44.2], [36.4, 41.6], [36.2, 33.3]], C.wing);
    T.ellipse(40.2, 32.4, 4.3, 6.6, C.wingMid, 0.85);
    T.poly([[36.4, 28.0], [38.8, 26.3], [41.1, 28.0], [38.9, 30.2]], C.plumLight);
    T.poly([[36.8, 28.7], [38.7, 27.4], [40.2, 28.5], [38.8, 29.6]], C.plumeEdge);
    // long primary feathers with pale tips
    const feathers = [[42.2, 34.0, 44.8, 38.4, 43.0, 42.4, 40.2, 39.0], [39.9, 35.8, 42.4, 40.4, 40.6, 44.4, 37.6, 40.8], [37.8, 37.8, 40.0, 42.0, 38.4, 45.4, 36.2, 42.2]];
    feathers.forEach((f, i) => { T.poly([[f[0] - 1.2, f[1]], [f[2] - 0.8, f[3]], [f[2], f[4] + 1.0], [f[4]], [f[5] - 1.0, f[6]], [f[0] + 0.4, f[1] + 1.1]], C.out); T.poly([[f[0] - 0.3, f[1] + 0.6], [f[2] - 0.9, f[3]], [f[2] - 0.2, f[4] - 0.2], [f[4] + 0.5, f[5] - 0.1]], i === 0 ? C.wingMid : C.wing); T.line(f[0] - 0.1, f[1] + 1.4, f[2] - 0.8, f[3] - 0.4, C.wingLight, 0.9, 0.65); T.line(f[2] - 0.8, f[3] + 0.4, f[4] + 0.2, f[5] - 0.5, C.wingHi, 0.9, 0.65); });
    // wing shoulder coverts scallop lines
    T.line(37.6, 31.2, 39.6, 33.1, C.wingLight, 0.9, 0.6); T.line(39.6, 33.1, 42.0, 31.4, C.wingMid, 0.9, 0.65); T.line(38.4, 34.0, 40.3, 35.7, C.wingLight, 0.85, 0.55); T.line(40.3, 35.7, 42.3, 34.0, C.wingMid, 0.9, 0.6);

    // golden talons gripping the ground: 2 feet x 3 toes with dark claws, very owl-like
    function foot(fx, fy, flip) {
      const d = flip ? -1 : 1;
      T.ellipse(fx, fy, 4.9, 2.7, C.talonOut); T.ellipse(fx, fy - 0.2, 4.1, 1.9, C.talon);
      T.ellipse(fx - 0.8 + d * 0.9, fy - 0.8, 1.8, 0.65, C.talonLight, 0.9);
      const toes = [-2.9, -0.2, 2.7];
      toes.forEach((dx, i) => { const tx = fx + dx * d; T.line(fx + dx * 0.3, fy - 0.2, tx, fy + 2.0 + (i === 1 ? 0.5 : 0), C.talonOut, 0.95, 1.7); T.line(fx + dx * 0.3, fy - 0.6, tx, fy + 1.5 + (i === 1 ? 0.5 : 0), C.talon, 0.95, 0.95); T.poly([[tx - 0.8, fy + 1.8], [tx + 1.2, fy + 1.8], [tx + 0.5, fy + 3.6]], C.talonOut); T.set(tx - 0.1, fy + 1.9, C.talonShade); });
    }
    foot(23.8, 46.0, false); foot(34.6, 46.0, true);

    // ********** HEAD **********
    // ear tufts first (behind head top): two short triangular feather horns → owl silhouette
    T.poly([[14.0, hy - 8.8], [9.8, hy - 15.2], [12.2, hy - 16.2], [17.0, hy - 14.4], [21.0, hy - 10.4]], C.out);
    T.poly([[14.7, hy - 9.8], [11.5, hy - 14.4], [12.8, hy - 15.0], [16.4, hy - 13.6], [19.4, hy - 10.7]], C.plum);
    T.line(12.5, hy - 13.8, 16.5, hy - 9.2, C.plumLight, 0.9, 0.7); T.set(12.1, hy - 14.3, C.plumeEdge); T.set(12.5, hy - 13.5, C.plumeHi);
    T.poly([[36.4, hy - 9.4], [40.6, hy - 15.9], [43.0, hy - 15.0], [44.2, hy - 12.2], [42.0, hy - 7.6]], C.out);
    T.poly([[37.6, hy - 9.6], [41.2, hy - 14.8], [42.7, hy - 13.9], [43.1, hy - 12.2], [40.9, hy - 8.4]], C.plum);
    T.line(42.0, hy - 13.5, 38.6, hy - 9.2, C.plumLight, 0.9, 0.7); T.set(42.4, hy - 14.1, C.plumeEdge); T.set(41.6, hy - 13.0, C.plumeHi);

    // big round head
    T.ellipse(27.4, hy, 16.2, 14.2, C.out);
    T.ellipse(27.4, hy - 0.2, 15.0, 13.0, C.plumDark);
    T.ellipse(26.8, hy - 1.0, 13.8, 11.5, C.plum);
    T.ellipse(24.2, hy - 4.4, 9.2, 6.4, C.plumLight, 0.55);
    T.ellipse(21.5, hy - 7.0, 4.8, 2.3, C.plumLight, 0.42);

    // cream heart-shaped facial disc: two large overlapping rings/discs, trimmed with warm faceShade
    T.ellipse(19.4, hy + 1.3, 10.2, 10.7, C.faceOut);
    T.ellipse(35.7, hy + 1.3, 10.6, 10.9, C.faceOut);
    T.poly([[24.0, hy + 7.6], [28.1, hy + 10.4], [32.1, hy + 7.6], [28.1, hy + 12.2]], C.faceOut);
    T.ellipse(19.5, hy + 1.4, 9.3, 9.8, C.faceShade);
    T.ellipse(35.6, hy + 1.4, 9.7, 10.0, C.faceShade);
    T.poly([[24.2, hy + 7.9], [28.1, hy + 10.4], [31.7, hy + 7.9], [28.1, hy + 11.6]], C.faceShade);
    T.ellipse(19.5, hy + 0.9, 8.4, 8.9, C.face);
    T.ellipse(35.6, hy + 0.9, 8.8, 9.1, C.face);
    T.ellipse(19.1, hy - 0.5, 7.2, 7.4, C.faceLight);
    T.ellipse(35.3, hy - 0.5, 7.6, 7.6, C.faceLight);
    T.poly([[24.6, hy + 8.2], [28.1, hy + 10.4], [31.3, hy + 8.2], [28.1, hy + 11.0]], C.faceLight);
    // feathery texture strokes around the rim of the facial disc
    for (const [ang, rad] of [[-70, 8.5], [-35, 8.8], [5, 9.0], [42, 8.4], [78, 8.0], [22, 9.5], [-55, 9.1]]) {
      const a = ang * Math.PI / 180; T.line(22 + Math.cos(a) * rad, hy + 3 + Math.sin(a) * rad, 22 + Math.cos(a) * (rad - 1.15), hy + 3 + Math.sin(a) * (rad - 1.15), C.faceShade, 0.75, 0.55);
      const a2 = (ang + 110) * Math.PI / 180; T.line(33 + Math.cos(a2) * rad, hy + 3 + Math.sin(a2) * rad, 33 + Math.cos(a2) * (rad - 1.15), hy + 3 + Math.sin(a2) * (rad - 1.15), C.faceShade, 0.7, 0.55);
    }

    // eyes: huge forward-facing circles with golden iris rings, dark pupils + catchlights
    owlEye(T, 19.7, hy + 1.0, 6.2, lx, ly, blink);
    owlEye(T, 35.4, hy + 1.0, 6.5, lx, ly, blink);
    // tiny upper feather brows / forehead chevron between eyes
    T.poly([[25.0, hy - 6.2], [28.1, hy - 4.5], [31.2, hy - 6.2], [28.1, hy - 2.9]], C.plumLight, 0.95);
    T.line(27.2, hy - 10.0, 28.0, hy - 8.3, C.plumLight, 0.9, 0.7); T.line(28.0, hy - 8.3, 29.1, hy - 10.0, C.plumLight, 0.9, 0.7); T.set(28.0, hy - 11.2, C.plumeEdge);
    T.line(17.8, hy - 6.7, 23.6, hy - 6.4, C.plum, 0.95, 0.9); T.line(32.2, hy - 6.5, 38.6, hy - 6.8, C.plum, 0.95, 0.9);
    // bright warm cheek dots under the eyes
    T.ellipse(15.2, hy + 6.3, 1.7, 1.05, '#f0a37f', 0.62); T.ellipse(41.7, hy + 6.1, 1.8, 1.05, '#f0a37f', 0.62);

    // hooked beak: short, wide at base, curving down to a sharp point, orange-gold with highlight
    T.poly([[25.4, hy + 3.5], [30.8, hy + 3.5], [30.1, hy + 8.3], [28.1, hy + 10.8], [26.5, hy + 8.0]], C.beakOut);
    T.poly([[26.2, hy + 4.4], [29.9, hy + 4.4], [29.3, hy + 7.8], [28.1, hy + 9.5], [27.1, hy + 7.6]], C.beak);
    T.poly([[26.4, hy + 4.6], [28.1, hy + 4.5], [27.5, hy + 7.4], [28.0, hy + 8.2], [26.8, hy + 7.3]], C.beakLight);
    T.line(29.0, hy + 5.0, 29.1, hy + 7.2, C.beakShade, 0.9, 0.55); T.set(28.7, hy + 5.4, C.beakShade); T.set(26.8, hy + 4.6, C.goldHi, 0.9);

    // star lantern hanging over the chest: cord from under the beak, glowing diamond star inside a little glass lamp
    const lyy = 36.2 + bob * 0.3;
    // soft warm glow halo behind lantern
    T.ellipse(28.3, lyy, phase ? 8.0 : 7.0, phase ? 7.6 : 6.7, C.glow, phase ? 0.16 : 0.12);
    T.ellipse(28.3, lyy, 5.0, 4.8, C.glow, 0.18);
    T.line(28.1, hy + 10.2, 28.1, lyy - 4.3, C.goldDark, 0.95, 0.85);
    // tiny cap & loop
    T.ellipse(28.1, lyy - 4.5, 1.9, 1.65, C.out); T.ellipse(28.1, lyy - 4.6, 1.25, 1.05, C.gold);
    T.ellipse(28.1, lyy - 5.8, 1.05, 1.05, C.goldDark); T.ellipse(27.9, lyy - 6.0, 0.42, 0.42, C.chestHi);
    // lantern glass body (rounded faceted gold outline, deep warm inner panel)
    T.poly([[28.1, lyy - 4.1], [33.2, lyy - 1.8], [34.0, lyy + 2.4], [28.1, lyy + 5.1], [22.2, lyy + 2.4], [23.0, lyy - 1.8]], C.goldDark);
    T.poly([[28.1, lyy - 3.4], [32.4, lyy - 1.4], [33.1, lyy + 2.2], [28.1, lyy + 4.4], [23.1, lyy + 2.2], [23.8, lyy - 1.4]], C.gold);
    T.poly([[28.1, lyy - 2.7], [31.5, lyy - 1.1], [32.1, lyy + 1.9], [28.1, lyy + 3.7], [24.1, lyy + 1.9], [24.7, lyy - 1.1]], '#5a392b');
    T.poly([[28.1, lyy - 2.1], [30.7, lyy - 0.9], [31.1, lyy + 1.6], [28.1, lyy + 3.1], [25.1, lyy + 1.6], [25.5, lyy - 0.9]], '#8a5a2e');
    // the inner star shines brighter on the alternate frame
    T.ellipse(28.1, lyy + 0.3, 3.2, 2.9, C.gold, 0.36);
    pixelStar(T, 28.1, lyy + 0.25, 2.45, phase ? '#fff7c2' : C.goldLight, 1);
    pixelStar(T, 28.1, lyy + 0.25, 1.25, C.goldHi, 1);
    T.set(28.1, lyy + 0.15, '#ffffff');
    // glass rim glints & faceted bottom
    T.line(24.4, lyy - 1.6, 26.1, lyy - 2.4, C.goldHi, 0.95, 0.7); T.line(23.6, lyy + 1.9, 24.4, lyy + 2.7, C.goldLight, 0.9, 0.6);
    T.line(31.5, lyy - 1.6, 32.7, lyy - 0.6, C.goldLight, 0.9, 0.65); T.ellipse(28.1, lyy + 4.8, 1.5, 0.85, C.goldDark);
    T.set(28.1, lyy + 5.7, C.goldLight);
    // sparkles floating off the lantern
    T.set(phase ? 36.0 : 35.3, lyy - 3.2 + bob, C.goldHi); T.set(phase ? 20.6 : 21.2, lyy - 1.6 - bob, C.goldLight); T.set(33.8, lyy + 4.2, C.goldLight, 0.9);

    // tiny shoulder feather tufts on the breast sides
    T.line(21.2, 29.3, 23.4, 31.1, C.plumLight, 0.9, 0.65); T.line(23.4, 31.1, 25.5, 29.5, C.plum, 0.9, 0.65);
    T.line(34.0, 29.5, 35.6, 31.1, C.plumLight, 0.9, 0.6);
  }

  function makeSheet(size, draw) {
    const frames = [];
    for (let f = 0; f < 2; f++) { const S = new Surface(size[0], size[1]); draw(S, f); frames.push(S); }
    return frames;
  }
  function drawRabbitWorld(S, phase) { drawRabbitDesign(painter(S, 1), phase || 0); }
  function drawRabbitBattle(S, phase) { drawRabbitDesign(painter(S, RABBIT_K), phase || 0); }
  function drawOwlWorld(S, phase) { drawOwlDesign(painter(S, 1), phase || 0); }
  function drawOwlBattle(S, phase) { drawOwlDesign(painter(S, OWL_K), phase || 0); }

  global.PixelM1 = { RABBIT_W, RABBIT_B, OWL_W, OWL_B, RABBIT_K, OWL_K, drawRabbitDesign, drawOwlDesign, drawRabbitWorld, drawRabbitBattle, drawOwlWorld, drawOwlBattle, makeSheet, painter, pixelStar };
})(window);
