/* Open-world map generator for 《萱萱的星灵世界》 (M2 redesign).
 * Generates a 1600×960 (50×30 tiles of 32px) top-down code-pixel map + the matching collision grid in one pass so the
 * art and physics never drift apart. Regions: 晨风镇 (town with home / shop / clinic exteriors), 绒绒原野 (meadow),
 * 星露林 (forest), 镜月湖 (lake); free-roaming paths connect them. No AI images. */
(function (global) {
  'use strict';
  const { Surface, rng, drawPixelText } = global.PixelCore;
  const T = 32, COLS = 50, ROWS = 30, W = 1600, H = 960;
  const TOWN = { x: 1050, y: 632, w: 498, h: 286 };
  const BUILDINGS = [
    { id: 'home', name: '我们的家', x: 1080, y: 644, w: 120, h: 132, doorX: 1140, doorY: 816, wall: '#f3e0bb', roof: '#c9654f', roofDark: '#9e493a', roofLight: '#ec8d6e', door: '#2a919b', trim: '#7a5235' },
    { id: 'shop', name: '星芽杂货铺', x: 1250, y: 664, w: 102, h: 112, doorX: 1301, doorY: 816, wall: '#f5e6c4', roof: '#3c8f95', roofDark: '#25636e', roofLight: '#75c7be', door: '#a55d39', trim: '#725033' },
    { id: 'clinic', name: '晨风小医馆', x: 1388, y: 664, w: 102, h: 112, doorX: 1437, doorY: 816, wall: '#eef5e9', roof: '#5f8fa8', roofDark: '#3c637e', roofLight: '#a5d1de', door: '#4a9174', trim: '#486b75' }
  ];
  const LAKE = { x: 258, y: 232, rx: 174, ry: 122 };
  const PATHS = [
    [[1049, 808], [1010, 808], [960, 798], [890, 782], [820, 776], [750, 786], [670, 802], [580, 806], [490, 792], [410, 802], [330, 798], [230, 780], [130, 758]],
    [[410, 802], [382, 730], [356, 642], [326, 566], [294, 492], [266, 430], [244, 394]],
    [[1232, 640], [1232, 604], [1244, 558], [1270, 512], [1306, 462], [1322, 408], [1300, 356], [1252, 316], [1190, 280], [1136, 232], [1092, 176]],
    [[670, 802], [676, 742], [712, 684], [770, 628], [840, 574], [918, 526], [1000, 482], [1076, 430], [1130, 380], [1182, 340], [1252, 316]]
  ];
  const FOREST_CLEARINGS = [
    { x: 1290, y: 286, rx: 122, ry: 82 }, { x: 1080, y: 222, rx: 106, ry: 70 }, { x: 1392, y: 468, rx: 108, ry: 68 },
    { x: 958, y: 440, rx: 112, ry: 64 }, { x: 840, y: 192, rx: 92, ry: 62 }, { x: 1488, y: 178, rx: 68, ry: 82 }
  ];
  const MEADOW_COPSES = [
    { x: 132, y: 556, rx: 70, ry: 94 }, { x: 930, y: 912, rx: 110, ry: 36 }, { x: 598, y: 468, rx: 86, ry: 56 },
    { x: 808, y: 668, rx: 52, ry: 38 }, { x: 1060, y: 520, rx: 70, ry: 55 }, { x: 482, y: 646, rx: 42, ry: 44 }
  ];
  const FLOWER_COLORS = [['#ffd66d', '#fff1ad'], ['#ff9db5', '#ffd3dc'], ['#c5a6ff', '#ece0ff'], ['#fff7eb', '#ffffff'], ['#8de2dd', '#d6fffb']];

  function makeBlocked() { return Array.from({ length: ROWS }, () => new Uint8Array(COLS)); }
  function blockRect(grid, x0, y0, x1, y1) {
    const tx0 = Math.max(0, Math.floor(x0 / T)), tx1 = Math.min(COLS - 1, Math.floor((x1 - 1) / T));
    const ty0 = Math.max(0, Math.floor(y0 / T)), ty1 = Math.min(ROWS - 1, Math.floor((y1 - 1) / T));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) grid[ty][tx] = 1;
  }
  function blockCircle(grid, cx, cy, r) {
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const x = tx * T + T / 2, y = ty * T + T / 2; if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) grid[ty][tx] = 1;
    }
  }
  function inLake(x, y, scale) { const nx = (x - LAKE.x) / (LAKE.rx * (scale || 1)), ny = (y - LAKE.y) / (LAKE.ry * (scale || 1)); return nx * nx + ny * ny <= 1; }
  function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (ax + dx * t), py - (ay + dy * t)); }
  function pathDist(x, y) { let d = Infinity; for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, distSeg(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])); return d; }
  function inEllipse(x, y, e) { return ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 <= 1; }
  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function townDist(x, y) { return Math.max(0, Math.max(TOWN.x - x, x - (TOWN.x + TOWN.w), TOWN.y - y, y - (TOWN.y + TOWN.h))); }

  // ---------------------------- terrain ----------------------------
  function paintTerrain(S, seed) {
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 2246822519) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const x = tx * T, y = ty * T, cx = x + 16, cy = y + 16; const h = hash(tx, ty), h2 = hash(tx + 91, ty + 17);
      // forest floor influence with soft hand-painted transitions
      let forest = 0;
      if (tx >= 19 && ty <= 19) { forest = Math.min(1, (tx - 18) / 4, (20 - ty) / 3); }
      if (tx > 42 && ty > 19) forest = Math.min(1, (tx - 42) / 3);
      if (ty < 2 || tx < 1 || tx > 48 || ty > 28) forest = Math.max(forest, 0.8);
      const meadowCols = ['#6fa45c', '#74aa60', '#6ca159', '#79ae63', '#70a85d'];
      const forestCols = ['#4a7a60', '#507f66', '#456f5a', '#56886b', '#3f6b58'];
      const mc = meadowCols[Math.floor(h * meadowCols.length)], fc = forestCols[Math.floor(h2 * forestCols.length)];
      S.rect(x, y, T, T, forest > 0.55 ? fc : (forest > 0.25 && h2 > 0.45 ? fc : mc));
      // grass texture: tiny blades & light/dark pixels
      for (let i = 0; i < 5; i++) {
        const gx = x + Math.floor(hash(tx * 17 + i, ty * 7 + 3) * 30), gy = y + 3 + Math.floor(hash(tx * 3 + i * 5, ty * 19 + 1) * 27);
        const dark = forest > 0.55 ? '#3c6657' : '#5b8f52'; S.set(gx, gy, dark, 0.55); S.set(gx + 1, gy - 1, forest > 0.55 ? '#5e9480' : '#8bc074', 0.7);
      }
      if (h > 0.86 && forest < 0.45 && !inLake(cx, cy, 1.12)) { S.set(x + 8 + Math.floor(h2 * 16), y + 8 + Math.floor(h * 15), h2 > 0.5 ? '#d3e7aa' : '#a3cd83', 0.8); }
      // sandy ring around lake
      const lakeOuter = inLake(cx, cy, 1.18), lakeInner = inLake(cx, cy, 0.98);
      if (lakeOuter && !lakeInner) { S.rect(x, y, T, T, h > 0.5 ? '#dfcc9d' : '#d4be8e'); for (let i = 0; i < 3; i++) S.set(x + Math.floor(hash(tx + i, ty) * 30), y + Math.floor(hash(tx, ty + i) * 30), '#bca77b', 0.65); }
    }
  }

  function paintLake(S, seed) {
    const R = rng(seed + 7);
    // layered shore & water
    S.ellipse(LAKE.x, LAKE.y, LAKE.rx * 1.12, LAKE.ry * 1.12, '#c9b98f');
    S.ellipse(LAKE.x, LAKE.y, LAKE.rx * 1.035, LAKE.ry * 1.035, '#eddbab');
    S.ellipse(LAKE.x, LAKE.y - 2, LAKE.rx, LAKE.ry, '#2f7c94');
    S.ellipse(LAKE.x, LAKE.y - 3, LAKE.rx - 6, LAKE.ry - 6, '#3c95a7');
    S.ellipse(LAKE.x - 14, LAKE.y - 12, LAKE.rx - 26, LAKE.ry - 24, '#55b1b9');
    S.ellipse(LAKE.x - 34, LAKE.y - 24, LAKE.rx - 64, LAKE.ry - 52, '#75c8c6', 0.75);
    S.ellipse(LAKE.x - 48, LAKE.y - 34, LAKE.rx - 102, LAKE.ry - 76, '#a4e3d8', 0.55);
    // water shimmer bands
    for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.82; const x = LAKE.x + Math.cos(a) * LAKE.rx * rr, y = LAKE.y + Math.sin(a) * LAKE.ry * rr; const w = 8 + Math.floor(R() * 18); S.hline(Math.round(x - w / 2), Math.round(y), w, i % 3 === 0 ? '#b9f1e7' : '#7cd5d0', i % 3 === 0 ? 0.65 : 0.5); S.set(Math.round(x - w / 2 - 3), Math.round(y + 1), '#4ca8b3', 0.7); }
    // lily pads & lotus flowers
    [[150, 208, 9], [184, 264, 7], [318, 198, 10], [352, 284, 8], [238, 308, 6], [118, 278, 7], [386, 242, 6]].forEach(([x, y, r], i) => {
      S.ellipse(x, y, r + 1, r * 0.62 + 1, '#1c5a6e'); S.ellipse(x, y, r, r * 0.6, i % 2 ? '#4e9b70' : '#66b27b'); S.poly([[x + r - 2, y], [x + r + 3, y - 2], [x + r + 3, y + 2]], '#3c95a7');
      S.ellipse(x - 2, y - 1, r * 0.45, r * 0.26, '#9bd58b', 0.75);
      if (i % 2 === 0) { S.ellipse(x - 1, y - 3, 2.2, 2.0, '#ffd6e1'); S.ellipse(x - 3.2, y - 2.4, 1.7, 1.5, '#ff9fb8'); S.ellipse(x + 1.4, y - 2.6, 1.7, 1.5, '#ffb6c9'); S.set(x - 1, y - 3, '#fff1ad'); }
    });
    // small reeds & rocks along shoreline
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + 0.09; if (i > 5 && i < 10) continue; const x = LAKE.x + Math.cos(a) * LAKE.rx * 1.06, y = LAKE.y + Math.sin(a) * LAKE.ry * 1.06; if (x < 50 || x > 520) continue; const h = 7 + (i % 4) * 2; S.line(x, y, x - 2, y - h, '#3d6b58'); S.line(x + 2, y, x + 3, y - h + 2, '#4b8267'); S.ellipse(x - 2, y - h, 1.7, 3.0, '#9a6d45'); if (i % 3 === 0) S.ellipse(x + 3, y - h + 1, 1.5, 2.7, '#b48355'); }
    // floating sparkles
    for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.72; const x = Math.round(LAKE.x + Math.cos(a) * LAKE.rx * rr), y = Math.round(LAKE.y + Math.sin(a) * LAKE.ry * rr); S.set(x, y, '#e5fff9', 0.55); }
  }

  function paintTown(S, seed) {
    // cobbled town floor
    for (let ty = Math.floor(TOWN.y / T); ty <= Math.floor((TOWN.y + TOWN.h - 1) / T); ty++) for (let tx = Math.floor(TOWN.x / T); tx <= Math.floor((TOWN.x + TOWN.w - 1) / T); tx++) {
      const x = tx * T, y = ty * T, inx = Math.max(x, TOWN.x), iny = Math.max(y, TOWN.y), inw = Math.min(x + T, TOWN.x + TOWN.w) - inx, inh = Math.min(y + T, TOWN.y + TOWN.h) - iny; if (inw <= 0 || inh <= 0) continue;
      S.rect(inx, iny, inw, inh, (tx + ty) % 2 === 0 ? '#cdbfa3' : '#c4b596');
      for (let j = 0; j < inh / 16; j++) for (let i = 0; i < inw / 16; i++) { const bx = inx + i * 16, by = iny + j * 16; if (bx >= x && by >= y) { S.hline(bx, by, Math.min(16, inw - i * 16), '#9f917b', 0.55); S.vline(bx, by, Math.min(16, inh - j * 16), '#9f917b', 0.4); } }
      S.set(x + 5 + (hashInt(tx, ty) % 18), y + 8 + (hashInt(ty, tx) % 16), '#e2d6bf', 0.7); S.set(x + 12 + (hashInt(tx + 3, ty) % 12), y + 3 + (hashInt(ty + 2, tx) % 22), '#b2a38a', 0.65);
    }
    // plaza star mosaic (walkable)
    const cx = 1236, cy = 866;
    S.ellipse(cx, cy, 76, 42, '#b7aa90', 0.7); S.ellipse(cx, cy, 70, 37, '#d3c6a9'); S.ellipse(cx, cy, 58, 30, '#c5b699', 0.9);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, a2 = a + Math.PI / 8; S.poly([[cx + Math.cos(a2) * 20, cy + Math.sin(a2) * 11], [cx + Math.cos(a) * 60, cy + Math.sin(a) * 31], [cx + Math.cos(a + Math.PI / 4 - 0.3) * 21, cy + Math.sin(a + Math.PI / 4 - 0.3) * 11]], i % 2 ? '#bfae8e' : '#e0d4b7', 0.9); }
    S.ellipse(cx, cy, 20, 11, '#9b8c75'); S.ellipse(cx, cy, 17, 9, '#e7dfc8'); S.ellipse(cx, cy, 10, 5.5, '#2f8e98'); S.ellipse(cx, cy, 6, 3.2, '#80ddd3'); star8(S, cx, cy, 5.2, '#ffe28a');
    // doorstep paths & walkway to buildings
    BUILDINGS.forEach((b, i) => { const y0 = b.y + b.h; for (let k = 0; k < 3; k++) { const yy = y0 + 4 + k * 9; S.rect(b.doorX - 18 + k * 2, yy, 36 - k * 4, 7, k % 2 ? '#c5b596' : '#b6a689'); S.hline(b.doorX - 16 + k * 2, yy, 32 - k * 4, '#e5dbc5', 0.65); } // flower beds flanking facade
      for (let k = 0; k < 5; k++) { const fx = b.x + 8 + k * 10; if (Math.abs(fx - b.doorX) > 16) flower(S, fx, y0 + 1 + (k % 2) * 2, seed + i * 9 + k, 0.9); } });
    // plaza planters & benches/lamp posts (visual + collision for planters)
    const planters = [[1092, 862], [1378, 862], [1178, 906], [1378, 906]];
    planters.forEach(([x, y], i) => { S.ellipse(x, y + 3, 20, 8, '#7b6852', 0.45); S.rect(x - 16, y - 5, 32, 12, '#7a5d40'); S.rect(x - 14, y - 4, 28, 8, '#9b7a54'); S.rect(x - 12, y - 3, 24, 4, '#5d4430'); flower(S, x - 8, y - 5, seed + i * 3 + 1, 1.15); flower(S, x + 3, y - 5, seed + i * 3 + 2, 1.2); flower(S, x + 11, y - 4, seed + i * 3 + 3, 1.0); });
  }
  function hashInt(a, b) { let h = (a * 928371 + b * 192837) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; }

  function star8(S, cx, cy, r, color, alpha) { S.poly([[cx, cy - r * 1.7], [cx + r * 0.45, cy - r * 0.45], [cx + r * 1.7, cy], [cx + r * 0.45, cy + r * 0.45], [cx, cy + r * 1.7], [cx - r * 0.45, cy + r * 0.45], [cx - r * 1.7, cy], [cx - r * 0.45, cy - r * 0.45]], color, alpha); }

  // ---------------------------- decorative & object art ----------------------------
  function flower(S, x, y, seed, size) {
    const R = rng(seed | 0); const pal = FLOWER_COLORS[Math.floor(R() * FLOWER_COLORS.length)]; const s = size || 1;
    S.line(x, y + 4 * s, x, y + 1, '#3f7d56'); S.set(Math.round(x + 1.5 * s), Math.round(y + 3 * s), '#62a66e');
    const r = 2.1 * s; S.ellipse(x - r, y - r * 0.3, r, r * 0.85, pal[0]); S.ellipse(x + r, y - r * 0.3, r, r * 0.85, pal[0]); S.ellipse(x, y - r * 1.1, r * 0.9, r, pal[0]); S.ellipse(x - r * 0.8, y + r * 0.5, r * 0.85, r * 0.7, pal[0]); S.ellipse(x + r * 0.8, y + r * 0.5, r * 0.85, r * 0.7, pal[0]);
    S.ellipse(x, y - r * 0.3, r * 0.72, r * 0.65, pal[1]); S.set(Math.round(x), Math.round(y - r * 0.3), '#fff3a0'); S.set(Math.round(x - 1), Math.round(y - r * 0.5), '#fff8d2');
  }
  function grassTuft(S, x, y, c1, c2) { S.line(x, y, x - 2, y - 5, c1); S.line(x, y, x + 1, y - 7, c2 || c1); S.line(x + 3, y, x + 4, y - 4, c1); }

  function paintPaths(S, seed) {
    // draw base paths with soft irregular shoulders
    const R = rng(seed + 101);
    for (const p of PATHS) {
      for (let i = 1; i < p.length; i++) { S.line(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], '#ac9a78', 1, 48); S.line(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], '#d6bf95', 1, 40); S.line(p[i - 1][0] - 1, p[i - 1][1] - 1, p[i][0] - 1, p[i][1] - 1, '#e3cfa7', 0.75, 30); }
    }
    // stepping stone highlights & pebbles along the paths
    for (const p of PATHS) for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i]; const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.floor(len / 15));
      for (let k = 0; k < n; k++) { const t = (k + R() * 0.8) / n, x = ax + (bx - ax) * t + (R() - 0.5) * 22, y = ay + (by - ay) * t + (R() - 0.5) * 20; S.ellipse(Math.round(x), Math.round(y), 2 + R() * 2.6, 1.3 + R() * 1.4, R() > 0.45 ? '#e7d4ad' : '#b49f77', 0.65); if (R() > 0.72) S.set(Math.round(x + 1), Math.round(y - 1), '#f3e4c3', 0.7); }
    }
    // small edge stones & grass tufts
    for (let i = 0; i < 110; i++) { const p = PATHS[Math.floor(R() * PATHS.length)], j = 1 + Math.floor(R() * (p.length - 1)); const a = p[j - 1], b = p[j], t = R(); const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1; const side = (R() > 0.5 ? 1 : -1) * (21 + R() * 11); const px = x + nx / nl * side, py = y + ny / nl * side; if (px < 40 || px > 1560 || py < 40 || py > 925) continue; if (inLake(px, py, 1.1) || inRect(px, py, TOWN)) continue; if (R() > 0.5) { S.ellipse(Math.round(px), Math.round(py), 3 + R() * 2, 2.2 + R(), '#a89d89'); S.set(Math.round(px - 1), Math.round(py - 1), '#d8d0bd'); } else grassTuft(S, Math.round(px), Math.round(py), '#4f8a59', '#8cc67d'); }
  }

  function roundTree(S, x, y, size, pal, seed) {
    const k = size || 1, R = rng(seed | 0);
    S.ellipse(x, y + 4, 22 * k, 8 * k, '#243f35', 0.35);
    // trunk & roots
    S.rect(x - 6 * k, y - 23 * k, 12 * k, 27 * k, '#3a2a22'); S.rect(x - 4.4 * k, y - 23 * k, 8.4 * k, 26 * k, '#714f36'); S.rect(x - 3.4 * k, y - 23 * k, 2.3 * k, 24 * k, '#9a704b');
    S.ellipse(x - 7 * k, y + 2, 5 * k, 2.8 * k, '#3a2a22'); S.ellipse(x + 7 * k, y + 2, 5 * k, 2.8 * k, '#3a2a22'); S.line(x - 2 * k, y - 10 * k, x - 12 * k, y - 20 * k, '#5d402e'); S.line(x + 2 * k, y - 12 * k, x + 11 * k, y - 22 * k, '#714f36');
    // canopy clusters (outline, shadow, body, light, highlight)
    const blobs = [[-16, -33, 15], [16, -35, 16], [-3, -49, 18], [0, -29, 19], [-21, -22, 10], [21, -23, 10]];
    for (const [dx, dy, r] of blobs) S.ellipse(x + dx * k, y + dy * k, (r + 2.4) * k, (r + 2.2) * k, '#1e3b31');
    for (const [dx, dy, r] of blobs) S.ellipse(x + dx * k, y + dy * k, r * k, (r - 0.6) * k, pal.dark);
    for (const [dx, dy, r] of blobs) S.ellipse(x + dx * k - 1.8 * k, y + dy * k - 2.2 * k, (r - 3.0) * k, (r - 4.1) * k, pal.base);
    S.ellipse(x - 10 * k, y - 45 * k, 11 * k, 8 * k, pal.light, 0.85); S.ellipse(x + 13 * k, y - 31 * k, 8 * k, 6.5 * k, pal.light, 0.55); S.ellipse(x - 5 * k, y - 54 * k, 5 * k, 3.2 * k, pal.hi, 0.75);
    // leaf clumps & sparkle fruit
    for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 25 * k; const lx = x + Math.cos(a) * rr, ly = y - 35 * k + Math.sin(a) * rr * 0.72; S.ellipse(Math.round(lx), Math.round(ly), 2.2 * k, 1.25 * k, i % 2 ? pal.light : pal.dark, 0.75); }
    for (let i = 0; i < 4; i++) { const lx = x + (R() - 0.5) * 34 * k, ly = y - 34 * k + (R() - 0.5) * 25 * k; S.set(Math.round(lx), Math.round(ly), pal.fruit || '#ffe68f'); if (pal.fruit) S.set(Math.round(lx) + 1, Math.round(ly) - 1, '#fff8cb', 0.8); }
  }

  function pineTree(S, x, y, size, seed) {
    const k = size || 1, R = rng(seed | 0);
    S.ellipse(x, y + 4, 19 * k, 7 * k, '#243f35', 0.35); S.rect(x - 5 * k, y - 19 * k, 10 * k, 23 * k, '#3a2a22'); S.rect(x - 3.2 * k, y - 19 * k, 6.4 * k, 22 * k, '#6c4d39'); S.rect(x - 2.4 * k, y - 18 * k, 2 * k, 18 * k, '#8f6a4a');
    const tiers = [[0, -25, 23, 23], [0, -40, 19, 22], [0, -54, 14, 19]];
    for (const [dx, dy, hw, hh] of tiers) S.poly([[x + dx, y + (dy - hh) * k - 2], [x + (dx + hw + 2) * k, y + dy * k + 2], [x + (dx - hw - 2) * k, y + dy * k + 2]], '#152f30');
    for (const [dx, dy, hw, hh] of tiers) S.poly([[x + dx, y + (dy - hh) * k], [x + (dx + hw) * k, y + dy * k], [x + (dx - hw) * k, y + dy * k]], '#28544f');
    for (const [dx, dy, hw, hh] of tiers) S.poly([[x + dx, y + (dy - hh + 3) * k], [x + (dx + hw - 6) * k, y + (dy - 2) * k], [x + (dx - hw + 10) * k, y + (dy - 2) * k]], '#397169');
    S.poly([[x - 2 * k, y - 76 * k], [x + 5 * k, y - 58 * k], [x - 10 * k, y - 58 * k]], '#66a89b', 0.85); S.poly([[x - 4 * k, y - 68 * k], [x + 1 * k, y - 58 * k], [x - 10 * k, y - 59 * k]], '#b7ded0', 0.7);
    for (let i = 0; i < 9; i++) { const ly = y - (12 + R() * 54) * k, half = (16 - ((-ly - 12) / 60) * 9) * k; S.set(Math.round(x + (R() - 0.5) * half * 1.5), Math.round(ly), i % 3 ? '#4e8b7c' : '#fff2a0', 0.8); }
  }

  function bush(S, x, y, size, seed) {
    const k = size || 1, R = rng(seed | 0); S.ellipse(x, y + 3, 15 * k, 5 * k, '#243f35', 0.3);
    [[-9, -6, 9], [9, -7, 9.5], [0, -10, 12], [0, -4, 11]].forEach(([dx, dy, r]) => S.ellipse(x + dx * k, y + dy * k, (r + 2) * k, (r + 1.4) * k, '#214237'));
    [[-9, -6, 9], [9, -7, 9.5], [0, -10, 12], [0, -4, 11]].forEach(([dx, dy, r], i) => S.ellipse(x + dx * k, y + dy * k, r * k, (r - 1) * k, i % 2 ? '#4e8d62' : '#5c9b6c'));
    S.ellipse(x - 4 * k, y - 12 * k, 6 * k, 4 * k, '#8bc27f', 0.8); S.ellipse(x + 6 * k, y - 8 * k, 4 * k, 2.6 * k, '#7ab675', 0.7);
    for (let i = 0; i < 4; i++) { const fx = x + (R() - 0.5) * 24 * k, fy = y - 6 * k + (R() - 0.5) * 12 * k; S.set(Math.round(fx), Math.round(fy), i % 2 ? '#ffd875' : '#ffb3c7'); }
    if (R() > 0.5) star8(S, x + 7 * k, y - 14 * k, 2.2 * k, '#fff3a1');
  }

  function rock(S, x, y, size, seed) {
    const k = size || 1; S.ellipse(x, y + 3, 12 * k, 4.5 * k, '#223a34', 0.35);
    S.poly([[x - 12 * k, y + 2 * k], [x - 9 * k, y - 7 * k], [x - 2 * k, y - 11 * k], [x + 9 * k, y - 7 * k], [x + 13 * k, y + 1 * k], [x + 7 * k, y + 4 * k], [x - 7 * k, y + 4 * k]], '#283d4a');
    S.poly([[x - 9 * k, y + 1 * k], [x - 6.5 * k, y - 5.5 * k], [x - 1.5 * k, y - 8.5 * k], [x + 6.5 * k, y - 5.2 * k], [x + 9.4 * k, y + 0.4 * k], [x + 5 * k, y + 1.8 * k], [x - 5 * k, y + 1.8 * k]], '#7d8b98');
    S.poly([[x - 6.5 * k, y - 5 * k], [x - 1.5 * k, y - 8 * k], [x + 3 * k, y - 5.8 * k], [x - 1 * k, y - 2.5 * k], [x - 6 * k, y - 1 * k]], '#b4c2c8');
    S.line(x - 7 * k, y + 0.8 * k, x + 6 * k, y + 1.6 * k, '#506674', 0.9, 0.7); S.set(x + 4 * k, y - 4 * k, '#d8e7e4', 0.8);
    if (seed % 3 === 0) { S.ellipse(x + 8 * k, y - 2 * k, 3 * k, 2.2 * k, '#5b9d72'); S.set(x + 7 * k, y - 3 * k, '#9fd08e'); }
  }

  function woodenFence(S, x0, y, x1, seed) {
    for (let x = x0; x <= x1; x += 16) { S.rect(x, y - 16, 5, 20, '#4c3526'); S.rect(x + 1, y - 16, 3, 19, '#a1774e'); S.rect(x + 1, y - 16, 1, 18, '#d2ad7d'); S.poly([[x, y - 16], [x + 2.5, y - 20], [x + 5, y - 16]], '#4c3526'); }
    S.rect(x0, y - 11, x1 - x0 + 5, 4, '#4c3526'); S.rect(x0, y - 10, x1 - x0 + 5, 2, '#bc9366'); S.rect(x0, y - 3, x1 - x0 + 5, 4, '#4c3526'); S.rect(x0, y - 2, x1 - x0 + 5, 2, '#a1774e');
  }

  function lampPost(S, x, y) {
    S.ellipse(x, y + 3, 10, 4, '#243a36', 0.35); S.rect(x - 4, y - 3, 8, 6, '#26343f'); S.rect(x - 2.4, y - 32, 4.8, 30, '#26343f'); S.rect(x - 1.4, y - 31, 2, 28, '#4e6c7d'); S.rect(x - 6, y - 36, 12, 4, '#26343f'); S.rect(x - 4.5, y - 35, 9, 2, '#ffd77a');
    S.poly([[x - 7, y - 48], [x + 7, y - 48], [x + 5, y - 35], [x - 5, y - 35]], '#26343f'); S.poly([[x - 5, y - 46], [x + 5, y - 46], [x + 3.6, y - 36.5], [x - 3.6, y - 36.5]], '#ffe292'); S.poly([[x - 2, y - 45], [x + 2, y - 45], [x + 1.4, y - 38], [x - 1.4, y - 38]], '#fff8c7'); S.poly([[x - 8, y - 48], [x, y - 55], [x + 8, y - 48]], '#26343f'); S.poly([[x - 4, y - 49], [x, y - 52.5], [x + 4, y - 49]], '#537789');
  }

  function drawHome(S, b, seed) {
    const x = b.x, y = b.y, w = b.w, h = b.h, R = rng(seed); S.ellipse(x + w / 2, y + h + 5, w * 0.54, 14, '#3a342a', 0.32);
    // chimney behind roof
    S.rect(x + w - 36, y - 26, 16, 38, '#46332e'); S.rect(x + w - 33, y - 24, 10, 34, '#a5664c'); S.rect(x + w - 36, y - 28, 16, 6, '#573a2f'); for (let i = 0; i < 3; i++) { S.ellipse(x + w - 26 + i * 4, y - 38 - i * 10, 5 + i * 2, 4 + i * 1.6, '#f3efdf', 0.45 - i * 0.09); }
    // wall
    S.rect(x - 2, y + 36, w + 4, h - 36, '#3b2724'); S.rect(x + 1, y + 39, w - 2, h - 42, b.wall); S.dither(x + 2, y + 40, w - 4, h - 44, '#e3cba1', 0.11, 0.8);
    // timber framing
    S.rect(x + 2, y + 50, w - 4, 5, b.trim); S.rect(x + 2, y + h - 28, w - 4, 6, b.trim);
    for (const px of [x + 8, x + w - 14]) { S.rect(px, y + 50, 6, h - 76, '#7c5638'); S.rect(px + 1, y + 50, 2, h - 76, '#a57a51'); }
    // triangular gable roof with layered tiles
    S.poly([[x - 10, y + 42], [x + w / 2, y - 4], [x + w + 10, y + 42], [x + w + 5, y + 52], [x - 5, y + 52]], '#3c2427');
    S.poly([[x - 7, y + 39], [x + w / 2, y - 1], [x + w + 7, y + 39], [x + w + 2, y + 46], [x - 2, y + 46]], b.roof); S.poly([[x - 3, y + 34], [x + w / 2, y + 1], [x + w / 2 - 6, y + 4], [x + 4, y + 34]], b.roofLight, 0.85);
    for (let ry = 0; ry < 4; ry++) { const yy = y + 8 + ry * 9; const half = (ry + 1) * (w / 9.5); S.line(x + w / 2 - half, yy, x + w / 2 + half, yy, b.roofDark, 0.85, 2); for (let sx = -half + 8; sx < half - 5; sx += 13) S.rect(Math.round(x + w / 2 + sx), yy + 2, 5, 3, ry % 2 ? b.roof : b.roofLight, 0.9); }
    S.line(x - 6, y + 39, x + w + 6, y + 39, '#f7d3b0', 0.9, 2); S.rect(x + w / 2 - 6, y - 4, 12, 9, '#6b3c31'); star8(S, x + w / 2, y - 2, 3.6, '#ffe38a');
    // round window & two side windows
    S.ellipse(x + 30, y + 79, 13, 13, '#422a27'); S.ellipse(x + 30, y + 79, 10.6, 10.6, '#ffdf8a'); S.ellipse(x + 30, y + 79, 8.2, 8.2, '#bfe9e5'); S.line(x + 30, y + 70, x + 30, y + 88, '#6b4a39'); S.line(x + 22, y + 79, x + 38, y + 79, '#6b4a39'); S.ellipse(x + 28, y + 75, 3, 2.2, '#ffffff', 0.7);
    for (const wx of [x + 70, x + w - 22]) { if (Math.abs(wx - b.doorX) < 25) continue; S.rect(wx - 11, y + 66, 22, 30, '#422a27'); S.rect(wx - 9, y + 68, 18, 26, '#ffe293'); S.rect(wx - 7, y + 70, 14, 22, '#bfe9e5'); S.line(wx, y + 69, wx, y + 93, '#70503b'); S.line(wx - 9, y + 82, wx + 9, y + 82, '#70503b'); S.rect(wx - 8, y + 87, 6, 7, '#ffedb8', 0.85); S.rect(wx - 13, y + 96, 26, 4, '#7c5638'); for (let k = 0; k < 3; k++) flower(S, wx - 8 + k * 8, y + 94, seed + wx + k, 0.72); }
    // door with arched top, star porthole, golden knob & mat
    const dx = b.doorX, dy = y + h - 58;
    S.rect(dx - 20, dy - 6, 40, 62, '#3a2625'); S.ellipse(dx, dy - 4, 20, 18, '#3a2625'); S.rect(dx - 17, dy, 34, 54, b.door); S.ellipse(dx, dy - 1, 17, 15, b.door); S.rect(dx - 15, dy + 3, 30, 49, '#2a8f99'); S.ellipse(dx, dy, 14, 12.5, '#2a8f99');
    S.line(dx - 13, dy + 10, dx - 13, dy + 48, '#74d5cb', 0.8, 2); S.rect(dx - 1, dy + 13, 2, 38, '#165f6c');
    S.ellipse(dx, dy + 8, 7, 7, '#173e49'); star8(S, dx, dy + 8, 4.2, '#ffe184');
    S.ellipse(dx + 9, dy + 33, 2.5, 2.5, '#3a2625'); S.ellipse(dx + 9, dy + 33, 1.7, 1.7, '#ffd464'); S.set(dx + 8, dy + 32, '#fff5b5');
    S.rect(dx - 24, y + h - 3, 48, 7, '#8f7354'); S.rect(dx - 21, y + h - 2, 42, 4, '#d1a967'); S.dither(dx - 19, y + h - 1, 38, 2, '#fff0b0', 0.25, 0.8);
    // flower boxes under side windows & little welcome sign
    S.rect(x - 6, y + h - 20, 22, 15, '#4d3527'); S.rect(x - 4, y + h - 18, 18, 10, '#b98c58'); flower(S, x + 1, y + h - 20, seed + 11, 0.9); flower(S, x + 10, y + h - 21, seed + 12, 0.82);
    // mailbox by the path
    S.rect(x + w + 8, y + h - 18, 5, 25, '#4b3427'); S.rect(x + w + 2, y + h - 26, 20, 13, '#4b3427'); S.rect(x + w + 4, y + h - 24, 15, 9, '#cf5f52'); S.rect(x + w + 4, y + h - 24, 15, 3, '#f3907d'); S.set(x + w + 15, y + h - 20, '#ffe39a'); S.line(x + w + 19, y + h - 24, x + w + 24, y + h - 29, '#4b3427');
  }

  function drawShop(S, b, seed) {
    const x = b.x, y = b.y, w = b.w, h = b.h; S.ellipse(x + w / 2, y + h + 4, w * 0.56, 12, '#3a342a', 0.3);
    S.rect(x - 2, y + 34, w + 4, h - 34, '#352826'); S.rect(x + 1, y + 37, w - 2, h - 40, b.wall); S.dither(x + 2, y + 38, w - 4, h - 42, '#e3cda7', 0.1, 0.8);
    // striped awning roof (teal/cream)
    S.poly([[x - 8, y + 42], [x + 10, y + 8], [x + w - 10, y + 8], [x + w + 8, y + 42]], '#352826');
    S.poly([[x - 4, y + 39], [x + 12, y + 11], [x + w - 12, y + 11], [x + w + 4, y + 39]], '#3f8f93');
    for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 0.5) / 8; S.poly([[x + 12 + (w - 24) * t0, y + 11], [x + 12 + (w - 24) * t1, y + 11], [x - 4 + (w + 8) * t1, y + 39], [x - 4 + (w + 8) * t0, y + 39]], '#f7e6c1', 0.95); }
    S.line(x + 12, y + 11, x + w - 12, y + 11, '#b6e9e2', 0.9, 2);
    // scalloped awning fascia
    for (let i = 0; i < 9; i++) { const ax = x - 4 + (w + 8) * (i / 9), aw = (w + 8) / 9; S.ellipse(ax + aw / 2, y + 41, aw * 0.52, 6, '#352826'); S.ellipse(ax + aw / 2, y + 40, aw * 0.46, 4.6, i % 2 ? '#e9c170' : '#3f8f93'); }
    // sign board with a tiny bag emblem + "SHOP" pixel letters
    S.rect(x + w / 2 - 27, y + 2, 54, 20, '#3d2a24'); S.rect(x + w / 2 - 25, y + 4, 50, 16, '#f5e3b7'); S.rect(x + w / 2 - 21, y + 8, 12, 9, '#b86b44'); S.rect(x + w / 2 - 22, y + 9, 3, 4, '#7e4a31'); S.rect(x + w / 2 - 15, y + 9, 3, 4, '#7e4a31'); S.rect(x + w / 2 - 18, y + 11, 2, 2, '#ffe38a'); drawPixelText(S, 'SHOP', x + w / 2 - 3, y + 7, '#5d3a2d', 1, 1, null, 0);
    // big display window with goods
    S.rect(x + 10, y + 50, w - 20, 40, '#3d2a24'); S.rect(x + 13, y + 53, w - 26, 34, '#ffe59c'); S.rect(x + 16, y + 56, w - 32, 28, '#d2f0e8'); S.poly([[x + 18, y + 75], [x + 38, y + 58], [x + 48, y + 68], [x + 58, y + 60], [x + 70, y + 75]], '#8fd0cd', 0.75);
    for (let k = 0; k < 4; k++) { const gx = x + 24 + k * 15, gy = y + 73; S.rect(gx - 4, gy - 9, 8, 11, '#7b5337'); S.rect(gx - 2.5, gy - 7, 5, 7, ['#ff9db5', '#ffd76d', '#8ce4db', '#c5a6ff'][k]); S.rect(gx - 2, gy - 11, 4, 3, '#d4a96f'); }
    S.line(x + w / 2, y + 54, x + w / 2, y + 86, '#5c4032'); S.rect(x - 3, y + 91, w + 6, 5, '#7a5337'); S.rect(x - 3, y + 91, w + 6, 1, '#d3a777');
    // door
    const dx = b.doorX, dy = y + h - 48; S.rect(dx - 15, dy - 4, 30, 50, '#382522'); S.rect(dx - 12, dy - 1, 24, 44, b.door); S.rect(dx - 9, dy + 4, 18, 15, '#ffe39a'); S.rect(dx - 7, dy + 6, 14, 11, '#bfe9e5'); S.line(dx, dy + 6, dx, dy + 17, '#5c4032'); S.ellipse(dx + 7, dy + 28, 1.8, 1.8, '#ffd464'); S.rect(dx - 18, y + h - 1, 36, 5, '#9a7c5b');
  }

  function drawClinic(S, b, seed) {
    const x = b.x, y = b.y, w = b.w, h = b.h; S.ellipse(x + w / 2, y + h + 4, w * 0.56, 12, '#3a342a', 0.3);
    // pale blue gable roof
    S.rect(x - 2, y + 34, w + 4, h - 34, '#2f3a47'); S.rect(x + 1, y + 37, w - 2, h - 40, b.wall); S.dither(x + 2, y + 38, w - 4, h - 42, '#d9e5d8', 0.1, 0.8);
    S.poly([[x - 9, y + 42], [x + w / 2, y - 2], [x + w + 9, y + 42], [x + w + 4, y + 48], [x - 4, y + 48]], '#27323f');
    S.poly([[x - 6, y + 39], [x + w / 2, y + 1], [x + w + 6, y + 39], [x + w + 2, y + 44], [x - 2, y + 44]], b.roof); S.poly([[x - 2, y + 34], [x + w / 2, y + 3], [x + w / 2 - 5, y + 6], [x + 4, y + 34]], b.roofLight, 0.85);
    for (let ry = 0; ry < 3; ry++) { const yy = y + 13 + ry * 10, half = (ry + 1) * (w / 9); S.line(x + w / 2 - half, yy, x + w / 2 + half, yy, b.roofDark, 0.8, 2); }
    S.line(x - 5, y + 39, x + w + 5, y + 39, '#e8f7ff', 0.9, 2);
    // leaf-cross clinic sign
    const sx = x + w / 2, sy = y + 18; S.ellipse(sx, sy, 13, 13, '#26343f'); S.ellipse(sx, sy, 10.6, 10.6, '#f4f8e9'); S.rect(sx - 2.7, sy - 7, 5.4, 14, '#4a9c77'); S.rect(sx - 7, sy - 2.7, 14, 5.4, '#4a9c77'); S.rect(sx - 1.3, sy - 5.5, 2.2, 5, '#b4e8c4', 0.9);
    // windows with mint curtains + herb pots
    for (const wx of [x + 25, x + w - 25]) { S.rect(wx - 12, y + 56, 24, 28, '#334655'); S.rect(wx - 9, y + 59, 18, 22, '#d6f4ee'); S.rect(wx - 9, y + 59, 6, 22, '#8fd6c4', 0.8); S.rect(wx + 3, y + 59, 6, 22, '#8fd6c4', 0.8); S.line(wx, y + 59, wx, y + 81, '#5e7f88'); S.rect(wx - 14, y + 84, 28, 4, '#6b8791'); for (let k = 0; k < 2; k++) { S.rect(wx + (k ? 5 : -8), y + 80, 5, 5, '#b57850'); S.ellipse(wx + (k ? 7.5 : -5.5), y + 77, 3.4, 4, '#5eaa7f'); S.set(wx + (k ? 7 : -6), y + 75, '#a5d998'); } }
    // door with little green leaf heart
    const dx = b.doorX, dy = y + h - 48; S.rect(dx - 15, dy - 4, 30, 50, '#2f3a47'); S.rect(dx - 12, dy - 1, 24, 44, b.door); S.rect(dx - 9, dy + 4, 18, 14, '#e4f6e2'); S.rect(dx - 7, dy + 6, 14, 10, '#b2ecd5'); S.ellipse(dx - 3.5, dy + 11, 3, 4, '#5baa7d'); S.ellipse(dx + 3.5, dy + 11, 3, 4, '#5baa7d'); S.line(dx - 4, dy + 13, dx + 4, dy + 11, '#3e7d63'); S.ellipse(dx + 7, dy + 28, 1.8, 1.8, '#ffd464'); S.rect(dx - 18, y + h - 1, 36, 5, '#90a1a2');
    // herb planters by the door
    for (const px of [x + 4, x + w - 20]) { S.rect(px, y + h - 18, 16, 12, '#5a6c72'); S.rect(px + 2, y + h - 16, 12, 8, '#8b7a5c'); flower(S, px + 5, y + h - 18, seed + px, 0.85); S.ellipse(px + 11, y + h - 20, 3, 4, '#62a886'); }
  }

  function paintTownObjects(S, seed) {
    // wooden entry sign at west gate
    const gx = 1058, gy = 770; S.rect(gx - 4, gy - 4, 5, 30, '#493326'); S.rect(gx + 28, gy - 4, 5, 30, '#493326'); S.rect(gx - 12, gy - 28, 54, 27, '#3d2a24'); S.rect(gx - 9, gy - 25, 48, 21, '#e6cfa4'); S.rect(gx - 6, gy - 22, 42, 15, '#c79c69'); star8(S, gx + 15, gy - 15, 4.2, '#fff0a6'); S.ellipse(gx + 15, gy - 15, 2, 2, '#c77a48'); S.set(gx - 6, gy - 28, '#9d6e4d');
    // town flower beds & hedges along edges
    for (let x = 1072; x <= 1524; x += 22) { if (Math.abs(x - 1232) < 30) continue; if (x > 1360 && x < 1400) continue; bush(S, x, 924, 0.52, seed + x); }
    for (let y = 678; y <= 852; y += 22) { if (Math.abs(y - 808) < 34) continue; bush(S, 1536, y, 0.55, seed + y * 3); }
    // lamps around plaza & door paths
    [[1076, 800], [1380, 800], [1232, 908], [1520, 870]].forEach(([x, y]) => lampPost(S, x, y));
    // welcome mat flowers along facade edges
    [[1100, 786], [1188, 786], [1272, 788], [1350, 788], [1412, 788], [1488, 788]].forEach(([x, y], i) => flower(S, x, y, seed + i * 7, 0.95));
    // benches (small, non-blocking decorations near plaza)
    for (const bx of [1140, 1330]) { const by = 898; S.rect(bx - 20, by - 10, 40, 4, '#4a3226'); S.rect(bx - 18, by - 8, 36, 3, '#b78458'); S.rect(bx - 18, by - 3, 4, 10, '#4a3226'); S.rect(bx + 14, by - 3, 4, 10, '#4a3226'); S.rect(bx - 18, by - 12, 36, 3, '#8f6442'); }
    // tiny town windsock / banner at town square
    const fx = 1310, fy = 902; S.rect(fx - 2, fy - 34, 4, 36, '#3f2c25'); S.poly([[fx + 2, fy - 33], [fx + 24, fy - 28], [fx + 18, fy - 22], [fx + 2, fy - 22]], '#2e8e99'); S.poly([[fx + 2, fy - 33], [fx + 12, fy - 30.5], [fx + 9, fy - 25], [fx + 2, fy - 25]], '#f3d88e'); star8(S, fx, fy - 37, 3.2, '#ffe38b');
  }

  // ---------------------------- placement & collisions ----------------------------
  function build(seed) {
    seed = seed || 20261225;
    const S = new Surface(W, H); const R = rng(seed + 9); const grid = makeBlocked();
    paintTerrain(S, seed);
    paintLake(S, seed + 3);
    paintTown(S, seed + 5);
    paintPaths(S, seed + 13);
    // outer boundary: dark forest rim (collision marks the ring; visuals are dense trees)
    // mark water & town buildings first so trees avoid them
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) { const cx = tx * T + T / 2, cy = ty * T + T / 2; if (inLake(cx, cy, 0.985)) grid[ty][tx] = 1; }
    BUILDINGS.forEach(b => blockRect(grid, b.x - 2, b.y - 6, b.x + b.w + 2, b.y + b.h + 4));
    for (let i = 0; i < COLS; i++) { grid[0][i] = 1; grid[ROWS - 1][i] = 1; grid[1][i] = grid[1][i] || i < 3 || i > COLS - 4 ? 1 : grid[1][i]; }
    for (let j = 0; j < ROWS; j++) { grid[j][0] = 1; grid[j][COLS - 1] = 1; }
    // reserve key clear areas (town, plaza, building fronts, start position)
    const reserved = [
      { x: 1048, y: 630, w: 508, h: 304 }, { x: 1048, y: 812, w: 510, h: 34 }, { x: 438, y: 520, w: 200, h: 90 }, { x: 1110, y: 820, w: 250, h: 62 }
    ];
    const canPlaceTree = (x, y, margin) => {
      if (x < 44 || x > W - 44 || y < 44 || y > 930) return false;
      if (inLake(x, y, 1.32)) return false; if (pathDist(x, y) < 44 + (margin || 0)) return false; if (townDist(x, y) < 46 + (margin || 0)) return false;
      for (const r of BUILDINGS) if (inRect(x, y, { x: r.x - 24, y: r.y - 30, w: r.w + 48, h: r.h + 44 })) return false;
      for (const r of reserved) if (inRect(x, y, r)) return false;
      return true;
    };
    const collidesTree = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const txx = tx + i, tyy = ty + j; if (txx >= 0 && txx < COLS && tyy >= 0 && tyy < ROWS && grid[tyy][txx]) return true; } return false; };
    const trees = [];
    // forest trees (outside clearings, paths, lake, town)
    for (let attempt = 0; attempt < 1400 && trees.length < 150; attempt++) {
      const x = 40 + R() * 1510, y = 42 + R() * 690; if (y > 610 && x < 1040) { if (R() > 0.15) continue; }
      if (x < 700 && y > 470) continue; // meadow is mostly open
      if (FOREST_CLEARINGS.some(e => inEllipse(x, y, e))) continue; if (!canPlaceTree(x, y, 0)) continue; if (collidesTree(x, y)) continue;
      const pine = (x > 740 && y < 620) ? R() < 0.56 : R() < 0.18; trees.push({ x, y, pine, size: 0.9 + R() * 0.24, seed: Math.floor(R() * 1e8), forest: x > 700 && y < 620, fruit: R() > 0.55 });
    }
    // meadow copse clusters
    for (const c of MEADOW_COPSES) for (let k = 0; k < 8; k++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()); const x = c.x + Math.cos(a) * c.rx * rr, y = c.y + Math.sin(a) * c.ry * rr; if (!canPlaceTree(x, y, 4) || collidesTree(x, y)) continue; if (FOREST_CLEARINGS.some(e => inEllipse(x, y, e))) continue; trees.push({ x, y, pine: c.y > 650 ? R() < 0.2 : R() < 0.1, size: 0.86 + R() * 0.3, seed: Math.floor(R() * 1e8), forest: false, fruit: R() > 0.5 }); }
    // outer boundary tree wall (visual & collision already ring-blocked)
    const borderTrees = [];
    for (let x = 34; x < W; x += 42) { borderTrees.push({ x: x + (R() - 0.5) * 14, y: 28 + R() * 12, pine: R() < 0.6, size: 1.05 + R() * 0.25, seed: Math.floor(R() * 1e8), forest: true }); if (x < W - 44) borderTrees.push({ x, y: 938 + R() * 8, pine: true, size: 0.85, seed: Math.floor(R() * 1e8), forest: true }); }
    for (let y = 34; y < H - 36; y += 44) { borderTrees.push({ x: 22 + R() * 10, y, pine: R() < 0.8, size: 1.08 + R() * 0.2, seed: Math.floor(R() * 1e8), forest: true }); if (y < H - 50) borderTrees.push({ x: 1572 + R() * 8, y, pine: R() < 0.72, size: 1.05 + R() * 0.2, seed: Math.floor(R() * 1e8), forest: true }); }
    // Sort all trees by ground y for painter's order
    const allTrees = [...borderTrees, ...trees].sort((a, b) => a.y - b.y);
    for (const t of allTrees) {
      if (!t.forest) roundTree(S, t.x, t.y, t.size, { dark: '#2f6b4b', base: '#4f8f5d', light: '#7db76f', hi: '#b2d987', fruit: t.fruit ? '#ffe38a' : null }, t.seed);
      else if (t.pine) pineTree(S, t.x, t.y, t.size, t.seed);
      else roundTree(S, t.x, t.y, t.size, { dark: '#1f504b', base: '#2f7063', light: '#4b917c', hi: '#82b899', fruit: t.fruit ? '#bff1e8' : null }, t.seed);
    }
    // register tree collisions for non-border trees (border ring already blocked)
    for (const t of trees) {
      const r = (t.pine ? 11 : 15) * t.size; blockCircle(grid, t.x, t.y - 6, r);
      for (const [ox, oy] of [[-13, -4], [13, -4], [0, -15]]) blockCircle(grid, t.x + ox * t.size, t.y + oy * t.size, 9 * t.size);
    }
    // bushes / rocks / flowers across meadow & forest edges
    const decor = [];
    for (let i = 0; i < 110; i++) {
      const x = 54 + R() * 1480, y = 62 + R() * 860; if (inLake(x, y, 1.25) || inRect(x, y, { x: 1040, y: 618, w: 520, h: 318 }) || pathDist(x, y) < 29) continue; if (BUILDINGS.some(b => inRect(x, y, { x: b.x - 12, y: b.y - 10, w: b.w + 24, h: b.h + 26 }))) continue;
      if (collidesTree(x, y) && !inRect(x, y, { x: 54, y: 62, w: 1480, h: 860 })) continue;
      const nearTree = trees.some(t => Math.hypot(t.x - x, t.y - y) < 28); if (nearTree) continue;
      const kind = R(); if (kind < 0.3) decor.push({ type: 'bush', x, y, size: 0.6 + R() * 0.42, seed: Math.floor(R() * 1e8) }); else if (kind < 0.43) decor.push({ type: 'rock', x, y, size: 0.6 + R() * 0.5, seed: Math.floor(R() * 1e8) }); else if (kind < 0.58) { decor.push({ type: 'flowerbed', x, y, seed: Math.floor(R() * 1e8) }); }
    }
    // flower patches (explicit scenic clusters)
    const patchCenters = [[540, 706, 8], [470, 690, 7], [760, 512, 8], [904, 610, 7], [610, 870, 7], [336, 660, 6], [1030, 462, 6], [1330, 586, 6], [1180, 330, 7], [1370, 350, 6], [1030, 150, 6], [876, 510, 6], [1460, 568, 6], [470, 560, 5]];
    const flowers = [];
    for (const [cx, cy, count] of patchCenters) for (let k = 0; k < count; k++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 32; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.7; if (inLake(x, y, 1.2) || pathDist(x, y) < 28 || inRect(x, y, { x: 1050, y: 632, w: 498, h: 286 })) continue; if (trees.some(t => Math.hypot(t.x - x, t.y - 8 - y) < 16)) continue; flowers.push({ x, y, seed: Math.floor(R() * 1e8), size: 0.72 + R() * 0.38 }); }
    // decorative small objects (flowers first, then rocks/bushes with collision)
    for (const f of flowers) flower(S, f.x, f.y, f.seed, f.size);
    for (const d of decor.sort((a, b) => a.y - b.y)) {
      if (d.type === 'flowerbed') { for (let k = 0; k < 3; k++) flower(S, d.x + (k - 1) * 8 + (R() - 0.5) * 3, d.y + (k % 2) * 4 - 3, d.seed + k, 0.72); continue; }
      if (d.type === 'bush') { bush(S, d.x, d.y, d.size, d.seed); blockCircle(grid, d.x, d.y - 3, 6 * d.size); }
      else { rock(S, d.x, d.y, d.size, d.seed); if (d.size > 0.79) blockCircle(grid, d.x, d.y - 2, 8 * d.size); }
    }
    // town buildings drawn after nature, plus town props (collision already registered for buildings)
    drawHome(S, BUILDINGS[0], seed + 21); drawShop(S, BUILDINGS[1], seed + 22); drawClinic(S, BUILDINGS[2], seed + 23);
    paintTownObjects(S, seed + 31);
    // extra flowers along paths & facades already drawn; final soft border vignette omitted (DOM handles night overlay).
    // collisions for town planters/lamps & decorations (tile-based, small blockers)
    for (const [x, y] of [[1092, 862], [1378, 862], [1178, 906], [1378, 906]]) blockCircle(grid, x, y + 2, 9);
    // ensure no fully trapped player start / doors: preserve tiles around key interaction points
    const carve = (x, y, r) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const txx = tx + i, tyy = ty + j; if (txx > 0 && txx < COLS - 1 && tyy > 0 && tyy < ROWS - 1) grid[tyy][txx] = 0; } };
    for (const b of BUILDINGS) carve(b.doorX, b.doorY + 6, 1);
    carve(1232, 860, 2);
    // carve path corridor between home & shop (town -> forest)
    for (let ty = 20; ty <= 24; ty++) for (let tx = 38; tx <= 38; tx++) grid[ty][tx] = 0;
    // clean any blocked tiles on main paths & trail corridor to guarantee traversability (forest trail from town to spawn clearings)
    for (const p of PATHS) for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; const len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 12); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; const tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = -1; j <= 1; j++) for (let ii = -1; ii <= 1; ii++) { const txx = tx + ii, tyy = ty + j; if (txx > 0 && txx < COLS - 1 && tyy > 0 && tyy < ROWS - 1 && Math.hypot((txx - tx) * T, (tyy - ty) * T) < 38) grid[tyy][txx] = 0; } } }
    // don't let path carving open lake water: reapply water collision where the path merely skirts it
    const lakeCarveGuard = []; for (let ty = 1; ty < ROWS - 1; ty++) for (let tx = 1; tx < COLS - 1; tx++) { const cx = tx * T + T / 2, cy = ty * T + T / 2; if (inLake(cx, cy, 0.93)) grid[ty][tx] = 1; }
    // ensure trail tiles stay open by clearing corridor except water/buildings
    for (const p of PATHS) for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; const len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 10); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx <= 0 || tx >= COLS - 1 || ty <= 0 || ty >= ROWS - 1) continue; if (inLake(tx * T + 16, ty * T + 16, 1.0)) continue; if (BUILDINGS.some(b => tx * T >= b.x - 2 && tx * T < b.x + b.w + 2 && ty * T >= b.y - 6 && ty * T < b.y + b.h + 4)) continue; grid[ty][tx] = 0; } }
    // final: keep town building footprints blocked (path carve avoids them, but be safe)
    BUILDINGS.forEach(b => blockRect(grid, b.x - 2, b.y - 6, b.x + b.w + 2, b.y + b.h + 4));
    for (const b of BUILDINGS) { grid[Math.floor((b.doorY + 8) / T)][Math.floor(b.doorX / T)] = 0; }
    // re-carve town corridor between home & shop (path carve might have reblocked home/shop row correctly)
    for (let ty = Math.floor(640 / T); ty <= Math.floor(800 / T); ty++) grid[ty][38] = 0;
    // mask outer border again
    for (let i = 0; i < COLS; i++) { grid[0][i] = 1; grid[ROWS - 1][i] = 1; } for (let j = 0; j < ROWS; j++) { grid[j][0] = 1; grid[j][COLS - 1] = 1; }
    const rows = grid.map(row => Array.from(row).join(''));
    const blockedCount = rows.join('').split('').filter(c => c === '1').length;
    return { surface: S, collision: { width: W, height: H, tile: T, cols: COLS, rows: ROWS, blocked: rows }, meta: { seed, treeCount: allTrees.length, buildings: BUILDINGS.map(b => ({ id: b.id, name: b.name, x: b.x, y: b.y, w: b.w, h: b.h, doorX: b.doorX, doorY: b.doorY })), blockedTiles: blockedCount, totalTiles: COLS * ROWS } };
  }

  global.PixelOpenWorld = { build, T, COLS, ROWS, W, H };
})(window);
