/* Code-generated pixel UI icons (16x16 logical pixels) used by HUD, party strip, minimap and battle UI. */
(function (global) {
  'use strict';
  const { Surface } = global.PixelCore;
  const P = {
    gold: '#e7b95e', goldLight: '#ffe89c', goldDark: '#a57536', ink: '#102b2d', cream: '#fff1cf', creamDark: '#d7ba8b',
    leaf: '#96c573', leafLight: '#d2e69d', leafDark: '#4b7d55', teal: '#3a7f7c', tealDark: '#1f4e52', tealLight: '#83c2ae',
    blue: '#8cc3ee', blueDark: '#4875ad', blueLight: '#d7effb', pink: '#f2a3a2', skin: '#ffdcb9', skinShade: '#e3b28b',
    hair: '#6e4533', hairDark: '#4a2d25', hairLight: '#a77450', rose: '#e28b78', white: '#fffaf0', shadow: '#5c4537'
  };
  function icon(draw) { const S = new Surface(16, 16); draw(S, P); return S.toDataURL(); }
  function generate() {
    const out = {};
    out.star = icon(function (S, c) {
      S.ellipse(8, 8, 7, 7, c.goldDark); S.ellipse(8, 8, 6, 6, c.ink);
      const pts = [[8, 1], [10, 6], [15, 8], [10, 10], [8, 15], [6, 10], [1, 8], [6, 6]];
      S.poly(pts, c.gold); S.poly([[8, 3], [9, 7], [13, 8], [9, 9], [8, 13], [7, 9], [3, 8], [7, 7]], c.goldLight);
      S.set(8, 7, c.goldDark); S.set(8, 8, c.goldDark); S.set(7, 8, c.goldDark); S.set(9, 8, c.goldDark); S.set(8, 9, c.goldDark); S.set(8, 8, c.white);
    });
    out.starEmpty = icon(function (S, c) {
      S.ellipse(8, 8, 7, 7, c.goldDark); S.ellipse(8, 8, 6, 6, c.ink);
      S.poly([[8, 2], [10, 6], [14, 8], [10, 10], [8, 14], [6, 10], [2, 8], [6, 6]], c.shadow);
      S.set(8, 5, c.goldDark); S.set(8, 6, c.goldDark); S.set(10, 8, c.goldDark); S.set(8, 10, c.goldDark); S.set(6, 8, c.goldDark);
    });
    out.leaf = icon(function (S, c) {
      S.poly([[13, 2], [7, 4], [3, 8], [2, 13], [7, 12], [11, 9], [13, 5]], c.leafDark);
      S.poly([[12, 3], [7, 5], [4, 8], [3, 12], [7, 11], [10, 8], [12, 5]], c.leaf);
      S.poly([[11, 4], [7, 5], [5, 8], [8, 7], [10, 6]], c.leafLight); S.line(4, 11, 11, 4, c.leafDark); S.set(7, 8, c.leafLight); S.set(8, 9, c.leafLight);
    });
    out.feather = icon(function (S, c) {
      S.poly([[13, 2], [7, 3], [3, 7], [2, 13], [5, 12], [9, 10], [12, 6]], c.blueDark);
      S.poly([[12, 3], [8, 4], [4, 8], [4, 11], [8, 9], [11, 6]], c.blue);
      S.poly([[11, 4], [8, 5], [6, 7], [9, 6], [11, 5]], c.blueLight); S.line(3, 13, 11, 4, c.blueDark); S.set(8, 8, c.blueLight); S.set(6, 10, c.blueLight); S.set(11, 12, c.gold); S.set(12, 12, c.goldLight); S.set(10, 13, c.goldDark);
    });
    out.voice = icon(function (S, c) {
      S.poly([[2, 6], [5, 6], [9, 3], [9, 13], [5, 10], [2, 10]], c.goldDark);
      S.poly([[3, 7], [5, 7], [8, 4], [8, 12], [5, 9], [3, 9]], c.goldLight); S.rect(5, 7, 2, 2, c.gold); S.set(5, 8, c.gold);
      S.line(11, 5, 12, 6, c.goldLight); S.line(12, 6, 12, 10, c.goldLight); S.line(12, 10, 11, 11, c.goldLight); S.set(11, 6, c.gold); S.set(11, 10, c.gold);
      S.line(13, 3, 14, 5, c.gold); S.line(14, 5, 14, 11, c.gold); S.line(14, 11, 13, 13, c.gold); S.set(13, 4, c.goldDark); S.set(13, 12, c.goldDark);
    });
    out.bag = icon(function (S, c) {
      S.rect(2, 6, 12, 8, c.ink); S.rect(3, 7, 10, 6, c.gold); S.rect(3, 7, 10, 2, c.goldLight); S.rect(3, 12, 10, 1, c.goldDark);
      S.line(5, 3, 11, 3, c.goldDark); S.line(5, 4, 5, 7, c.goldDark); S.line(11, 3, 11, 7, c.goldDark); S.line(5, 3, 11, 3, c.gold); S.set(5, 4, c.gold); S.set(11, 4, c.gold);
      S.rect(7, 8, 3, 3, c.goldDark); S.rect(8, 8, 1, 2, c.cream); S.set(7, 8, c.goldLight); S.set(9, 9, c.gold);
    });
    out.compass = icon(function (S, c) {
      S.ellipse(8, 8, 7, 7, c.goldDark); S.ellipse(8, 8, 6, 6, c.ink);
      S.ring(8, 8, 5.2, 5.2, 1, c.gold, 0.9); S.poly([[8, 2], [10, 6], [14, 8], [10, 10], [8, 14], [6, 10], [2, 8], [6, 6]], c.tealLight); S.poly([[8, 4], [9, 7], [12, 8], [9, 9], [8, 12], [7, 9], [4, 8], [7, 7]], c.white); S.ellipse(8, 8, 1.6, 1.6, c.rose); S.set(8, 8, c.goldLight);
    });
    out.portrait = icon(function (S, c) {
      // tiny Xuanxuan face portrait
      S.rect(0, 0, 16, 16, c.tealDark); S.dither(0, 0, 16, 8, c.teal, 0.3);
      S.ellipse(8, 8, 7, 7, c.ink); S.ellipse(8, 8, 6, 6, c.teal); S.ellipse(8, 9, 5.2, 5, c.hairDark); S.rect(4, 10, 8, 4, c.hairDark);
      S.ellipse(8, 8, 4.3, 4.2, c.out || c.ink); S.ellipse(8, 8.4, 3.6, 3.4, c.skin); S.rect(6, 6, 4, 1, c.hair); S.rect(5, 5, 6, 2, c.hair); S.rect(5, 7, 1, 3, c.hairDark); S.rect(10, 7, 1, 3, c.hairDark);
      S.rect(6, 8, 1, 2, c.ink); S.rect(9, 8, 1, 2, c.ink); S.set(6, 8, c.white); S.set(9, 8, c.white); S.set(5, 10, c.pink); S.set(10, 10, c.pink); S.rect(8, 11, 1, 1, c.rose); S.set(7, 11, c.rose); S.set(9, 11, c.rose);
      S.set(4, 8, c.goldLight); S.set(5, 8, c.gold); S.set(4, 9, c.gold); S.set(11, 8, c.goldLight); S.set(12, 9, c.gold); S.set(5, 5, c.hairLight); S.set(6, 4, c.hairLight);
    });
    out.sun = icon(function (S, c) {
      S.ellipse(8, 8, 4, 4, c.goldDark); S.ellipse(8, 8, 3.4, 3.4, c.gold); S.ellipse(8, 8, 2, 2, c.goldLight);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; S.line(8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, c.goldLight); }
      S.set(7, 6, c.white); S.set(8, 6, c.white);
    });
    out.dew = icon(function (S, c) {
      S.ellipse(8, 9, 5, 5, c.blueDark); S.ellipse(8, 9, 4.2, 4.2, c.blue); S.poly([[8, 2], [11, 7], [8, 6], [5, 7]], c.blueDark); S.poly([[8, 3], [10, 8], [8, 8], [6, 8]], c.blueLight); S.ellipse(6.5, 8, 1.6, 1.9, c.blueLight); S.ellipse(7, 8, 0.9, 1.5, c.white); S.set(10, 11, c.blueDark); S.set(9, 12, c.blueDark);
    });
    return out;
  }
  function apply() {
    const map = generate();
    document.querySelectorAll('img[data-px-icon]').forEach(function (img) {
      const key = img.getAttribute('data-px-icon');
      if (map[key]) img.src = map[key];
    });
    return map;
  }
  global.PixelIcons = { generate, apply };
})(window);
