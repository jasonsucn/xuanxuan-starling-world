/* Code-generated pixel world for 《萱萱的妖精世界》pixel direction.
 * Everything is painted procedurally with PixelCore.Surface on a 1440x270 logical panorama (3 screens of 480x270).
 * No AI images are used. The generated base is exported as PNG by tools/export-assets.js for engine hand-off.
 */
(function (global) {
  'use strict';
  const { Surface, rng } = global.PixelCore;
  const W = 1440, H = 270, VIEW_W = 480, VIEW_H = 270;

  const E = {
    sky1: '#2b5f86', sky2: '#3b7598', sky3: '#4f8ca6', sky4: '#6ba4ad', sky5: '#91bdb2', sky6: '#b9d1b0', sky7: '#dcdba6', sky8: '#f3dca3', sky9: '#ffe5b0',
    sun: '#ffe48f', sunGold: '#ffe08a', sunGlow: '#ffeab0', sunCore: '#fff8d9',
    cloudHi: '#fff4d9', cloud: '#f2dcb8', cloudSh: '#d3b8aa', cloudDeep: '#b7a5af',
    mtnFar: '#87a5c4', mtnFarHi: '#afc7d8', mtnFarSh: '#6e8cae', snow: '#edf0e9', snowSh: '#c2d4dd',
    mtnMid: '#5d8a97', mtnMidHi: '#8cb2ab', mtnMidSh: '#416f7f',
    mtnNear: '#3d716d', mtnNearHi: '#6a9d86', mtnNearSh: '#2c555b',
    grassFar: '#8bab65', grassFarHi: '#b0c778', grass: '#6c9c58', grassMid: '#588b50', grassDark: '#42744b', grassDeep: '#2f5c45', grassHi: '#a8cb72', grassLight: '#88b66a', grassSun: '#d5d981', grassShade: '#4d7d50',
    gold: '#e6b659', goldLight: '#ffe391', goldDark: '#a87833', leatherDark: '#5c3c2a', creamLight: '#fff6de', out: '#2b211e',
    foliageOut: '#204a3f', foliageDark: '#2d6252', foliageMid: '#417e5d', foliage: '#5d9a65', foliageLight: '#87b972', foliageHi: '#bed582', foliageSun: '#ecd88f',
    trunkDark: '#49372d', trunk: '#74523b', trunkLight: '#a1774f', trunkHi: '#c99c66',
    waterDeep: '#1c4c66', water: '#2b758d', waterMid: '#3d94a2', waterLight: '#6cc0bc', waterHi: '#b6eadd', waterFoam: '#f2f8e6',
    stoneDark: '#4c4e5b', stoneShade: '#696775', stone: '#8c898d', stoneLight: '#b2a99c', stoneHi: '#e2d6bd', stoneWarm: '#c9ae91', stoneWarmSh: '#a18676',
    pathDark: '#6a4e39', pathShade: '#8d6848', path: '#b98b5a', pathLight: '#d7ab71', pathHi: '#efd194', pathCobble: '#b5a58f', pathCobbleSh: '#8b7e76', pathCobbleHi: '#d9c9ab',
    roofDark: '#693735', roofShade: '#8e4336', roof: '#b8553e', roofLight: '#d97952', roofHi: '#f3a66c',
    plasterShade: '#c69c71', plaster: '#e7c795', plasterLight: '#f9e5bc', plasterMid: '#d7b384',
    woodDark: '#50372c', wood: '#7c5437', woodLight: '#b07e4e', woodHi: '#d9ad72',
    soilDark: '#5d4331', soil: '#7f5c42', soilLight: '#a77a55',
    starCyan: '#a6e9df', starLight: '#f0fff4', starGold: '#ffe7a4', starGoldDeep: '#dfaa55', starBlue: '#72b7c7',
    bushDark: '#255241', bushBase: '#3d7654', bushLight: '#659c64', bushHi: '#9ec777',
    pinkDark: '#c75e6b', pink: '#ee8b9c', pinkLight: '#ffc1c3', creamFlower: '#fff4d6', yellowFlower: '#ffd45f', blueFlower: '#85b9e6', violet: '#a79ad7', orangeFlower: '#f5a05a'
  };

  // Smooth walkable path centreline across the 3-screen panorama.
  const PATH_KEYS = [[0, 214], [180, 218], [340, 224], [480, 224], [610, 228], [760, 230], [880, 228], [1000, 228], [1120, 232], [1240, 234], [1360, 229], [1440, 224]];
  function pathY(x) {
    x = Math.max(0, Math.min(W, x));
    for (let i = 1; i < PATH_KEYS.length; i++) {
      if (x <= PATH_KEYS[i][0]) {
        const a = PATH_KEYS[i - 1], b = PATH_KEYS[i], t = (x - a[0]) / (b[0] - a[0]);
        const s = t * t * (3 - 2 * t);
        return a[1] + (b[1] - a[1]) * s;
      }
    }
    return PATH_KEYS[PATH_KEYS.length - 1][1];
  }

  function r(S, x, y, w, h, c, a) { S.rect(x, y, w, h, c, a); return S; }
  function dots(S, pts, c, a) { for (const p of pts) S.set(p[0], p[1], c, a); return S; }
  function softEllipseDither(S, cx, cy, rx, ry, color, density, alpha) {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny > 1) continue;
      const th = (bayer[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
      if (th < density) S.set(x, y, color, alpha == null ? 1 : alpha);
    }
  }
  function ellipseDither(S, cx, cy, rx, ry, color, density) { softEllipseDither(S, cx, cy, rx, ry, color, density, 1); }

  /* ============================= sky / distant ============================= */
  function paintSky(S) {
    const bands = [
      [0, 13, E.sky1], [13, 24, E.sky2], [24, 36, E.sky3], [36, 48, E.sky4], [48, 60, E.sky5], [60, 73, E.sky6], [73, 86, E.sky7], [86, 100, E.sky8], [100, 145, E.sky9]
    ];
    for (const b of bands) S.rect(0, b[0], W, b[1] - b[0], b[2]);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let i = 0; i < bands.length - 1; i++) {
      const yb = bands[i][1], ca = bands[i][2], cb = bands[i + 1][2];
      for (let y = yb - 4; y < yb + 4; y++) for (let x = 0; x < W; x++) {
        const dens = (y - (yb - 4) + 0.5) / 8;
        const th = (bayer[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
        S.set(x, y, th < dens ? cb : ca);
      }
    }
    // sparse warm light break-up near the horizon only (keeps the upper sky calm)
    for (let i = 0; i < 10; i++) ellipseDither(S, 40 + i * 152, 96 + (i % 3) * 3, 26 + (i % 4) * 10, 1.3, E.sunGlow, 0.12);
  }

  function drawSun(S) {
    const cx = 1234, cy = 48;
    for (const [rr, dens] of [[68, 0.02], [50, 0.035], [36, 0.065], [26, 0.10]]) ellipseDither(S, cx, cy, rr, rr, E.sunGlow, dens);
    S.ellipse(cx, cy, 24, 24, E.sunGlow, 0.38); S.ellipse(cx, cy, 18, 18, E.sunGlow); S.ellipse(cx, cy, 15, 15, E.sun); S.ellipse(cx, cy, 12, 12, E.sun); S.ellipse(cx - 1, cy - 1, 8, 8, E.sunCore);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; S.line(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, cx + Math.cos(a) * (36 + i % 2 * 3), cy + Math.sin(a) * (36 + i % 2 * 3), E.sunGlow, 0.55); }
  }

  function drawCloud(S, cx, cy, w, h, seed) {
    const rnd = rng(seed || 1);
    const base = cy + h * 0.26;
    // shadow underbody
    S.ellipse(cx - w * 0.22, cy + h * 0.08, w * 0.25, h * 0.42, E.cloudSh);
    S.ellipse(cx + w * 0.14, cy + h * 0.12, w * 0.31, h * 0.36, E.cloudSh);
    S.ellipse(cx - w * 0.03, cy - h * 0.02, w * 0.27, h * 0.54, E.cloudSh);
    S.ellipse(cx + w * 0.30, cy + h * 0.16, w * 0.17, h * 0.30, E.cloudSh);
    // mid body
    S.ellipse(cx - w * 0.24, cy + h * 0.04, w * 0.22, h * 0.34, E.cloud);
    S.ellipse(cx - w * 0.02, cy - h * 0.10, w * 0.25, h * 0.48, E.cloud);
    S.ellipse(cx + w * 0.20, cy + h * 0.01, w * 0.26, h * 0.36, E.cloud);
    S.ellipse(cx + w * 0.36, cy + h * 0.12, w * 0.13, h * 0.24, E.cloud);
    S.ellipse(cx - w * 0.37, cy + h * 0.13, w * 0.12, h * 0.20, E.cloud);
    // highlights
    S.ellipse(cx - w * 0.25, cy - h * 0.02, w * 0.15, h * 0.23, E.cloudHi);
    S.ellipse(cx - w * 0.06, cy - h * 0.2, w * 0.16, h * 0.25, E.cloudHi);
    S.ellipse(cx + w * 0.11, cy - h * 0.14, w * 0.16, h * 0.21, E.cloudHi);
    S.ellipse(cx + w * 0.29, cy - h * 0.03, w * 0.12, h * 0.16, E.cloudHi);
    // flat-ish shadow base & dapple
    S.rect(cx - w * 0.34, base, w * 0.74, 2, E.cloudSh);
    S.dither(cx - w * 0.28, base - 4, w * 0.6, 4, E.cloudSh, 0.45);
    S.dither(cx - w * 0.34, cy - h * 0.02, w * 0.68, h * 0.3, E.cloudDeep, 0.07);
    // small tail wisps
    for (let i = 0; i < 4; i++) { const x = cx - w * 0.5 + rnd() * w; S.hline(x, base + 3 + (i % 2), 4 + rnd() * 10, E.cloud, 0.55); }
  }

  function paintClouds(S) {
    drawCloud(S, 82, 46, 108, 28, 3);
    drawCloud(S, 248, 65, 60, 16, 7);
    drawCloud(S, 424, 36, 80, 20, 11);
    drawCloud(S, 648, 52, 112, 24, 17);
    drawCloud(S, 842, 26, 58, 16, 19);
    drawCloud(S, 1058, 50, 84, 20, 23);
    drawCloud(S, 1348, 34, 72, 18, 29);
    drawCloud(S, 1284, 82, 96, 14, 37);
    drawCloud(S, 744, 94, 96, 11, 41);
  }

  function drawPeak(S, cx, topY, baseY, w, fill, hi, sh, snow) {
    const h = baseY - topY;
    S.poly([[cx - w, baseY], [cx - w * 0.38, topY + h * 0.34], [cx, topY], [cx + w * 0.34, topY + h * 0.36], [cx + w, baseY]], fill);
    // sun-lit left face
    S.poly([[cx, topY], [cx - w * 0.36, topY + h * 0.38], [cx - w * 0.56, baseY], [cx - w * 0.14, baseY], [cx - w * 0.06, topY + h * 0.3]], hi, 0.78);
    S.dither(cx - w * 0.5, topY + h * 0.42, w * 0.36, h * 0.5, hi, 0.15, 0.7);
    // shaded right face
    S.poly([[cx, topY], [cx + w * 0.36, topY + h * 0.42], [cx + w * 0.7, baseY], [cx + w * 0.24, baseY], [cx + w * 0.08, topY + h * 0.38]], sh, 0.7);
    S.dither(cx + 1, topY + h * 0.46, w * 0.44, h * 0.45, sh, 0.18, 0.65);
    if (snow && h > 24) {
      const sy = topY + h * 0.24;
      S.poly([[cx, topY], [cx - w * 0.25, sy], [cx - w * 0.13, sy + h * 0.05], [cx - w * 0.04, sy + h * 0.025], [cx + w * 0.04, sy + h * 0.08], [cx + w * 0.13, sy + h * 0.035], [cx + w * 0.25, sy + h * 0.01]], snow);
      S.poly([[cx, topY], [cx + w * 0.08, sy - 1], [cx + w * 0.25, sy + h * 0.01], [cx + w * 0.36, topY + h * 0.32], [cx + w * 0.1, topY + h * 0.36], [cx + w * 0.1, sy + h * 0.06]], E.snowSh, 0.65);
      S.dither(cx - w * 0.24, sy, w * 0.48, 4, E.snowSh, 0.31, 0.7);
    }
  }

  function paintMountains(S) {
    // far range — pale, cool, snowy
    const far = [[38, 96, 56], [104, 84, 48], [165, 75, 58], [232, 90, 46], [292, 80, 54], [352, 94, 44],
      [444, 86, 58], [506, 98, 44], [674, 94, 48], [744, 82, 58], [808, 96, 42], [864, 104, 40], [948, 88, 50], [1004, 97, 42],
      [1070, 92, 48], [1132, 84, 52], [1388, 88, 48], [1438, 78, 46]];
    for (const [cx, ty, w] of far) drawPeak(S, cx, ty, 142, w, E.mtnFar, E.mtnFarHi, E.mtnFarSh, E.snow);
    // snow range highlights (extra peaks behind)
    for (const [cx, ty, w] of [[72, 69, 38], [196, 61, 40], [324, 70, 34], [760, 65, 36], [1156, 64, 38], [1414, 62, 34]]) drawPeak(S, cx, ty, 142, w, '#9cb7d1', '#c5d8e4', '#7d99b9', E.snow);
    // atmospheric mist band
    for (let i = 0; i < 28; i++) ellipseDither(S, 20 + i * 53, 120 + (i % 4) * 4, 52 + (i % 3) * 16, 5, E.cloudHi, 0.28);
    // mid range — teal-blue
    const mid = [[14, 109, 46], [92, 100, 38], [176, 108, 36], [266, 104, 42], [338, 112, 36], [452, 102, 46], [602, 108, 40], [716, 100, 44], [934, 108, 42], [1016, 100, 40], [1108, 108, 42], [1360, 102, 42], [1430, 108, 38]];
    for (const [cx, ty, w] of mid) drawPeak(S, cx, ty, 148, w, E.mtnMid, E.mtnMidHi, E.mtnMidSh, false);
    for (let i = 0; i < 22; i++) ellipseDither(S, 12 + i * 69, 132 + (i % 3) * 4, 48, 6, E.sky6, 0.25);
    // near range — green slopes (will sit just above the meadow)
    for (const [cx, ty, w] of [[60, 118, 68], [190, 116, 56], [320, 122, 62], [700, 120, 58], [1010, 118, 60], [1310, 116, 60], [1425, 118, 54]]) drawPeak(S, cx, ty, 152, w, E.mtnNear, E.mtnNearHi, E.mtnNearSh, false);
    // ridge folds / light streaks
    for (const [x, y, len, c] of [[42, 124, 22, E.mtnNearHi], [142, 119, 16, E.mtnNearHi], [260, 128, 20, E.mtnNearHi], [662, 127, 18, E.mtnNearHi], [994, 125, 20, E.mtnNearHi], [1278, 124, 24, E.mtnNearHi]]) S.line(x, y, x + len * 0.5, y + len * 0.5, c, 0.55);
  }

  /* ============================= World Tree ============================= */
  function treeFoliage(S, cx, cy, rx, ry, seed, bright) {
    const rnd = rng(seed || 5);
    const dark = bright ? E.foliageDark : E.foliageOut;
    const base = bright ? E.foliageMid : E.foliageDark;
    const light = bright ? E.foliage : E.foliageMid;
    const hi = bright ? E.foliageLight : E.foliage;
    const hi2 = bright ? E.foliageHi : E.foliageLight;
    // lumpy silhouette — perimeter clusters rather than a clean ellipse
    const bumps = Math.max(6, Math.round(rx / 4.5));
    for (let i = 0; i < bumps; i++) {
      const a = (i / bumps) * Math.PI * 2 + rnd() * 0.25;
      const br = rx * (0.26 + rnd() * 0.12);
      S.ellipse(cx + Math.cos(a) * rx * 0.8, cy + Math.sin(a) * ry * 0.76, br, br * (ry / rx) * 1.1 + 0.8, i % 3 === 0 ? light : dark);
    }
    // core mass (colours close together so no hard concentric rings)
    S.ellipse(cx + 1.5, cy + 1.5, rx * 0.98, ry * 0.95, dark);
    S.ellipse(cx - 1, cy - 1, rx * 0.93, ry * 0.86, base);
    S.ellipse(cx - rx * 0.2, cy - ry * 0.24, rx * 0.66, ry * 0.55, light);
    S.ellipse(cx - rx * 0.34, cy - ry * 0.38, rx * 0.38, ry * 0.3, hi);
    // dappled leaf clusters — mostly near the base tone, lighter on the upper-left
    const n = Math.round(rx * 0.95);
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * 0.93;
      const px = cx + Math.cos(ang) * rx * rad, py = cy + Math.sin(ang) * ry * rad;
      const sun = (-Math.cos(ang) * 0.55 - Math.sin(ang) * 0.7) + (rnd() - 0.5) * 1.2;
      let c;
      if (sun > 0.5) c = rnd() < 0.3 ? hi2 : hi;
      else if (sun > -0.1) c = rnd() < 0.55 ? light : base;
      else c = rnd() < 0.35 ? dark : base;
      S.ellipse(px, py, 1.4 + rnd() * 1.7, 1 + rnd() * 1.0, c);
    }
    // crisp leaf-dab highlights on the sun rim
    const rimN = Math.round(rx * 0.3);
    for (let i = 0; i < rimN; i++) {
      const a = -Math.PI * (0.56 + rnd() * 0.38);
      const px = cx + Math.cos(a) * rx * (0.74 + rnd() * 0.16), py = cy + Math.sin(a) * ry * (0.68 + rnd() * 0.18);
      S.ellipse(px, py, 1.2 + rnd() * 1.5, 0.8 + rnd() * 0.8, rnd() < 0.25 ? E.foliageSun : hi2);
    }
    // soft shadow pockets on the lower-right edge
    const shN = Math.round(rx * 0.28);
    for (let i = 0; i < shN; i++) {
      const a = Math.PI * (0.1 + rnd() * 0.62), rad = 0.74 + rnd() * 0.2;
      S.ellipse(cx + Math.cos(a) * rx * rad, cy + Math.sin(a) * ry * rad, 1.5 + rnd() * 1.5, 1 + rnd(), dark);
    }
  }

  function drawWorldTree(S) {
    const cx = 530, baseY = 134;
    // golden halo behind canopy
    softEllipseDither(S, cx, 52, 164, 52, E.sunGlow, 0.035);
    softEllipseDither(S, cx, 52, 122, 38, E.sunGold, 0.055);
    // far lower canopy / shadow mass
    treeFoliage(S, 430, 66, 46, 24, 101, false);
    treeFoliage(S, 627, 66, 44, 22, 102, false);
    // trunk with buttress roots
    S.poly([[cx - 16, baseY], [cx - 12, 100], [cx - 8, 70], [cx + 8, 70], [cx + 12, 100], [cx + 17, baseY]], E.trunkDark);
    S.poly([[cx - 12, baseY], [cx - 9, 100], [cx - 6, 72], [cx + 5, 72], [cx + 9, 102], [cx + 12, baseY]], E.trunk);
    S.poly([[cx - 9, baseY], [cx - 7, 100], [cx - 4, 76], [cx + 1, 76], [cx + 2, 104], [cx + 3, baseY]], E.trunkLight);
    S.poly([[cx - 5, 116], [cx - 4, 88], [cx - 1, 82], [cx - 1, 118]], E.trunkHi, 0.75);
    // roots
    S.line(cx - 12, 122, cx - 28, baseY + 2, E.trunkDark, 1, 4); S.line(cx - 13, 120, cx - 26, 129, E.trunk, 1, 2);
    S.line(cx + 12, 124, cx + 30, baseY + 2, E.trunkDark, 1, 4); S.line(cx + 12, 120, cx + 25, 128, E.trunk, 1, 2);
    // main branches
    S.line(cx - 3, 86, cx - 44, 66, E.trunkDark, 1, 5); S.line(cx - 3, 84, cx - 42, 64, E.trunk, 1, 3); S.line(cx - 5, 82, cx - 34, 60, E.trunkLight, 1, 1);
    S.line(cx + 4, 88, cx + 48, 68, E.trunkDark, 1, 5); S.line(cx + 4, 86, cx + 46, 67, E.trunk, 1, 3); S.line(cx + 4, 82, cx + 30, 66, E.trunkLight, 1, 1);
    S.line(cx - 1, 78, cx - 18, 50, E.trunkDark, 1, 4); S.line(cx, 78, cx - 14, 52, E.trunk, 1, 2);
    S.line(cx + 2, 78, cx + 22, 48, E.trunkDark, 1, 4); S.line(cx + 2, 76, cx + 19, 50, E.trunk, 1, 2);
    // glowing star-sap veins in trunk
    const sap = [[cx - 7, 118], [cx - 8, 110], [cx - 4, 106], [cx - 5, 99], [cx - 2, 95], [cx - 3, 89], [cx - 1, 85]];
    for (const p of sap) S.set(p[0], p[1], E.starGold, 0.9);
    S.set(cx + 4, 112, E.starGold, 0.8); S.set(cx + 5, 104, E.starGold, 0.8); S.set(cx + 3, 94, E.starGold, 0.7);
    S.set(cx - 2, 101, E.starLight); S.set(cx, 93, E.starLight); S.set(cx - 5, 111, E.starLight);
    // foliage clumps — big billowing crown
    treeFoliage(S, 405, 54, 38, 25, 201, true);
    treeFoliage(S, 448, 38, 46, 26, 202, true);
    treeFoliage(S, 500, 48, 42, 26, 203, true);
    treeFoliage(S, 560, 45, 42, 26, 204, true);
    treeFoliage(S, 620, 42, 44, 25, 205, true);
    treeFoliage(S, 664, 56, 36, 23, 206, true);
    treeFoliage(S, 498, 24, 52, 26, 207, true);
    treeFoliage(S, 560, 22, 50, 25, 208, true);
    treeFoliage(S, 605, 30, 40, 22, 209, true);
    treeFoliage(S, 438, 24, 34, 19, 210, true);
    // hanging golden blossoms/vines
    const blossoms = [[426, 70], [462, 80], [492, 76], [544, 82], [590, 78], [632, 76], [670, 64], [412, 46], [516, 18], [592, 14]];
    for (const [x, y] of blossoms) {
      S.vline(x, y - 7, 7, E.foliageDark, 0.9); S.set(x - 1, y, E.starGold); S.set(x, y, E.starGold); S.set(x + 1, y, E.starGoldDeep); S.set(x, y - 1, E.starLight); S.set(x, y + 1, E.starGoldDeep);
    }
    // scattered glowing motes
    for (const [x, y, c] of [[390, 34, E.starLight], [474, 16, E.starLight], [633, 30, E.starGold], [684, 50, E.starGold], [544, 10, E.starLight], [512, 66, E.starGold], [580, 52, E.starLight]]) {
      S.set(x, y, c); S.set(x + 1, y + 1, E.starGold, 0.8);
    }
  }

  /* ============================= Star Tower ============================= */
  function drawFloatingStone(S, cx, cy, w, h, seed) {
    // shadowy rock island with grassy top
    S.poly([[cx - w / 2, cy - h * 0.1], [cx - w * 0.3, cy - h * 0.55], [cx + w * 0.25, cy - h * 0.52], [cx + w / 2, cy - h * 0.05], [cx + w * 0.26, cy + h * 0.52], [cx + w * 0.05, cy + h * 0.7], [cx - w * 0.24, cy + h * 0.4]], E.stoneShade);
    S.poly([[cx - w * 0.42, cy - h * 0.1], [cx - w * 0.28, cy - h * 0.42], [cx + w * 0.22, cy - h * 0.42], [cx + w * 0.4, cy - h * 0.06], [cx + w * 0.16, cy + h * 0.28], [cx - w * 0.08, cy + h * 0.46], [cx - w * 0.26, cy + h * 0.24]], E.stone);
    S.poly([[cx - w * 0.4, cy - h * 0.12], [cx - w * 0.26, cy - h * 0.38], [cx + w * 0.02, cy - h * 0.3], [cx + w * 0.16, cy + h * 0.06], [cx - w * 0.06, cy + h * 0.22]], E.stoneLight, 0.8);
    S.poly([[cx + w * 0.06, cy - h * 0.3], [cx + w * 0.36, cy - h * 0.08], [cx + w * 0.18, cy + h * 0.24], [cx - w * 0.02, cy + h * 0.34], [cx + w * 0.02, cy + h * 0.02]], E.stoneDark, 0.8);
    // green cap
    S.ellipse(cx - w * 0.02, cy - h * 0.45, w * 0.38, h * 0.18, E.foliageDark);
    S.ellipse(cx - w * 0.08, cy - h * 0.5, w * 0.3, h * 0.12, E.foliage);
    S.ellipse(cx - w * 0.15, cy - h * 0.52, w * 0.15, h * 0.06, E.foliageLight);
    // glowing star rune
    S.set(cx + 2, cy + 2, E.starGold); S.set(cx, cy + 4, E.starGold); S.set(cx + 4, cy + 4, E.starGold); S.hline(cx - 3, cy + 5, 7, E.starGoldDeep, 0.8);
  }

  function drawStarTower(S) {
    const cx = 1278;
    // hill mound for tower (green + rocky)
    S.poly([[1150, 156], [1190, 134], [1230, 122], [1300, 117], [1360, 126], [1415, 142], [1440, 148], [1440, 168], [1150, 168]], E.mtnNear);
    S.poly([[1184, 138], [1235, 124], [1306, 120], [1290, 132], [1228, 140]], E.mtnNearHi, 0.8);
    S.poly([[1290, 121], [1360, 128], [1402, 142], [1330, 151], [1280, 136]], E.mtnNearSh, 0.8);
    ellipseDither(S, 1235, 133, 44, 8, E.grass, 0.25); ellipseDither(S, 1350, 134, 40, 9, E.grass, 0.22);
    // far left ruined arcade (behind central dome)
    for (const x of [1224, 1238]) {
      r(S, x, 86, 5, 34, E.stoneShade); r(S, x, 86, 2, 34, E.stoneLight); r(S, x - 2, 86, 9, 4, E.stoneWarm); r(S, x - 2, 117, 9, 4, E.stoneWarmSh);
    }
    S.poly([[1220, 84], [1232, 74], [1247, 84], [1247, 88], [1220, 88]], E.stoneWarm);
    S.poly([[1220, 84], [1232, 74], [1232, 88], [1220, 88]], E.stoneLight);
    // broken right wing columns
    for (const [x, y] of [[1318, 84], [1332, 94]]) {
      r(S, x, y, 5, 120 - y, E.stoneShade); r(S, x, y, 2, 120 - y, E.stoneLight); r(S, x - 2, y, 9, 3, E.stoneHi); r(S, x - 2, 117, 9, 4, E.stoneWarmSh);
      r(S, x, y + 4, 5, 1, E.stoneWarmSh);
    }
    // fragment of architrave on right
    S.poly([[1316, 84], [1340, 84], [1335, 90], [1318, 89]], E.stoneWarmSh); S.poly([[1316, 84], [1338, 84], [1335, 86], [1316, 86]], E.stoneHi);
    // main rotunda wall
    S.rect(cx - 34, 77, 68, 43, E.stoneShade);
    S.rect(cx - 31, 79, 62, 40, E.stoneWarm);
    S.rect(cx - 31, 79, 14, 40, E.stoneLight);
    S.rect(cx + 18, 79, 13, 40, E.stoneShade);
    // stone block courses
    for (let yy = 84; yy < 118; yy += 6) { S.hline(cx - 31, yy, 62, E.stoneWarmSh, 0.55); for (let xx = cx - 31 + (yy / 6 % 2 ? 6 : 0); xx < cx + 31; xx += 13) S.vline(xx, yy, 4, E.stoneWarmSh, 0.42); }
    // arches/windows on rotunda
    for (const [ax, aw] of [[cx - 24, 9], [cx - 5, 11], [cx + 15, 8]]) {
      S.rect(ax, 94, aw, 25, E.stoneDark); S.ellipse(ax + aw / 2, 94, aw / 2, aw / 3, E.stoneDark);
      S.rect(ax, 94, aw, 25, E.stoneShade); S.ellipse(ax + aw / 2, 94, aw / 2, aw / 3, E.stoneShade);
      S.rect(ax + 1, 95, aw - 2, 24, '#28495a'); S.ellipse(ax + aw / 2, 94, aw / 2 - 1, aw / 3 - 0.7, '#28495a');
      // inner golden/cyan star glow
      S.rect(ax + 2, 100, aw - 4, aw - 4, '#4f7f89', 0.9);
      S.set(ax + aw / 2, 102, E.starGold); S.set(ax + aw / 2 - 1, 104, E.starGold); S.set(ax + aw / 2 + 1, 104, E.starGold); S.set(ax + aw / 2, 106, E.starGoldDeep);
      S.vline(ax + 1, 98, 22, E.stoneHi, 0.8); S.vline(ax + aw - 1, 98, 22, E.stoneWarmSh, 0.7);
    }
    // front steps
    for (let i = 0; i < 4; i++) { r(S, cx - 28 - i * 4, 119 + i * 2, 56 + i * 8, 2, i % 2 ? E.stoneWarm : E.stoneLight); r(S, cx + 20 + i * 2, 119 + i * 2, 8 + i * 2, 2, E.stoneWarmSh); }
    // ring cornice
    S.rect(cx - 38, 77, 76, 4, E.stoneDark); S.rect(cx - 38, 76, 76, 2, E.stoneHi); S.rect(cx - 36, 80, 72, 2, E.stoneWarmSh);
    dots(S, [[cx - 30, 78], [cx - 10, 78], [cx + 10, 78], [cx + 30, 78]], E.starGold);
    // dome
    S.ellipse(cx, 78, 40, 28, E.stoneDark);
    S.ellipse(cx, 77, 39, 26, '#3f7d88');
    S.ellipse(cx - 2, 74, 34, 21, '#549aa0');
    S.ellipse(cx - 10, 67, 22, 12, '#7bb5b1');
    S.ellipse(cx - 17, 63, 11, 6, '#b5d9ce');
    // dome ribs & panels
    for (const dx of [-28, -16, -4, 8, 20, 30]) { S.line(cx + dx * 0.28, 53, cx + dx, 77, '#2b626e', 0.75); S.line(cx + dx * 0.28 + 1, 53, cx + dx + 1, 76, '#6ca8ab', 0.35); }
    S.hline(cx - 34, 66, 68, '#2b626e', 0.7); S.hline(cx - 35, 65, 66, '#97c6c2', 0.45);
    S.hline(cx - 38, 76, 76, E.stoneDark); S.hline(cx - 37, 77, 74, E.stoneLight);
    // star ornament
    dots(S, [[cx, 62], [cx - 1, 64], [cx, 64], [cx + 1, 64], [cx, 66]], E.starGold);
    dots(S, [[cx, 59], [cx, 67]], E.starGoldDeep);
    // dome finial
    S.rect(cx - 3, 46, 6, 8, E.stoneDark); S.rect(cx - 3, 46, 6, 2, E.stoneHi); S.rect(cx - 2, 42, 4, 5, E.starGoldDeep); S.rect(cx - 1, 42, 2, 4, E.starGold);
    S.set(cx - 1, 39, E.starGold); S.set(cx, 40, E.starGold); S.set(cx + 1, 40, E.starGoldDeep); S.set(cx, 42, E.starLight);
    // ivy / moss
    for (const [x, y] of [[cx - 28, 108], [cx - 29, 104], [cx - 26, 101], [cx + 25, 112], [cx + 27, 109], [cx + 24, 106], [cx + 28, 114]]) {
      S.set(x, y, E.foliage); S.set(x + 1, y + 1, E.foliageLight); S.set(x - 1, y + 1, E.foliageDark);
    }
    S.dither(cx - 31, 112, 62, 7, E.foliage, 0.18, 0.9);
    // floating stones around the spires
    drawFloatingStone(S, 1172, 58, 22, 18, 3); drawFloatingStone(S, 1224, 27, 14, 12, 4); drawFloatingStone(S, 1364, 36, 24, 19, 5); drawFloatingStone(S, 1398, 70, 15, 12, 6);
    // warm glint on dome
    for (const [x, y] of [[cx - 12, 60], [cx - 8, 58], [cx - 19, 64], [cx - 22, 67]]) S.set(x, y, E.starLight, 0.85);
  }

  /* ============================= Hills / forests ============================= */
  function hill(S, pts, fill, hi, sh) {
    S.poly(pts, fill);
    if (hi) { const left = pts.slice(0, Math.ceil(pts.length * 0.55)); S.line(left[0][0], left[0][1], left[1][0], left[1][1], hi, 0.6); }
  }
  function roundTree(S, x, baseY, h, bright) {
    // trunk
    S.rect(x - 2, baseY - h * 0.42, 4, h * 0.42, E.trunkDark); S.rect(x - 2, baseY - h * 0.42, 1, h * 0.42, E.trunk);
    // canopy blobs
    treeFoliage(S, x, baseY - h * 0.68, h * 0.34, h * 0.32, Math.round(x * 13 + h), !!bright);
    treeFoliage(S, x - h * 0.18, baseY - h * 0.56, h * 0.24, h * 0.22, Math.round(x * 7 + h), !!bright);
    treeFoliage(S, x + h * 0.18, baseY - h * 0.55, h * 0.23, h * 0.2, Math.round(x * 5 + h), !!bright);
    treeFoliage(S, x - h * 0.05, baseY - h * 0.88, h * 0.25, h * 0.2, Math.round(x * 11 + h), !!bright);
  }
  function pineTree(S, x, baseY, h, bright) {
    S.rect(x - 1, baseY - h * 0.2, 3, h * 0.2, E.trunkDark); S.rect(x - 1, baseY - h * 0.2, 1, h * 0.2, E.trunkLight);
    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const cy = baseY - h * 0.18 - i * h * 0.145, w = h * 0.29 * (1 - i * 0.13);
      S.poly([[x - w, cy + h * 0.07], [x, cy - h * 0.19], [x + w, cy + h * 0.07], [x + w * 0.35, cy + h * 0.05], [x, cy + h * 0.12], [x - w * 0.35, cy + h * 0.05]], E.foliageOut);
      S.poly([[x - w * 0.86, cy + h * 0.04], [x, cy - h * 0.16], [x + w * 0.8, cy + h * 0.04], [x + w * 0.3, cy + h * 0.02], [x - w * 0.25, cy + h * 0.03]], bright ? E.foliageMid : E.foliageDark);
      S.poly([[x - w * 0.76, cy + h * 0.015], [x, cy - h * 0.155], [x + w * 0.05, cy - h * 0.02], [x - w * 0.25, cy + h * 0.01]], bright ? E.foliage : E.foliageMid);
      S.ellipse(x - w * 0.28, cy - h * 0.055, w * 0.28, h * 0.04, bright ? E.foliageLight : E.foliage);
      S.ellipse(x + w * 0.26, cy + h * 0.02, w * 0.32, h * 0.045, E.foliageOut, 0.5);
      if (bright) S.ellipse(x - w * 0.3, cy - h * 0.07, w * 0.16, h * 0.025, E.foliageHi);
    }
  }
  function bush(S, cx, cy, rx, ry, seed, bloom) {
    treeFoliage(S, cx, cy, rx, ry, seed || 5, true);
    if (bloom) {
      const rnd = rng(seed || 7);
      for (let i = 0; i < Math.round(rx * 0.75); i++) {
        const x = Math.round(cx + (rnd() - 0.5) * rx * 1.5), y = Math.round(cy - ry * 0.2 + (rnd() - 0.5) * ry * 1.1);
        S.set(x, y, rnd() < 0.6 ? E.pinkLight : E.creamFlower); S.set(x + 1, y, E.pink, 0.7); S.set(x, y + 1, E.pinkDark, 0.6);
      }
    }
  }

  function paintHillsAndTrees(S) {
    // rolling far hills just above ground line
    S.poly([[0, 142], [0, 122], [70, 118], [142, 126], [230, 120], [300, 130], [392, 124], [446, 130], [520, 128], [620, 134], [760, 134], [880, 140], [0, 152]], E.foliageDark, 0.85);
    S.poly([[0, 140], [0, 128], [60, 123], [130, 130], [215, 124], [292, 134], [360, 130], [310, 146], [120, 148]], '#3a735b');
    S.poly([[170, 136], [240, 122], [322, 127], [380, 124], [470, 130], [575, 128], [650, 136], [760, 140], [600, 146], [340, 146]], '#39715a', 0.9);
    S.dither(0, 130, 760, 14, E.foliageLight, 0.12, 0.6);
    // tree line on the left & around world tree
    for (const [x, h, bright] of [[10, 34, 0], [30, 28, 0], [54, 32, 0], [80, 26, 0], [118, 22, 0], [160, 26, 0], [196, 20, 0], [238, 26, 0], [276, 22, 0], [318, 28, 0], [355, 22, 0], [392, 26, 0], [432, 24, 0], [464, 28, 1]]) roundTree(S, x + (x % 7), 142 - (x % 5), h, bright);
    for (const [x, h] of [[590, 26], [612, 22], [640, 28], [700, 22], [724, 26], [862, 24], [890, 30], [922, 22], [958, 28], [990, 24], [1022, 28], [1060, 22], [1090, 26]]) roundTree(S, x, 142, h, x > 840);
    // taller trees framing the village
    pineTree(S, 550, 160, 68, 1); roundTree(S, 574, 160, 54, 1);
    pineTree(S, 838, 158, 60, 1); roundTree(S, 856, 158, 48, 1);
    // pines on the tower hill
    pineTree(S, 1178, 158, 54, 0); pineTree(S, 1376, 160, 62, 0); roundTree(S, 1404, 162, 50, 0);
    // distant forest texture near horizon
    const rnd = rng(510);
    for (let i = 0; i < 150; i++) {
      const x = 520 + rnd() * 860, y = 134 + rnd() * 12;
      S.ellipse(x, y, 3 + rnd() * 3, 2 + rnd() * 2, rnd() < 0.4 ? E.foliage : E.foliageDark, 0.8);
    }
  }

  /* ============================= terrain base ============================= */
  const FLOWER_COLS = [E.pink, E.pinkLight, E.creamFlower, E.yellowFlower, E.blueFlower, E.orangeFlower, E.violet];
  function paintGroundBase(S) {
    // upper ground line with slight uneven edge
    for (let x = 0; x < W; x++) {
      const edge = 135 + Math.round(1.8 * Math.sin(x * 0.045) + 1.2 * Math.sin(x * 0.13 + 1.2));
      for (let y = edge; y < H; y++) S.set(x, y, y < 148 ? E.grassFar : (y < 205 ? E.grass : (y < 236 ? E.grassMid : E.grassDark)));
    }
    // gently blended distance bands
    S.dither(0, 136, W, 12, E.grassFarHi, 0.20, 0.75);
    S.dither(0, 148, W, 10, E.grass, 0.30);
    S.dither(0, 198, W, 10, E.grassMid, 0.30);
    S.dither(0, 232, W, 10, E.grassDark, 0.22);
    // broad light / cloud-shadow dapples
    const lights = [[90, 190, 95, 20], [260, 170, 75, 16], [400, 238, 100, 18], [560, 200, 90, 18], [710, 172, 95, 15], [920, 204, 85, 15], [1040, 192, 95, 18], [1180, 180, 85, 17], [1340, 206, 90, 16], [1440, 176, 72, 14]];
    for (const [cx, cy, rx, ry] of lights) ellipseDither(S, cx, cy, rx, ry, E.grassHi, 0.085);
    const shadows = [[20, 240, 120, 18], [300, 258, 125, 14], [640, 244, 110, 14], [860, 195, 70, 14], [1000, 256, 110, 15], [1280, 260, 145, 14]];
    for (const [cx, cy, rx, ry] of shadows) ellipseDither(S, cx, cy, rx, ry, E.grassDark, 0.14);
    // grass tufts texture
    const rnd = rng(20261224);
    for (let i = 0; i < 3400; i++) {
      const x = Math.floor(rnd() * W), y = 138 + Math.floor(Math.pow(rnd(), 0.8) * 132);
      if (y > 266) continue;
      const light = rnd();
      const c = light < 0.30 ? E.grassHi : light < 0.52 ? E.grassSun : light < 0.80 ? E.grassShade : E.grassDeep;
      const h = 1 + Math.floor(rnd() * 3);
      if (rnd() < 0.25) {
        // tiny clover / three-leaf dab
        S.set(x, y, c, 0.65); S.set(x - 1, y + 1, c, 0.55); S.set(x + 1, y + 1, c, 0.55); S.set(x, y + 1, E.grassDeep, 0.45); S.set(x, y + 2, E.grassMid, 0.5);
      } else {
        S.vline(x, y - h, h, c, light < 0.30 ? 0.6 : 0.5);
        if (rnd() < 0.45) S.set(x + (rnd() < 0.5 ? -1 : 1), y - h, c, 0.45);
        if (light < 0.52 && rnd() < 0.3) { S.set(x + 1, y, E.grassSun, 0.55); S.set(x - 1, y - 1, E.grassHi, 0.45); }
      }
    }
    // tiny clover / flower specks in base (more flowers added later around path)
    for (let i = 0; i < 170; i++) {
      const x = Math.floor(rnd() * W), y = 170 + Math.floor(rnd() * 95);
      const c = FLOWER_COLS[Math.floor(rnd() * FLOWER_COLS.length)];
      S.set(x, y, c); S.set(x + 1, y, c, 0.75); if (rnd() < 0.5) S.set(x, y - 1, c, 0.9); S.set(x, y + 1, E.grassDeep, 0.7); if (rnd() < 0.35) S.set(x - 1, y + 1, c, 0.7);
    }
    // some distant bright flower drifts
    for (const [cx, cy, rx, ry] of [[120, 164, 50, 8], [330, 156, 60, 8], [520, 174, 70, 9], [890, 158, 50, 8], [1100, 176, 70, 12], [1380, 168, 60, 10]]) {
      for (let i = 0; i < 44; i++) {
        const x = Math.round(cx + (rnd() - 0.5) * rx * 2), y = Math.round(cy + (rnd() - 0.5) * ry * 2);
        S.set(x, y, rnd() < 0.6 ? E.creamFlower : E.yellowFlower, 0.85); S.set(x + 1, y + 1, E.grassDark, 0.6);
      }
    }
  }

  /* ============================= water ============================= */
  function waterBody(S, poly, lightX, lightY) {
    S.poly(poly, E.stoneDark); // wet bank shadow ring
    // inset by drawing a slightly smaller polygon manually (caller gives exact points) — here fill with waterDeep & bands
    S.poly(poly, E.waterDeep);
  }

  function paintPond(S) {
    const outer = [[22, 248], [32, 240], [52, 237], [80, 235], [106, 238], [130, 243], [146, 250], [153, 261], [155, 272], [16, 272], [18, 257]];
    const inner = [[27, 250], [36, 243], [54, 240], [80, 238], [104, 241], [127, 246], [141, 252], [147, 262], [148, 272], [21, 272], [23, 258]];
    S.poly(outer, '#365d4d'); S.poly(outer, E.stoneShade, 0.55);
    S.poly(inner, E.waterDeep);
    S.poly([[34, 249], [56, 243], [82, 242], [108, 244], [130, 249], [139, 256], [122, 258], [96, 254], [66, 256], [42, 255]], E.water, 0.95);
    S.ellipse(78, 252, 40, 6, E.waterMid, 0.75);
    S.ellipse(70, 246, 24, 3, E.waterLight, 0.55);
    // shoreline reeds / stones
    for (const [x, y, c] of [[24, 246, E.stoneLight], [31, 241, E.stoneWarm], [48, 236, E.grassHi], [63, 234, E.grassLight], [92, 234, E.stoneLight], [112, 238, E.stoneWarm], [137, 245, E.stoneLight], [149, 253, E.stone], [151, 263, E.stoneShade]]) { S.ellipse(x, y, 2, 1.4, c); S.set(x - 1, y - 1, E.stoneHi); }
    // lily pads
    for (const [x, y, r] of [[62, 247, 4.5], [101, 252, 5.2], [123, 257, 3.8], [84, 262, 4.2]]) {
      S.ellipse(x, y, r + 1, r * 0.58 + 0.8, E.grassDeep); S.ellipse(x, y, r, r * 0.58, '#5c9a66'); S.ellipse(x - 1, y - 0.7, r * 0.6, r * 0.32, E.grassHi);
      S.poly([[x, y], [x + r * 0.7, y - r * 0.25], [x + r * 0.55, y + 1]], E.waterDeep);
    }
    // static sparkle dashes
    const dashes = [[46, 248, 8], [86, 244, 7], [120, 251, 6], [74, 256, 5], [132, 263, 6], [58, 264, 4], [104, 266, 5]];
    for (const [x, y, w] of dashes) { S.hline(x, y, w, E.waterLight, 0.65); S.hline(x + 1, y - 1, Math.max(2, w - 4), E.waterHi, 0.7); }
    // cattails / reeds at left bank
    for (const [x, y, h] of [[35, 244, 19], [40, 241, 23], [45, 240, 15], [142, 249, 18], [146, 253, 13]]) {
      S.vline(x, y - h, h, E.grassDark); S.vline(x - 1, y - h + 2, h - 4, E.grass); S.ellipse(x, y - h - 1, 1.6, 3.2, E.woodDark); S.set(x - 1, y - h - 3, E.woodLight);
      S.line(x, y - h * 0.6, x - 4, y - h * 0.8, E.grass, 0.9); S.line(x, y - h * 0.4, x + 4, y - h * 0.6, E.grassDark, 0.9);
    }
  }

  const STREAM = [[884, 160], [888, 178], [895, 198], [898, 222], [901, 245], [899, 272]];
  const STREAM_HW = [4, 6, 9, 13, 20, 30];
  function streamEdges() {
    const L = [], R = [];
    for (let i = 0; i < STREAM.length; i++) { L.push([STREAM[i][0] - STREAM_HW[i], STREAM[i][1]]); R.push([STREAM[i][0] + STREAM_HW[i], STREAM[i][1]]); }
    return { L, R };
  }
  function paintStream(S) {
    const { L, R } = streamEdges();
    const poly = L.concat(R.slice().reverse());
    // outer bank
    S.poly(poly.map(function (p) { return [p[0] + (p[0] < 897 ? -3 : 3), p[1]]; }), '#3f5b4f', 0.85);
    S.poly(poly, E.waterDeep);
    // lighter water ribbons following centre line
    for (let i = 0; i < STREAM.length - 1; i++) {
      const [x0, y0] = STREAM[i], [x1, y1] = STREAM[i + 1];
      const w0 = STREAM_HW[i] * 0.65, w1 = STREAM_HW[i + 1] * 0.65;
      S.poly([[x0 - w0, y0], [x1 - w1, y1], [x1 + w1, y1], [x0 + w0, y0]], E.water, 0.9);
      S.poly([[x0 - w0 * 0.4, y0 + 2], [x1 - w1 * 0.4, y1 + 1], [x1 + w1 * 0.25, y1 + 1], [x0 + w0 * 0.25, y0 + 2]], E.waterMid, 0.8);
    }
    // small cascade where stream emerges from between trees
    S.rect(879, 160, 12, 3, E.waterHi); S.rect(880, 163, 11, 2, E.waterLight); S.vline(883, 164, 8, E.waterLight, 0.8); S.vline(888, 164, 10, E.waterHi, 0.8); S.vline(892, 164, 8, E.waterLight, 0.8);
    for (const [x, y] of [[878, 159], [886, 156], [895, 158], [882, 171], [891, 173], [899, 162]]) { S.set(x, y, E.waterFoam); S.set(x + 1, y, E.waterHi, 0.8); }
    // edge rocks & foam
    const rnd = rng(808);
    for (let i = 0; i < 14; i++) {
      const idx = 1 + (i % 4), side = i % 2 ? 1 : -1;
      const x = STREAM[idx][0] + side * (STREAM_HW[idx] + 2 + rnd() * 4), y = STREAM[idx][1] + (rnd() - 0.5) * 16;
      S.ellipse(x, y, 2.2 + rnd() * 2.5, 1.4 + rnd() * 1.5, E.stoneShade); S.ellipse(x - 1, y - 1, 1.4 + rnd(), 1, E.stoneLight); S.set(x - 1, y - 2, E.stoneHi);
      S.set(x + (side > 0 ? -5 : 5), y + 1, E.waterFoam, 0.65);
    }
    // static sparkle dashes
    for (const [x, y, w] of [[892, 186, 5], [898, 199, 5], [892, 211, 7], [906, 247, 9], [890, 250, 8], [912, 258, 10], [882, 261, 8], [902, 266, 8]]) { S.hline(x, y, w, E.waterLight, 0.7); S.hline(x + 1, y - 1, Math.max(2, w - 3), E.waterHi, 0.75); }
    // stream bank flowers/rocks
    for (const [x, y, c] of [[871, 190, E.stoneWarm], [918, 202, E.stoneLight], [920, 224, E.stone], [872, 215, E.stone], [932, 236, E.stoneLight], [945, 252, E.stoneWarm], [850, 226, E.stone]]) { S.ellipse(x, y, 2.2, 1.5, c); S.set(x - 1, y - 1, E.stoneHi); }
  }

  /* ============================= paths / bridge ============================= */
  function drawPath(S) {
    // cobbled warm road with soft edges, sampled centre line
    const top = [], bot = [], topEdge = [], botEdge = [];
    for (let x = 0; x <= W; x += 8) {
      const cy = pathY(x), wob = 10 + Math.sin(x * 0.09) * 0.9 + Math.sin(x * 0.031 + 0.7) * 1.2;
      top.push([x, cy - wob]); bot.push([x, cy + wob]);
      topEdge.push([x, cy - wob - 2]); botEdge.push([x, cy + wob + 2]);
    }
    S.poly(topEdge.concat(botEdge.reverse()), E.pathDark, 0.85);
    S.poly(top.concat(bot.reverse()), E.path);
    // inner light band & shade
    for (let x = 0; x <= W; x += 6) {
      const cy = pathY(x);
      if ((x / 6 | 0) % 3 === 0) S.hline(x, cy - 3 + Math.sin(x * 0.2), 5, E.pathLight, 0.55);
      if ((x / 6 | 0) % 4 === 1) S.hline(x, cy + 4 + Math.cos(x * 0.17), 6, E.pathShade, 0.55);
      S.set(x + 2, cy - 6 + Math.round(Math.sin(x * 0.31) * 2), E.pathHi, 0.6);
    }
    // pebbles and worn patches
    const rnd = rng(711);
    for (let i = 0; i < 280; i++) {
      const x = Math.floor(rnd() * W), cy = pathY(x), y = Math.round(cy + (rnd() - 0.5) * 16);
      const c = rnd() < 0.3 ? E.pathHi : rnd() < 0.55 ? E.pathShade : E.pathLight;
      S.ellipse(x, y, 1 + rnd() * 1.5, 0.8 + rnd() * 0.8, c, 0.6);
    }
    // edge grass nibbles to break straight edges
    for (let x = 0; x < W; x += 3) {
      if (rnd() < 0.55) { const cy = pathY(x); const yy = Math.round(cy - 11 + rnd() * 3); S.set(x, yy, E.grassMid); S.set(x + 1, yy - 1, E.grass); S.set(x, yy + 1, E.pathDark, 0.6); }
      if (rnd() < 0.55) { const cy = pathY(x); const yy = Math.round(cy + 10 - rnd() * 3); S.set(x, yy, E.grassMid); S.set(x + 1, yy + 1, E.grassDark); S.set(x, yy - 1, E.pathDark, 0.6); }
    }
    // village cobbles (x 566..716)
    paintCobbles(S, 572, 716);
    // flat wide clearing on the star terrace (dais mostly covers)
    paintCobbles(S, 1070, 1112, 0.9);
  }

  function paintCobbles(S, x0, x1, alpha) {
    alpha = alpha == null ? 1 : alpha;
    for (let x = x0; x < x1; x += 9) {
      const cy = pathY(x + 4);
      for (let row = -1; row <= 1; row++) {
        const yy = Math.round(cy + row * 6.4);
        const c = (Math.round(x / 9) + row) % 3 === 0 ? E.pathCobbleSh : (row === 0 ? E.path : E.pathCobble);
        S.rect(x, yy - 2, 8, 5, E.pathDark, 0.45 * alpha);
        S.rect(x + 1, yy - 2, 6, 4, c, alpha);
        S.hline(x + 1, yy - 2, 5, E.pathCobbleHi, 0.8 * alpha);
        S.set(x + 6, yy + 1, E.pathCobbleSh, 0.8 * alpha);
      }
    }
  }

  /* ============================= buildings ============================= */
  function drawCottage(S, x, yTop, w, wallH, roofH, opts) {
    opts = opts || {};
    const wallTop = yTop + roofH - 2, bottom = wallTop + wallH;
    // chimney behind roof
    r(S, x + w * 0.68, yTop - 9, 8, 18, E.stoneDark); r(S, x + w * 0.68, yTop - 9, 5, 18, E.stone); r(S, x + w * 0.68, yTop - 10, 9, 3, E.stoneHi); r(S, x + w * 0.7, yTop - 7, 2, 11, E.stoneLight);
    // walls
    r(S, x, wallTop, w, wallH, E.plasterShade);
    r(S, x + 2, wallTop, w - 6, wallH, E.plaster); r(S, x + 2, wallTop, w - 14, wallH - 2, E.plasterLight, 0.8);
    S.dither(x + 2, wallTop + wallH * 0.55, w - 8, wallH * 0.4, E.plasterShade, 0.35);
    // timber framing
    r(S, x + 2, wallTop + 2, w - 6, 3, E.woodDark); r(S, x + 2, wallTop + 3, w - 6, 1, E.wood);
    for (let xx = x + 4; xx < x + w - 4; xx += 13) r(S, xx, wallTop + 3, 2, wallH - 3, E.woodDark);
    r(S, x + 2, bottom - 4, w - 6, 4, E.stoneShade); r(S, x + 2, bottom - 4, w - 6, 1, E.stoneWarm);
    // gable roof (terracotta)
    S.poly([[x - 5, wallTop + 2], [x + 9, yTop], [x + w - 10, yTop], [x + w + 5, wallTop + 2], [x + w + 3, wallTop + 5], [x - 3, wallTop + 5]], E.roofDark);
    S.poly([[x - 2, wallTop + 1], [x + 11, yTop + 2], [x + w - 12, yTop + 2], [x + w + 1, wallTop + 1]], E.roof);
    S.poly([[x - 1, wallTop], [x + 11, yTop + 1], [x + 26, yTop + 1], [x + 14, wallTop]], E.roofLight);
    S.hline(x + 10, yTop + 2, w - 21, E.roofHi); S.hline(x + 8, yTop + 5, w - 17, E.roofLight, 0.7);
    // roof tile courses
    for (let yy = yTop + 7; yy < wallTop; yy += 4) {
      S.hline(x + 4 + (wallTop - yy) * 0.18, yy, w - 8 - (wallTop - yy) * 0.36, E.roofShade, 0.7);
      for (let xx = x + 8 + ((yy >> 2) & 1) * 3; xx < x + w - 9; xx += 7) S.set(xx, yy + 1, E.roofDark, 0.8);
      S.hline(x + 8, yy + 1, Math.round((w - 24) * 0.35), E.roofHi, 0.6);
    }
    S.rect(x - 4, wallTop + 1, w + 9, 3, E.roofDark); S.rect(x - 2, wallTop + 1, w + 5, 1, E.roofLight);
    // dither roof lower shade
    S.dither(x + w * 0.55, yTop + 7, w * 0.32, roofH - 9, E.roofDark, 0.22, 0.65);
    // door & windows
    const doorX = x + Math.round(w * 0.42), doorW = 9, doorH = 16;
    r(S, doorX - 1, bottom - doorH - 1, doorW + 2, doorH + 1, E.woodDark); r(S, doorX, bottom - doorH, doorW, doorH, E.wood); r(S, doorX + 1, bottom - doorH, 2, doorH - 1, E.woodLight); r(S, doorX + doorW - 3, bottom - doorH + 6, 2, 2, E.goldLight); S.ellipse(doorX + doorW / 2, bottom - doorH - 1, 4, 2.4, E.woodDark); S.ellipse(doorX + doorW / 2, bottom - doorH - 1, 2.8, 1.6, E.wood);
    // windows — warm glow
    for (const wx of [x + 7, x + w - 19]) {
      const wy = wallTop + 12;
      if (wx > doorX - 6 && wx < doorX + doorW + 2) continue;
      r(S, wx - 1, wy - 1, 12, 13, E.woodDark); r(S, wx, wy, 10, 11, '#6a4c3e'); r(S, wx + 1, wy + 1, 8, 9, '#ffd681'); r(S, wx + 1, wy + 1, 8, 3, '#fff0b0'); r(S, wx + 3, wy + 5, 1, 2, '#e2a65c'); r(S, wx + 4, wy + 1, 1, 9, E.woodDark); r(S, wx + 1, wy + 5, 8, 1, E.woodDark);
      r(S, wx + 1, wy + 1, 2, 1, E.creamLight); r(S, wx - 2, wy + 12, 14, 2, E.woodDark); r(S, wx - 1, wy + 13, 12, 1, E.woodLight);
      // flower box
      for (let i = 0; i < 5; i++) { S.set(wx - 1 + i * 2, wy + 11, i % 2 ? E.pink : E.pinkLight); S.set(wx + i * 2, wy + 12, E.foliage); }
    }
    // ivy on a side
    if (opts.ivy !== false) {
      const rnd = rng((opts.seed || 1) + 30);
      for (let i = 0; i < 24; i++) {
        const xx = x + (rnd() < 0.5 ? 3 + rnd() * 10 : w - 4 - rnd() * 9), yy = wallTop + 3 + rnd() * (wallH - 6);
        S.set(xx, yy, rnd() < 0.5 ? E.foliage : E.foliageDark); S.set(xx + 1, yy + 1, E.foliageLight, 0.8);
      }
    }
  }

  function drawWindmill(S) {
    const cx = 770, baseY = 170, topY = 78;
    // main tapered tower (stone + plaster)
    S.poly([[cx - 26, baseY], [cx - 19, topY], [cx + 19, topY], [cx + 26, baseY]], E.stoneShade);
    S.poly([[cx - 23, baseY], [cx - 17, topY], [cx + 16, topY], [cx + 22, baseY]], E.stoneWarm);
    S.poly([[cx - 21, baseY - 4], [cx - 16, topY + 2], [cx - 4, topY + 2], [cx - 7, baseY - 4]], E.plasterLight);
    S.poly([[cx + 8, topY + 2], [cx + 16, topY + 2], [cx + 20, baseY - 4], [cx + 10, baseY - 4]], E.plasterShade, 0.8);
    S.dither(cx - 22, baseY - 36, 46, 30, E.stoneWarmSh, 0.35, 0.65);
    // stone block lines
    for (let yy = topY + 9; yy < baseY; yy += 8) { S.hline(cx - 19 - (yy - topY) * 0.06, yy, 39 + (yy - topY) * 0.12, E.stoneWarmSh, 0.55); for (let xx = cx - 18 + ((yy >> 3) & 1) * 5; xx < cx + 18; xx += 11) S.vline(xx, yy, 5, E.stoneDark, 0.25); }
    // windows & door
    r(S, cx - 4, 104, 8, 12, E.woodDark); r(S, cx - 3, 105, 6, 10, '#56717a'); r(S, cx - 3, 105, 6, 3, E.starLight, 0.8); S.rect(cx - 1, 107, 2, 8, E.woodDark); S.rect(cx - 3, 111, 6, 1, E.woodDark);
    r(S, cx - 5, 134, 10, 14, E.woodDark); r(S, cx - 4, 135, 8, 12, '#3b5664'); r(S, cx - 4, 135, 8, 3, '#7ba3a6', 0.8); r(S, cx - 1, 138, 1, 7, E.woodDark); r(S, cx - 4, 141, 8, 1, E.woodDark); r(S, cx - 3, 137, 2, 2, E.starGold, 0.8);
    r(S, cx - 7, baseY - 17, 14, 17, E.woodDark); r(S, cx - 5, baseY - 15, 10, 15, E.wood); r(S, cx - 4, baseY - 15, 2, 14, E.woodLight); S.ellipse(cx, baseY - 16, 5, 3, E.woodDark); S.ellipse(cx, baseY - 16, 3.4, 2, E.wood); r(S, cx + 2, baseY - 8, 2, 2, E.goldLight);
    r(S, cx - 27, baseY - 3, 54, 4, E.stoneDark); r(S, cx - 25, baseY - 3, 48, 2, E.stoneLight);
    // wooden balcony ring
    r(S, cx - 24, 97, 48, 3, E.woodDark); r(S, cx - 22, 97, 44, 1, E.woodLight);
    for (let bx = cx - 23; bx <= cx + 23; bx += 5) r(S, bx, 94, 1, 6, E.woodDark);
    S.hline(cx - 23, 93, 47, E.woodLight);
    // upper cap roof
    S.poly([[cx - 23, topY + 2], [cx - 11, topY - 17], [cx + 11, topY - 17], [cx + 23, topY + 2], [cx + 25, topY + 5], [cx - 25, topY + 5]], E.roofDark);
    S.poly([[cx - 19, topY], [cx - 10, topY - 15], [cx + 10, topY - 15], [cx + 19, topY], [cx + 21, topY + 2], [cx - 21, topY + 2]], E.roof);
    S.poly([[cx - 15, topY - 2], [cx - 8, topY - 14], [cx + 1, topY - 14], [cx - 4, topY - 2]], E.roofLight);
    S.hline(cx - 17, topY - 2, 23, E.roofHi, 0.8);
    for (let yy = topY - 11; yy < topY; yy += 4) S.hline(cx - 15 + (yy - topY) * -0.6, yy, 30, E.roofShade, 0.7);
    // hub mounted in front of cap
    r(S, cx - 5, topY - 4, 10, 10, E.woodDark); S.ellipse(cx, topY + 1, 4.4, 4.4, E.woodDark); S.ellipse(cx, topY + 1, 3.2, 3.2, E.gold); S.ellipse(cx - 1, topY, 1.5, 1.5, E.goldLight);
    // ivy
    for (let i = 0; i < 22; i++) { const yy = 106 + i * 2.4, xx = cx - 20 + Math.sin(i * 0.8) * 4 + i * 0.25; S.set(xx, yy, i % 2 ? E.foliage : E.foliageDark); S.set(xx + 1, yy + 1, E.foliageLight, 0.8); }
    // stone path to door
    S.poly([[cx - 5, baseY + 4], [cx + 5, baseY + 4], [cx + 9, baseY + 13], [cx - 8, baseY + 13]], E.pathCobbleSh, 0.8); S.hline(cx - 4, baseY + 5, 7, E.pathCobbleHi, 0.8);
  }

  function buildRotorFrames() {
    // 8-frame pixel windmill rotor, hub at (36,36), radius 30, 4 blades. 72x72 canvases.
    const frames = [];
    for (let f = 0; f < 8; f++) {
      const S = new Surface(72, 72), cx = 36, cy = 36, baseA = f * Math.PI / 16; // 11.25 deg per frame; 4-fold symmetry
      for (let b = 0; b < 4; b++) {
        const a = baseA + b * Math.PI / 2;
        const cos = Math.cos(a), sin = Math.sin(a), px = -sin, py = cos;
        const axes = [[8, 1.4], [31, 0.9]];
        function P(d, o) { return [Math.round(cx + cos * d + px * o), Math.round(cy + sin * d + py * o)]; }
        const beam = [P(3, -1.5), P(33, -0.9), P(33, 0.9), P(3, 1.5)];
        S.poly(beam.map(function (p) { return [p[0] + 1, p[1] + 1]; }), E.woodDark);
        S.poly(beam, E.woodLight);
        S.line(P(6, 0)[0], P(6, 0)[1], P(31, 0)[0], P(31, 0)[1], E.woodHi);
        // cloth sail on one side of the beam
        const sail = [P(12, 1), P(32, 1), P(32, 8), P(13, 9)];
        S.poly(sail.map(function (p) { return [p[0] + 1, p[1] + 1]; }), E.woodDark);
        S.poly(sail, f % 2 ? '#f2e3bd' : '#f8edcf');
        const sp = [P(14, 2.5), P(30, 2.5), P(30, 6.4), P(15, 7.2)];
        S.poly(sp, E.plasterShade, 0.7);
        S.line(P(13, 2)[0], P(13, 2)[1], P(13, 8)[0], P(13, 8)[1], E.woodDark);
        S.line(P(16, 6.4)[0], P(16, 6.4)[1], P(30, 5.6)[0], P(30, 5.6)[1], E.wood, 0.85);
        S.line(P(24, 2)[0], P(24, 2)[1], P(24, 7.2)[0], P(24, 7.2)[1], E.wood, 0.8);
        // little cloth patch accent
        S.set(P(25, 4)[0], P(25, 4)[1], E.roofLight, 0.85);
      }
      // hub
      S.ellipse(cx, cy, 5.2, 5.2, E.woodDark); S.ellipse(cx, cy, 4.2, 4.2, E.wood); S.ellipse(cx - 1, cy - 1, 2.4, 2.4, E.gold); S.set(cx - 1, cy - 2, E.goldLight);
      frames.push(S.toCanvas());
    }
    return frames;
  }

  function paintVillage(S) {
    // soft land base under houses and flowers
    ellipseDither(S, 640, 178, 96, 12, E.grassMid, 0.45);
    drawCottage(S, 594, 122, 62, 34, 25, { seed: 2 });
    drawCottage(S, 660, 130, 50, 30, 22, { seed: 4 });
    drawWindmill(S);
    // low stone wall / fence pieces
    for (let x = 556; x < 588; x += 6) { r(S, x, 171, 5, 6, E.stoneShade); r(S, x, 170, 5, 2, E.stoneLight); r(S, x + 1, 173, 2, 2, E.stoneDark); }
    for (let x = 714; x < 746; x += 6) { r(S, x, 170, 5, 6, E.stoneShade); r(S, x, 169, 5, 2, E.stoneLight); }
    for (let x = 720; x <= 770; x += 10) { r(S, x, 181, 2, 14, E.woodDark); r(S, x, 181, 1, 12, E.woodLight); S.ellipse(x + 0.7, 181, 2.4, 1.8, E.wood); }
    S.hline(714, 186, 58, E.wood); S.hline(714, 185, 58, E.woodHi, 0.65); S.hline(714, 193, 58, E.woodDark); S.hline(714, 194, 58, E.wood, 0.7);
    // flower beds & pots by houses
    function flowerBed(S, x, y, w, seed) {
      r(S, x, y, w, 6, E.soilDark); r(S, x + 1, y, w - 2, 4, E.soil); S.dither(x + 1, y + 1, w - 2, 4, E.soilLight, 0.35);
      const rnd = rng(seed || 3);
      for (let i = 0; i < Math.floor(w * 0.8); i++) {
        const fx = x + 3 + Math.floor(rnd() * (w - 6)), fy = y - 1 - Math.floor(rnd() * 5), c = FLOWER_COLS[Math.floor(rnd() * 5)];
        S.vline(fx, fy + 1, 4, E.foliage); S.set(fx - 1, fy, c); S.set(fx, fy, c); S.set(fx + 1, fy, c); S.set(fx, fy - 1, c); S.set(fx, fy + 1, c); S.set(fx, fy, rnd() < 0.5 ? E.yellowFlower : E.creamFlower);
        S.set(fx - 2, fy + 2, E.foliageLight, 0.9); S.set(fx + 2, fy + 3, E.foliageDark, 0.8);
      }
    }
    flowerBed(S, 590, 176, 42, 11); flowerBed(S, 654, 179, 34, 17); flowerBed(S, 705, 177, 38, 23);
    // picket fence left of cottage
    for (let x = 566; x <= 590; x += 8) { r(S, x, 185, 2, 11, E.plasterShade); r(S, x, 184, 2, 2, E.plasterLight); }
    S.hline(564, 189, 28, E.woodLight); S.hline(564, 190, 28, E.woodDark, 0.7);
    // shrubs & flowers around
    bush(S, 578, 195, 11, 8, 31, true); bush(S, 690, 191, 12, 8, 35, true); bush(S, 725, 183, 10, 7, 39, false);
    bush(S, 540, 187, 13, 9, 43, true); bush(S, 808, 181, 14, 9, 45, true);
    // stone bridge over the stream (path crossing)
    drawBridge(S);
  }

  function drawBridge(S) {
    const y0 = 216, y1 = 244, x0 = 828, x1 = 953;
    // shadow / arch underside
    S.rect(x0 + 8, y1 - 2, x1 - x0 - 16, 6, '#2a4d5a', 0.85);
    S.ellipse((x0 + x1) / 2, y1 + 1, 34, 9, '#20485a', 0.9);
    // lower parapet (front, facing viewer)
    r(S, x0, y1 - 4, x1 - x0, 4, E.stoneDark); r(S, x0 + 2, y1 - 4, x1 - x0 - 4, 2, E.stoneLight); r(S, x0 + 2, y1 - 2, x1 - x0 - 4, 1, E.stoneWarmSh);
    for (let x = x0; x < x1; x += 16) { r(S, x, y1 - 7, 5, 7, E.stoneDark); r(S, x, y1 - 7, 5, 2, E.stoneHi); r(S, x + 1, y1 - 4, 2, 3, E.stone); }
    // deck cobble
    for (let x = x0 + 4; x < x1 - 4; x += 8) {
      for (let row = 0; row < 3; row++) {
        const yy = y0 + 2 + row * 5 + ((x / 8 | 0) % 2 ? 2 : 0);
        r(S, x, yy, 7, 4, E.stoneWarmSh, 0.8); r(S, x + 1, yy, 6, 3, row === 0 ? E.stoneLight : E.stoneWarm); S.hline(x + 1, yy, 5, E.stoneHi, 0.8); S.set(x + 6, yy + 2, E.stoneDark, 0.6);
      }
    }
    // upper parapet (back, lighter)
    r(S, x0, y0 - 6, x1 - x0, 5, E.stoneDark); r(S, x0 + 2, y0 - 6, x1 - x0 - 4, 3, E.stoneWarm); r(S, x0 + 2, y0 - 7, x1 - x0 - 4, 1, E.stoneHi); r(S, x0 + 2, y0 - 3, x1 - x0 - 4, 1, E.stoneWarmSh);
    for (let x = x0 + 2; x < x1; x += 16) { r(S, x, y0 - 10, 5, 7, E.stoneDark); r(S, x, y0 - 10, 5, 2, E.stoneHi); r(S, x + 1, y0 - 7, 2, 3, E.stoneWarm); }
    // moss dabs along bridges
    for (const [x, y] of [[838, 241], [846, 242], [855, 242], [930, 239], [937, 238], [832, 211], [840, 211]]) { S.set(x, y, E.foliage); S.set(x + 1, y + 1, E.foliageLight, 0.8); }
  }

  /* ============================= landmarks: arch, dais, sign ============================= */
  function drawDais(S) {
    const cx = 1210, cy = 236, rx = 54, ry = 17;
    S.ellipse(cx, cy + 2, rx + 4, ry + 3, E.stoneDark);
    S.ellipse(cx, cy, rx + 2, ry + 2, E.stoneWarmSh);
    S.ellipse(cx, cy, rx - 1, ry, E.stoneWarm);
    S.ellipse(cx, cy - 1, rx - 8, ry - 4, E.stoneLight);
    S.ellipse(cx, cy, rx - 16, ry - 7, E.stoneWarm);
    S.dither(cx - rx + 6, cy - 2, rx * 2 - 12, ry - 1, E.stoneWarmSh, 0.32, 0.7);
    // ring rim highlight & carvings
    S.ring(cx, cy, rx - 2, ry, 1.2, E.stoneHi, 0.7);
    // star compass inlay: 8 rays + inner star
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2, r1 = (i % 2 ? 0.55 : 0.86);
      pts.push([cx + Math.cos(a) * (rx - 12) * r1, cy + Math.sin(a) * (ry - 4) * r1]);
    }
    for (let i = 0; i < 8; i++) {
      const p = pts[i], q = pts[(i + 5) % 8];
      S.line(Math.round(cx), Math.round(cy), Math.round(p[0]), Math.round(p[1]), i % 2 ? E.starGoldDeep : E.starBlue, 0.9);
    }
    S.line(cx - 28, cy, cx + 28, cy, E.starGold, 0.8); S.line(cx + 28, cy, cx + 18, cy - 3, E.starGold, 0.8); S.line(cx - 28, cy, cx - 18, cy + 3, E.starGold, 0.8);
    for (const [dx, dy, r] of [[0, 0, 3.2], [-20, 3, 2], [22, -3, 2.4], [-6, -5, 1.6], [11, 6, 1.8]]) { S.ellipse(cx + dx, cy + dy, r, r * 0.5, E.starCyan); S.set(cx + dx, cy + dy, E.starLight); }
    // scattered star runes on the ring
    for (const [dx, dy, c] of [[-40, 1, E.starGold], [-30, -7, E.starCyan], [37, 2, E.starGold], [27, 8, E.starCyan], [4, 11, E.starGold], [-10, -10, E.starGold], [45, -3, E.starCyan]]) { S.set(cx + dx, cy + dy, c); S.set(cx + dx - 1, cy + dy, c, 0.7); S.set(cx + dx + 1, cy + dy, c, 0.7); S.set(cx + dx, cy + dy - 1, c, 0.7); S.set(cx + dx, cy + dy + 1, c, 0.45); }
    // moss and cracks
    for (const [x, y] of [[cx - 46, cy + 3], [cx - 45, cy + 4], [cx - 42, cy + 5], [cx + 42, cy - 4], [cx + 44, cy - 3], [cx + 49, cy + 1]]) { S.set(x, y, E.foliage); S.set(x + 1, y + 1, E.foliageLight, 0.8); }
    S.line(cx - 22, cy - 8, cx - 15, cy - 3, E.stoneWarmSh, 0.8); S.line(cx - 15, cy - 3, cx - 19, cy + 1, E.stoneWarmSh, 0.8); S.line(cx + 12, cy + 2, cx + 20, cy + 6, E.stoneWarmSh, 0.8);
    // small star flowers around
    for (const [dx, dy, c] of [[-62, 8, E.blueFlower], [-57, 11, E.creamFlower], [58, 8, E.blueFlower], [63, 12, E.blueFlower], [48, 15, E.creamFlower], [-50, 15, E.violet]]) {
      S.vline(cx + dx, cy + dy - 4, 5, E.foliageDark); S.set(cx + dx - 1, cy + dy - 5, c); S.set(cx + dx, cy + dy - 6, c); S.set(cx + dx + 1, cy + dy - 5, c); S.set(cx + dx, cy + dy - 5, E.creamFlower); S.set(cx + dx, cy + dy - 4, c);
    }
  }

  function drawRuinPillars(S) {
    // weathered star-gate pillars on the terrace right of the dais
    const pillars = [[1296, 196, 16, 40], [1350, 204, 14, 32]];
    for (const [x, top, w, h] of pillars) {
      r(S, x - 3, top + h - 4, w + 6, 4, E.stoneDark); r(S, x - 2, top + h - 4, w + 4, 2, E.stoneLight);
      r(S, x, top, w, h, E.stoneShade); r(S, x + 1, top, w - 5, h - 4, E.stoneLight); r(S, x + w - 7, top, 6, h - 4, E.stoneWarmSh, 0.8);
      r(S, x - 3, top - 3, w + 6, 4, E.stoneWarm); r(S, x - 3, top - 4, w + 6, 1, E.stoneHi); r(S, x - 2, top + 1, w + 4, 1, E.stoneDark, 0.75);
      // fluting lines
      for (let i = 2; i < w - 3; i += 4) S.vline(x + i, top + 4, h - 10, E.stoneWarmSh, 0.45);
      // cracks
      S.line(x + 5, top + 14, x + 8, top + 22, E.stoneDark, 0.7); S.line(x + 8, top + 22, x + 5, top + 29, E.stoneDark, 0.6);
      // glowing rune
      S.set(x + w / 2, top + 12, E.starGold); S.set(x + w / 2 - 1, top + 14, E.starGoldDeep); S.set(x + w / 2 + 1, top + 14, E.starGoldDeep); S.set(x + w / 2, top + 16, E.starGold);
      // ivy
      for (let i = 0; i < 9; i++) { S.set(x + 1 + (i % 3) * 2, top + h - 10 - i * 2, i % 2 ? E.foliage : E.foliageDark); S.set(x + 2 + (i % 2), top + h - 11 - i * 2, E.foliageLight, 0.8); }
      // broken top fragments
      S.set(x + 2, top - 6, E.stoneLight); S.set(x + 3, top - 5, E.stoneWarm); S.set(x + w - 5, top - 6, E.stoneWarmSh);
    }
    // fallen lintel fragment joining left pillar and mid air (broken)
    S.poly([[1290, 190], [1321, 187], [1325, 193], [1292, 198]], E.stoneDark);
    S.poly([[1292, 190], [1320, 188], [1322, 191], [1293, 194]], E.stoneWarm); S.hline(1294, 190, 24, E.stoneHi, 0.8);
    dots(S, [[1299, 192], [1306, 191], [1314, 191]], E.starGold);
    // rubble at the base
    for (const [x, y, w] of [[1280, 234, 9], [1320, 236, 7], [1372, 235, 8]]) { S.ellipse(x, y, w / 2, 2.4, E.stoneDark); S.ellipse(x - 1, y - 1, w / 2 - 1, 1.7, E.stone); S.set(x - 2, y - 2, E.stoneHi); }
  }

  function drawSignpost(S) {
    // wind-chime signpost beside the path in screen 1
    const x = 332, base = pathY(x) - 8;
    S.ellipse(x, base + 1, 8, 2.5, E.grassDeep, 0.6);
    r(S, x - 2, base - 36, 4, 36, E.woodDark); r(S, x - 1, base - 35, 2, 32, E.wood); r(S, x, base - 33, 1, 15, E.woodLight);
    // crossbar
    r(S, x - 17, base - 33, 34, 3, E.woodDark); r(S, x - 16, base - 32, 32, 1, E.woodLight);
    // hanging wind chime — three small brass tubes/bells
    for (const [dx, len, c] of [[-11, 10, E.starGold], [-4, 13, E.starCyan], [4, 9, E.starGold], [11, 12, E.starGoldDeep]]) {
      S.vline(x + dx, base - 30, 4, E.leatherDark); S.rect(x + dx - 1, base - 26, 3, len, E.goldDark); S.rect(x + dx - 1, base - 26, 2, len - 2, c); S.set(x + dx - 1, base - 25, E.starLight); S.set(x + dx, base - 15 - (13 - len), E.starLight, 0.8);
    }
    // wooden signboard with star compass glyph
    r(S, x - 15, base - 28, 30, 15, E.woodDark); r(S, x - 13, base - 26, 26, 11, E.woodLight); r(S, x - 13, base - 26, 26, 2, E.woodHi, 0.8); r(S, x - 13, base - 17, 26, 2, E.woodDark, 0.7);
    // star icon
    dots(S, [[x, base - 24], [x - 1, base - 22], [x, base - 22], [x + 1, base - 22], [x, base - 20]], E.starGold);
    dots(S, [[x, base - 25], [x - 4, base - 22], [x + 4, base - 22], [x - 4, base - 18], [x + 4, base - 18], [x, base - 17]], E.starGoldDeep, 0.8);
    // little ground flowers
    for (const [dx, c] of [[-9, E.pink], [8, E.creamFlower], [12, E.yellowFlower]]) { S.vline(x + dx, base - 3, 4, E.foliageDark); S.set(x + dx, base - 4, c); S.set(x + dx - 1, base - 4, c); S.set(x + dx + 1, base - 4, c); S.set(x + dx, base - 5, c); }
  }

  function drawWaystone(S, x, base) {
    // weathered star-stone beside the meadow path (screen 1)
    S.ellipse(x, base + 1, 11, 3, E.grassDeep, 0.7);
    S.ellipse(x - 6, base - 1, 4, 2.5, E.foliageDark); S.ellipse(x + 6, base - 1, 4.5, 2.5, E.foliage);
    r(S, x - 7, base - 4, 14, 4, E.stoneDark);
    S.poly([[x - 6, base - 3], [x - 5, base - 19], [x - 2, base - 24], [x + 3, base - 24], [x + 6, base - 19], [x + 6, base - 3]], E.stoneShade);
    S.poly([[x - 4, base - 4], [x - 3, base - 19], [x - 1, base - 22], [x + 2, base - 22], [x + 3, base - 19], [x + 3, base - 4]], E.stoneWarm);
    S.poly([[x - 4, base - 4], [x - 3, base - 19], [x - 1, base - 22], [x, base - 22], [x - 1, base - 4]], E.stoneLight);
    S.rect(x + 2, base - 20, 2, 16, E.stoneWarmSh, 0.7);
    // moss
    for (const [dx, dy] of [[-4, -4], [-3, -5], [-2, -4], [4, -7], [3, -8], [4, -8], [-5, -15]]) { S.set(x + dx, base + dy, dy > -6 ? E.foliage : E.foliageLight); }
    // carved star & rune, pale cyan-gold
    dots(S, [[x, base - 15], [x - 1, base - 13], [x, base - 13], [x + 1, base - 13], [x, base - 11]], E.starCyan);
    dots(S, [[x, base - 17], [x - 3, base - 13], [x + 3, base - 13], [x - 2, base - 10], [x + 2, base - 10], [x, base - 9]], E.starGoldDeep);
    S.set(x, base - 13, E.starLight); S.set(x, base - 15, E.starLight);
    // tiny rune dashes below
    S.hline(x - 2, base - 7, 5, E.starBlue, 0.85); S.set(x - 2, base - 6, E.starGold, 0.8); S.set(x + 2, base - 6, E.starGold, 0.8);
    // small ground flowers at its foot
    for (const [dx, c] of [[-11, E.creamFlower], [10, E.pinkLight], [13, E.blueFlower]]) { S.vline(x + dx, base - 3, 4, E.foliageDark); S.set(x + dx, base - 4, c); S.set(x + dx - 1, base - 4, c); S.set(x + dx + 1, base - 4, c); S.set(x + dx, base - 5, E.creamFlower); }
  }

  /* ============================= scattered foreground details ============================= */
  function paintScatteredDetails(S) {
    const rnd = rng(72026);
    function isBlocked(x, y) {
      // pond
      if (x > 14 && x < 160 && y > 231) return true;
      // stream corridor
      if (x > 862 && x < 934 && y > 155) return true;
      // path band
      if (Math.abs(y - pathY(x)) < 13) return true;
      // buildings & terrace
      if (x > 585 && x < 800 && y < 196) return true;
      if (x > 1136 && x < 1438 && y < 162) return true;
      // star dais
      const dnx = (x - 1210) / 62, dny = (y - 236) / 23;
      if (dnx * dnx + dny * dny < 1) return true;
      return false;
    }
    // lush flower clumps beside the path
    const clumps = [[135, 203], [245, 232], [284, 208], [356, 236], [410, 204], [470, 232], [520, 206], [576, 207], [806, 211], [832, 212], [962, 208], [996, 236], [1040, 210], [1080, 236], [1110, 206], [1260, 254], [1306, 212], [1380, 210], [1420, 234]];
    for (const [cx, cy] of clumps) {
      const n = 5 + Math.floor(rnd() * 6);
      for (let i = 0; i < n; i++) {
        const x = Math.round(cx + (rnd() - 0.5) * 28), y = Math.round(cy + (rnd() - 0.5) * 13);
        if (x < 0 || x > W - 2 || y < 140 || y > 266 || isBlocked(x, y)) continue;
        const c = FLOWER_COLS[Math.floor(rnd() * FLOWER_COLS.length)];
        const h = 3 + Math.floor(rnd() * 4);
        S.vline(x, y - h, h + 1, rnd() < 0.5 ? E.grassDark : E.grassMid); S.set(x - 1, y - h, E.grassLight, 0.8); S.set(x + 1, y - h + 1, E.grass);
        S.set(x - 1, y - h - 1, c); S.set(x, y - h - 2, c); S.set(x + 1, y - h - 1, c); S.set(x, y - h - 1, rnd() < 0.5 ? E.yellowFlower : E.creamFlower); S.set(x, y - h, c);
        if (rnd() < 0.5) { S.set(x + 2, y - h - 2, c, 0.9); S.set(x + 1, y - h - 3, c, 0.9); }
      }
    }
    // grass tufts clusters (non-flowering)
    const tufts = [[60, 212], [196, 195], [268, 244], [380, 252], [442, 242], [540, 244], [592, 250], [730, 246], [794, 250], [960, 246], [1010, 210], [1116, 248], [1152, 214], [1250, 206], [1378, 250], [1428, 206]];
    for (const [cx, cy] of tufts) {
      for (let i = 0; i < 10; i++) {
        const x = Math.round(cx + (rnd() - 0.5) * 26), y = Math.round(cy + (rnd() - 0.5) * 12);
        if (x < 1 || x > W - 2 || isBlocked(x, y)) continue;
        const h = 2 + Math.floor(rnd() * 4), c = rnd() < 0.4 ? E.grassHi : rnd() < 0.75 ? E.grass : E.grassDark;
        S.vline(x, y - h, h + 1, c, 0.85); S.set(x - 1, y - h + 1, c, 0.7); S.set(x + 1, y - h, c, 0.7);
      }
    }
    // bushes along edges
    for (const [cx, cy, rx, ry, seed, bloom] of [[193, 232, 13, 8, 51, 1], [384, 240, 15, 9, 53, 1], [512, 213, 12, 8, 55, 0], [556, 236, 10, 6, 57, 1], [821, 205, 10, 6, 59, 1], [1044, 220, 13, 8, 61, 1], [1096, 248, 12, 7, 63, 0], [1232, 258, 14, 8, 65, 1], [1304, 248, 13, 8, 67, 1], [1396, 224, 13, 8, 69, 0], [28, 213, 16, 10, 71, 0]]) bush(S, cx, cy, rx, ry, seed, !!bloom);
    // star flowers in the final terrace
    const rs = rng(4242);
    for (let i = 0; i < 34; i++) {
      const x = 984 + Math.floor(rs() * 448), y = 166 + Math.floor(rs() * 92);
      if (isBlocked(x, y)) continue;
      const star = rs() < 0.45;
      if (star) {
        const c = rs() < 0.6 ? E.blueFlower : E.violet;
        S.vline(x, y - 4, 4, E.foliageDark); S.set(x - 2, y - 5, c); S.set(x + 2, y - 5, c); S.set(x, y - 7, c); S.set(x, y - 3, c); S.set(x, y - 5, E.creamFlower); S.set(x - 1, y - 5, E.starLight);
      } else {
        const c = rs() < 0.5 ? E.creamFlower : E.blueFlower;
        S.vline(x, y - 3, 4, E.grassDark); S.set(x - 1, y - 4, c); S.set(x + 1, y - 4, c); S.set(x, y - 5, c); S.set(x, y - 4, E.yellowFlower);
      }
    }
    // ---- richer meadow belts: scattered tiny flowers, grass-lamb tails and pebbles ----
    const rb = rng(17638);
    const belts = [[118, 180, 78, 13], [256, 190, 60, 10], [408, 180, 55, 12], [528, 190, 42, 9], [852, 197, 52, 9], [978, 188, 62, 12], [1104, 188, 84, 13], [1286, 202, 82, 15], [1408, 184, 42, 13], [72, 222, 46, 8], [470, 202, 46, 8], [1000, 206, 52, 8], [1424, 232, 24, 10]];
    for (const [cx, cy, rx, ry] of belts) {
      const count = Math.round(rx * ry * 0.13 + 22);
      for (let i = 0; i < count; i++) {
        const x = Math.round(cx + (rb() - 0.5) * rx * 2), y = Math.round(cy + (rb() - 0.5) * ry * 2);
        if (x < 3 || x > W - 4 || y < 150 || y > 262 || isBlocked(x, y)) continue;
        const kind = rb();
        const c = FLOWER_COLS[Math.floor(rb() * FLOWER_COLS.length)];
        if (kind < 0.42) {
          const h = 2 + Math.floor(rb() * 4);
          S.vline(x, y - h, h + 1, rb() < 0.5 ? E.grassDark : E.grassMid);
          S.set(x - 1, y - h - 1, c); S.set(x, y - h - 2, c); S.set(x + 1, y - h - 1, c); S.set(x, y - h, c, 0.9); S.set(x, y - h - 1, rb() < 0.5 ? E.yellowFlower : E.creamFlower);
          if (rb() < 0.35) { S.set(x - 2, y - h, E.grassLight, 0.8); S.set(x + 2, y - h + 1, E.grass, 0.8); }
        } else if (kind < 0.82) {
          const h = 2 + Math.floor(rb() * 3);
          const gc = rb() < 0.3 ? E.grassHi : rb() < 0.65 ? E.grass : E.grassShade;
          S.vline(x, y - h, h + 1, gc, 0.9); S.set(x - 1, y - h + 1, gc, 0.7); S.set(x + 1, y - h, gc, 0.7); S.set(x, y + 1, E.grassDeep, 0.5);
        } else {
          // pebble with a sun-lit top pixel
          S.ellipse(x, y, 1.6 + rb() * 1.4, 1.1 + rb() * 0.7, rb() < 0.5 ? E.stoneWarm : E.stoneLight, 0.9); S.set(x - 1, y - 1, E.stoneHi); S.set(x + 1, y + 1, E.stoneShade, 0.7);
        }
      }
    }
    // warm golden-white wildflower clumps around the meadow (bigger accents)
    for (const [cx, cy, n, col] of [[152, 192, 9, E.creamFlower], [310, 170, 7, E.creamFlower], [352, 250, 8, E.creamFlower], [520, 206, 6, E.creamFlower], [812, 220, 8, E.creamFlower], [1046, 174, 8, E.blueFlower], [1178, 208, 9, E.blueFlower], [1362, 200, 9, E.blueFlower]]) {
      for (let i = 0; i < n; i++) {
        const x = Math.round(cx + (rb() - 0.5) * 26), y = Math.round(cy + (rb() - 0.5) * 12);
        if (isBlocked(x, y) || y > 258) continue;
        const h = 4 + Math.floor(rb() * 3);
        S.vline(x, y - h, h + 1, E.grassDark); S.set(x - 1, y - h + 1, E.grass); S.set(x + 1, y - h + 2, E.grassLight);
        S.set(x - 1, y - h - 1, col); S.set(x + 1, y - h - 1, col); S.set(x, y - h - 2, col); S.set(x, y - h, col); S.set(x, y - h - 1, i % 3 === 0 ? E.starGold : E.creamFlower); S.set(x - 2, y - h, col, 0.85); S.set(x + 2, y - h, col, 0.85);
      }
    }
    // star-stone waypoint in screen 1
    drawWaystone(S, 188, 208);
    // foreground bottom foliage framing corners
    for (const [cx, cy, rx, ry, seed] of [[20, 264, 44, 10, 81], [118, 268, 32, 8, 83], [328, 268, 36, 7, 85], [700, 268, 32, 7, 87], [1000, 268, 30, 7, 89], [1424, 264, 40, 9, 91]]) bush(S, cx, cy, rx, ry, seed, cx > 900 || cx < 130);
    // extra flowers in foreground
    for (const [x, y, c] of [[14, 252, E.pink], [26, 259, E.creamFlower], [8, 262, E.yellowFlower], [312, 260, E.yellowFlower], [344, 263, E.pinkLight], [702, 258, E.pink], [996, 260, E.blueFlower], [1018, 255, E.creamFlower], [1410, 250, E.pinkLight], [1430, 243, E.creamFlower], [1394, 255, E.blueFlower]]) {
      S.vline(x, y - 5, 6, E.grassDark); S.set(x, y - 7, c); S.set(x - 2, y - 6, c); S.set(x + 2, y - 6, c); S.set(x - 1, y - 8, c); S.set(x + 1, y - 8, c); S.set(x, y - 8, E.creamFlower); S.set(x, y - 6, E.yellowFlower);
    }
  }

  /* ============================= overlay sprites for runtime ============================= */
  function buildTallGrassSprites() {
    // a 3-frame swaying tall-grass patch sprite (grass blades + a few seed heads), 40x26
    const frames = [];
    for (let f = 0; f < 3; f++) {
      const S = new Surface(42, 28), rnd = rng(311 + f);
      for (let i = 0; i < 16; i++) {
        const x = 3 + Math.floor(i * 2.3 + rnd() * 2), h = 10 + Math.floor(rnd() * 12);
        const sway = [-2, 0, 2][f] * (0.5 + rnd() * 0.5) + (rnd() - 0.5) * 2;
        const c = i % 4 === 0 ? E.grassHi : i % 3 === 0 ? E.grassDark : i % 2 ? E.grass : E.grassMid;
        S.line(x, 27, x + sway * 0.4, 27 - h * 0.55, c, 1, 1); S.line(x + sway * 0.4, 27 - h * 0.55, x + sway, 27 - h, c, 1, 1);
        S.set(x + sway, 27 - h - 1, i % 5 === 0 ? E.yellowFlower : E.grassHi); S.set(x + sway * 0.5 - 1, 27 - h * 0.5, E.grassLight, 0.8);
      }
      // tiny flowers in the patch
      for (let i = 0; i < 3; i++) { const x = 7 + i * 11 + f, y = 14 - (i % 2) * 4; S.set(x, y, i === 0 ? E.creamFlower : E.pinkLight); S.set(x + 1, y, E.pink, 0.7); S.set(x, y - 1, E.yellowFlower); S.vline(x, y + 1, 7, E.grassDark); }
      frames.push(S.toCanvas());
    }
    return frames;
  }
  function buildFlowerSwaySprites() {
    // 3-frame swaying flower cluster 24x20 (blue/cream foreground flowers)
    const frames = [];
    for (let f = 0; f < 3; f++) {
      const S = new Surface(24, 22), shift = [-1, 0, 1][f];
      for (const [x, h, c] of [[6, 12, E.blueFlower], [12, 15, E.creamFlower], [18, 10, E.violet]]) {
        const tx = x + shift * (h > 13 ? 2 : 1);
        S.line(x, 21, x, 21 - h * 0.5, E.grassDark); S.line(x, 21 - h * 0.5, tx, 21 - h, E.grass);
        S.set(tx, 21 - h - 2, c); S.set(tx - 2, 21 - h - 1, c); S.set(tx + 2, 21 - h - 1, c); S.set(tx, 21 - h + 2, c); S.set(tx, 21 - h, E.yellowFlower); S.set(tx - 1, 21 - h - 1, c); S.set(tx + 1, 21 - h - 1, c);
        S.set(x + 3, 21 - Math.floor(h * 0.4), E.grassLight); S.set(x - 3, 21 - Math.floor(h * 0.3), E.grass); S.set(tx, 21 - h - 1, E.creamFlower);
      }
      frames.push(S.toCanvas());
    }
    return frames;
  }
  function buildButterflySprites() {
    // 2-frame tiny butterflies (3 colour variants) 7x6
    const variants = [[E.creamFlower, E.yellowFlower], [E.pinkLight, E.pink], [E.blueFlower, E.starLight]];
    return variants.map(function (c) {
      const up = new Surface(7, 6), dn = new Surface(7, 6);
      up.set(3, 2, E.out); up.set(3, 3, E.out); up.set(2, 1, c[0]); up.set(1, 2, c[0]); up.set(4, 1, c[0]); up.set(5, 2, c[0]); up.set(2, 2, c[1]); up.set(4, 2, c[1]);
      dn.set(3, 2, E.out); dn.set(3, 3, E.out); dn.set(2, 3, c[0]); dn.set(1, 4, c[0]); dn.set(4, 3, c[0]); dn.set(5, 4, c[0]); dn.set(2, 2, c[1]); dn.set(4, 2, c[1]);
      return [up.toCanvas(), dn.toCanvas()];
    });
  }

  function build() {
    const S = new Surface(W, H);
    paintSky(S); drawSun(S); paintClouds(S); paintMountains(S); drawWorldTree(S); drawStarTower(S); paintHillsAndTrees(S); paintGroundBase(S);
    paintPond(S); paintStream(S); drawPath(S);
    drawDais(S); drawRuinPillars(S);
    paintVillage(S);
    drawSignpost(S);
    paintScatteredDetails(S);
    // bottom vignette-like foreground depth band
    S.dither(0, 262, W, 8, E.grassDeep, 0.45, 0.55);
    const baseCanvas = S.toCanvas();
    return {
      baseCanvas, baseSurface: S, pathY,
      rotor: buildRotorFrames(), rotorHub: [770, 82], rotorOrigin: [36, 36],
      grassSprites: buildTallGrassSprites(), flowerSprites: buildFlowerSwaySprites(), butterflies: buildButterflySprites(),
      regionNames: [
        { x: 0, name: '晨露花径', sub: '露水还挂在花瓣上，风铃雀在前面等你' },
        { x: 480, name: '风车镇入口', sub: '风车转呀转，石桥下的溪水叮咚作响' },
        { x: 960, name: '星塔远眺', sub: '古老的星辉在石台上醒来' }
      ],
      effects: {
        petals: 20, fireflies: 20,
        starMotes: [[1218, 58], [1360, 36], [1398, 70], [1224, 27], [1210, 236], [1186, 228], [1236, 232], [188, 194], [332, 188]],
        windmillHub: [770, 82], tallGrass: [[160, 246, 0], [286, 239, 0], [402, 245, 0], [512, 236, 0], [590, 205, 0], [812, 236, 0], [1000, 241, 0], [1058, 253, 0], [1110, 218, 0], [1150, 242, 0], [1248, 260, 0], [1320, 250, 0], [1386, 235, 0]],
        flowerPatches: [[64, 233], [230, 236], [306, 238], [360, 240], [470, 245], [820, 242], [986, 246], [1084, 257], [1276, 258], [1360, 252], [1418, 224]],
        butterflies: [[356, 182, 0.7, 0], [248, 206, 0.5, 1], [1044, 196, 0.6, 2], [1228, 186, 0.5, 0], [886, 176, 0.7, 2]],
        pond: { cx: 85, cy: 252, rx: 62, ry: 18 },
        stream: [[884, 160], [888, 178], [895, 198], [898, 222], [901, 245], [899, 272]],
        waterfall: [886, 165],
        towerGlow: [1278, 72],
        treeGlow: [530, 32],
        signpost: [332, pathY(332) - 40],
        dais: [1210, 236]
      }
    };
  }

  global.PixelWorld = { build, pathY, E, W, H, VIEW_W, VIEW_H };
})(window);
