/* Code-generated pixel art toolkit: a palette-indexed RGBA pixel surface with crisp, non-antialiased primitives.
 * Everything in pixel-v2 is painted by code with these primitives; no AI images or image-generation APIs are used.
 */
(function (global) {
  'use strict';

  const colorCache = new Map();
  function parseColor(c) {
    if (Array.isArray(c)) return c;
    let v = colorCache.get(c);
    if (v) return v;
    let hex = c.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(function (ch) { return ch + ch; }).join('');
    v = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    colorCache.set(c, v);
    return v;
  }

  class Surface {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.data = new Uint8ClampedArray(w * h * 4);
    }
    clear(color, alpha) {
      if (color == null) { this.data.fill(0); return this; }
      const rgb = parseColor(color), a = alpha == null ? 1 : alpha;
      for (let i = 0; i < this.data.length; i += 4) {
        this.data[i] = rgb[0]; this.data[i + 1] = rgb[1]; this.data[i + 2] = rgb[2]; this.data[i + 3] = Math.round(a * 255);
      }
      return this;
    }
    set(x, y, color, alpha) {
      x = x | 0; y = y | 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
      const rgb = parseColor(color);
      const a = alpha == null ? 1 : alpha;
      const idx = (y * this.w + x) * 4;
      if (a >= 0.999) { this.data[idx] = rgb[0]; this.data[idx + 1] = rgb[1]; this.data[idx + 2] = rgb[2]; this.data[idx + 3] = 255; return this; }
      if (a <= 0) return this;
      const da = this.data[idx + 3] / 255;
      const outA = a + da * (1 - a);
      if (outA <= 0) return this;
      this.data[idx] = Math.round((rgb[0] * a + this.data[idx] * da * (1 - a)) / outA);
      this.data[idx + 1] = Math.round((rgb[1] * a + this.data[idx + 1] * da * (1 - a)) / outA);
      this.data[idx + 2] = Math.round((rgb[2] * a + this.data[idx + 2] * da * (1 - a)) / outA);
      this.data[idx + 3] = Math.round(outA * 255);
      return this;
    }
    add(x, y, color, alpha) {
      // additive glow (for tiny highlights)
      x = x | 0; y = y | 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
      const rgb = parseColor(color), a = alpha == null ? 1 : alpha;
      const i = (y * this.w + x) * 4;
      this.data[i] = Math.min(255, this.data[i] + rgb[0] * a);
      this.data[i + 1] = Math.min(255, this.data[i + 1] + rgb[1] * a);
      this.data[i + 2] = Math.min(255, this.data[i + 2] + rgb[2] * a);
      this.data[i + 3] = Math.max(this.data[i + 3], Math.round(255 * Math.min(1, a)));
      return this;
    }
    get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      const i = (y * this.w + x) * 4;
      return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
    }
    rect(x, y, w, h, color, alpha) {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, color, alpha);
      return this;
    }
    frame(x, y, w, h, color, alpha) {
      this.hline(x, y, w, color, alpha); this.hline(x, y + h - 1, w, color, alpha);
      this.vline(x, y, h, color, alpha); this.vline(x + w - 1, y, h, color, alpha); return this;
    }
    hline(x, y, w, color, alpha) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < w; i++) this.set(x + i, y, color, alpha); return this; }
    vline(x, y, h, color, alpha) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < h; i++) this.set(x, y + i, color, alpha); return this; }
    line(x0, y0, x1, y1, color, alpha, thick) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const t = thick || 1, o = Math.floor(t / 2);
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (let guard = 0; guard < 4096; guard++) {
        for (let ox = -o; ox < t - o; ox++) for (let oy = -o; oy < t - o; oy++) this.set(x0 + ox, y0 + oy, color, alpha);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
      return this;
    }
    ellipse(cx, cy, rx, ry, color, alpha, onlyOutline) {
      cx = Math.round(cx); cy = Math.round(cy);
      if (rx <= 0 || ry <= 0) return this;
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d <= 1.02) {
          if (onlyOutline) {
            const ox = (x + 1 - cx) / rx, oy = (y + 1 - cy) / ry;
            const ix = (x - 1 - cx) / rx, iy = (y - 1 - cy) / ry;
            const inside = Math.min((x + 1 - cx) / rx * (x + 1 - cx) / rx + ny * ny, (x - 1 - cx) / rx * (x - 1 - cx) / rx + ny * ny,
              nx * nx + (y + 1 - cy) / ry * (y + 1 - cy) / ry, nx * nx + (y - 1 - cy) / ry * (y - 1 - cy) / ry) < 0.98;
            if (!inside) this.set(x, y, color, alpha);
          } else this.set(x, y, color, alpha);
        }
      }
      return this;
    }
    ring(cx, cy, rx, ry, thickness, color, alpha) {
      const x0 = Math.floor(cx - rx) - 1, x1 = Math.ceil(cx + rx) + 1, y0 = Math.floor(cy - ry) - 1, y1 = Math.ceil(cy + ry) + 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        const outer = 1.0, inner = Math.max(0, 1 - thickness / Math.min(rx, ry));
        if (d <= outer && d >= inner * inner) this.set(x, y, color, alpha);
      }
      return this;
    }
    poly(points, color, alpha) {
      let minY = Infinity, maxY = -Infinity;
      for (const p of points) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      minY = Math.floor(minY); maxY = Math.ceil(maxY);
      for (let y = minY; y <= maxY; y++) {
        const cy = y + 0.5, xs = [];
        for (let i = 0; i < points.length; i++) {
          const a = points[i], b = points[(i + 1) % points.length];
          if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy)) {
            xs.push(a[0] + (cy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
          }
        }
        xs.sort(function (a, b) { return a - b; });
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const xa = Math.ceil(xs[i] - 0.5), xb = Math.floor(xs[i + 1] - 0.5);
          for (let x = xa; x <= xb; x++) this.set(x, y, color, alpha);
        }
      }
      return this;
    }
    // ordered-dither a second colour into a rectangle
    dither(x, y, w, h, color, density, alpha) {
      const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const th = (bayer[((j & 3) << 2) | (i & 3)] + 0.5) / 16;
        if (th < density) this.set(x + i, y + j, color, alpha);
      }
      return this;
    }
    // vertical dither transition: colorA at top fading into colorB over h px
    transition(x, y, w, h, colorA, colorB, alpha) {
      for (let j = 0; j < h; j++) {
        const density = (j + 0.5) / h;
        for (let i = 0; i < w; i++) {
          const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
          const th = (bayer[((j & 3) << 2) | (i & 3)] + 0.5) / 16;
          this.set(x + i, y + j, (j / h) > 0.5 ? colorB : colorA, alpha);
          if (th < density) this.set(x + i, y + j, colorB, alpha);
        }
      }
      return this;
    }
    blit(src, dx, dy, opts) {
      opts = opts || {};
      dx = Math.round(dx); dy = Math.round(dy);
      const alpha = opts.alpha == null ? 1 : opts.alpha;
      for (let j = 0; j < src.h; j++) {
        const sy = j;
        for (let i = 0; i < src.w; i++) {
          const sx = flip === 1 ? i : src.w - 1 - i;
          const idx = (sy * src.w + sx) * 4;
          const a = src.data[idx + 3] / 255 * alpha;
          if (a <= 0) continue;
          if (a >= 0.999) this.set(dx + i, dy + j, [src.data[idx], src.data[idx + 1], src.data[idx + 2]], 1);
          else this.set(dx + i, dy + j, [src.data[idx], src.data[idx + 1], src.data[idx + 2]], a);
        }
      }
      return this;
    }
    toCanvas() {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const id = new ImageData(new Uint8ClampedArray(this.data), this.w, this.h);
      g.putImageData(id, 0, 0); return c;
    }
    toDataURL() { return this.toCanvas().toDataURL('image/png'); }
    clone() { const s = new Surface(this.w, this.h); s.data.set(this.data); return s; }
  }

  // Deterministic PRNG (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Tiny 5x7 pixel font for digits / arithmetic / A-Z short labels. Each glyph: 7 rows, 5 columns.
  const PIXEL_GLYPHS = {
    '0': ['01110','10001','10011','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00010','00100','01000','11111'],
    '3': ['11110','00001','00001','01110','00001','00001','11110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','10000','11110','00001','00001','11110'],
    '6': ['00110','01000','10000','11110','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '−': ['00000','00000','00000','11111','00000','00000','00000'],
    '=': ['00000','00000','11111','00000','11111','00000','00000'],
    '?': ['01110','10001','00001','00010','00100','00000','00100'],
    '×': ['00000','10001','01010','00100','01010','10001','00000'],
    '÷': ['00100','00000','11111','00000','00100','00000','00000'],
    '/': ['00001','00001','00010','00100','01000','10000','10000'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000'],
    'Lv': ['100000100001','100000100001','100000010110','100000100000','100000100000','100000100000','100000100000'],
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'B': ['11110','10001','10001','11110','10001','10001','11110'],
    'C': ['01110','10001','10000','10000','10000','10001','01110'],
    'D': ['11110','10001','10001','10001','10001','10001','11110'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'F': ['11111','10000','10000','11110','10000','10000','10000'],
    'G': ['01110','10001','10000','10111','10001','10001','01111'],
    'H': ['10001','10001','10001','11111','10001','10001','10001'],
    'I': ['01110','00100','00100','00100','00100','00100','01110'],
    'J': ['00111','00010','00010','00010','00010','10010','01100'],
    'K': ['10001','10010','10100','11000','10100','10010','10001'],
    'L': ['10000','10000','10000','10000','10000','10000','11111'],
    'M': ['10001','11011','10101','10101','10001','10001','10001'],
    'N': ['10001','11001','10101','10011','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'P': ['11110','10001','10001','11110','10000','10000','10000'],
    'Q': ['01110','10001','10001','10001','10101','10010','01101'],
    'R': ['11110','10001','10001','11110','10100','10010','10001'],
    'S': ['01111','10000','10000','01110','00001','00001','11110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    'U': ['10001','10001','10001','10001','10001','10001','01110'],
    'V': ['10001','10001','10001','10001','10001','01010','00100'],
    'W': ['10001','10001','10001','10101','10101','10101','01010'],
    'X': ['10001','10001','01010','00100','01010','10001','10001'],
    'Y': ['10001','10001','01010','00100','00100','00100','00100'],
    'Z': ['11111','00001','00010','00100','01000','10000','11111'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    '·': ['00000','00000','00000','00100','00000','00000','00000'],
  };
  function drawPixelText(surface, text, x, y, color, scale, spacing, shadowColor, shadowOffset) {
    scale = scale || 1; spacing = spacing == null ? 1 : spacing;
    let cx = x;
    const chars = Array.from(String(text));
    if (shadowColor) {
      drawPixelText(surface, text, x + (shadowOffset || scale), y + (shadowOffset || scale), shadowColor, scale, spacing, null, 0);
    }
    for (const ch of chars) {
      const gl = PIXEL_GLYPHS[ch] || PIXEL_GLYPHS[ch.toUpperCase()] || PIXEL_GLYPHS['?'];
      const rows = gl.length, cols = gl[0].length;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (gl[r][c] === '1') surface.rect(cx + c * scale, y + r * scale, scale, scale, color);
      }
      cx += (cols + spacing) * scale;
    }
    return cx;
  }
  function pixelTextWidth(text, scale, spacing) {
    scale = scale || 1; spacing = spacing == null ? 1 : spacing;
    let w = 0;
    for (const ch of Array.from(String(text))) { const gl = PIXEL_GLYPHS[ch] || PIXEL_GLYPHS[ch.toUpperCase()] || PIXEL_GLYPHS['?']; w += (gl[0].length + spacing) * scale; }
    return Math.max(0, w - spacing * scale);
  }

  global.PixelCore = { Surface, parseColor, rng, drawPixelText, pixelTextWidth, PIXEL_GLYPHS };
})(window);
