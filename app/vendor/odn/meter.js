/* (Beta 7.81: not in the app any more, meternet.js reads the photo; kept for what it knows of segment digits, and with its test odn-power-meter-in-dbm-and-db.) G-eSAA · ODN: the number on a power meter's screen, read from a photo (beta 7.79; the owner, 25 Dec 2026: "add a opm photo or image reader for the result and to flag if the result is in dbm instead of dB").
   Offline, on the device. Two readers, and what they say together:
   - seg(): this file's own reader of segment digits (the seven bars of an LCD), which a text reader reads badly. It thresholds the picture in many ways, finds a row of digits of one height, reads each one by its
     bars, and takes what most of the ways agree on.
   - parse(): the words of the app's text reader (Tesseract, ML Kit in the Android app), for screens with printed letters, and for the unit: dBm or dB.
   join() gives { v: the number, u: 'dBm' | 'dB' | '' (not read), sure } or null. It is only ever suggested: a person accepts it (splpage.js).
   No DOM here: px is RGBA as a canvas gives it. Test: tests/regression/link-odn-meter-photo-read.spec.cjs and tests/odn-meter.test.cjs. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeMeter = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* the bars a b c d e f g of each digit, as bits 1 2 4 8 16 32 64; with the ways some meters draw 6, 7 and 9 */
  var BARS = { 63: '0', 6: '1', 91: '2', 79: '3', 102: '4', 109: '5', 125: '6', 124: '6', 7: '7', 39: '7', 127: '8', 111: '9', 103: '9' };
  var LOW = -80, TOP = 40;

  /** One channel of the picture, 0–255: 'l' as the eye sees it, or 'r' 'g' 'b' alone. */
  function gray(px, n, ch) { var g = new Uint8Array(n), o = ch === 'r' ? 0 : ch === 'g' ? 1 : 2; for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = ch === 'l' ? (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8 : px[j + o]; return g; }
  function integral(g, W, H) { var S = new Float64Array((W + 1) * (H + 1)); for (var y = 0; y < H; y++) { var r = 0; for (var x = 0; x < W; x++) { r += g[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + r; } } return S; }
  /** Ink: darker (or lighter) than the mean around it by the part k. w: half the window. */
  function ink(g, S, W, H, w, k, light) {
    var m = new Uint8Array(W * H), W1 = W + 1; for (var y = 0; y < H; y++) { var y0 = y > w ? y - w : 0, y1 = y + w + 1 < H ? y + w + 1 : H; for (var x = 0; x < W; x++) { var x0 = x > w ? x - w : 0, x1 = x + w + 1 < W ? x + w + 1 : W, a = (S[y1 * W1 + x1] - S[y0 * W1 + x1] - S[y1 * W1 + x0] + S[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0)), v = g[y * W + x]; m[y * W + x] = light ? (v - a > k * (255 - a) * 0.8 + 6 ? 1 : 0) : (a - v > k * a + 4 ? 1 : 0); } } return m;
  }
  /** m made fatter: by rx sideways, by ry up and down. */
  function fat(m, W, H, rx, ry) {
    var a = new Uint8Array(W * H), b = new Uint8Array(W * H), x, y, c, i; for (y = 0; y < H; y++) { c = -1e9; for (x = 0; x < W + rx; x++) { if (x < W && m[y * W + x]) c = x; i = x - rx; if (i >= 0 && c >= i - rx) a[y * W + i] = 1; } }
    for (x = 0; x < W; x++) { c = -1e9; for (y = 0; y < H + ry; y++) { if (y < H && a[y * W + x]) c = y; i = y - ry; if (i >= 0 && c >= i - ry) b[i * W + x] = 1; } } return b;
  }
  /** The pieces of f (8 neighbours): { L: each pixel's piece, B: [{ x0, y0, x1, y1, n: pixels of ink m in it }] }. */
  function pieces(f, m, W, H) {
    var L = new Int32Array(W * H), P = [0], find = function (a) { while (P[a] !== a) { P[a] = P[P[a]]; a = P[a]; } return a; }, n = 0, i, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (!f[i]) continue; var a = x ? L[i - 1] : 0, b = y ? L[i - W] : 0, c = x && y ? L[i - W - 1] : 0, d = y && x + 1 < W ? L[i - W + 1] : 0, q = a || b || c || d; if (!q) { P.push(++n); L[i] = n; continue; } q = find(q); if (a) { a = find(a); if (a < q) { P[q] = a; q = a; } else P[a] = q; } if (b) { b = find(b); if (b < q) { P[q] = b; q = b; } else P[b] = q; } if (c) { c = find(c); if (c < q) { P[q] = c; q = c; } else P[c] = q; } if (d) { d = find(d); if (d < q) { P[q] = d; q = d; } else P[d] = q; } L[i] = q; }
    var M = {}, B = []; for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (!L[i]) continue; var r = find(L[i]); L[i] = r; if (!m[i]) continue; var o = M[r]; if (!o) { o = M[r] = { id: r, x0: x, x1: x, y0: y, y1: y, n: 0 }; B.push(o); } if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y > o.y1) o.y1 = y; o.n++; }
    B.forEach(function (o) { o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; o.cx = (o.x0 + o.x1) / 2; o.cy = (o.y0 + o.y1) / 2; }); return { L: L, B: B };
  }
  /** Where rows of digits may be: [{ cx, cy: a digit's middle, x0, x1, h, slope, light, n }], the tallest first. g: the picture small enough to be looked at in many ways. */
  function places(g, W, H) {
    var S = integral(g, W, H), big = Math.max(W, H), out = [];
    [Math.round(big / 16), Math.round(big / 7)].forEach(function (w) { [0.1, 0.22, 0.36].forEach(function (k) { [false, true].forEach(function (light) { var m = ink(g, S, W, H, w, k, light); [[1, 1], [2, 3], [2, 6], [3, 9]].forEach(function (r) {
      var B = pieces(fat(m, W, H, r[0], r[1]), m, W, H).B.filter(function (o) { return o.h >= Math.max(11, H * 0.018) && o.h <= H * 0.7 && o.w <= 1.1 * o.h && o.n > 0.06 * o.w * o.h; }).sort(function (a, b) { return b.h - a.h; }).slice(0, 70), used = {};
      B.forEach(function (a) {
        if (used[a.id] || a.w < 0.3 * a.h) return; var M = B.filter(function (b) { var dx = Math.abs(b.cx - a.cx); return b === a || (!used[b.id] && b.h <= 1.12 * a.h && b.h >= (b.w < 0.4 * b.h ? 0.66 : 0.84) * a.h && Math.abs(b.cy - a.cy) < 0.1 * a.h + 0.2 * dx); }).sort(function (p, q) { return p.cx - q.cx; }), i = M.indexOf(a), lo = i, hi = i;
        while (lo > 0 && M[lo].x0 - M[lo - 1].x1 < 1.1 * a.h) lo--; while (hi < M.length - 1 && M[hi + 1].x0 - M[hi].x1 < 1.1 * a.h) hi++; M = M.slice(lo, hi + 1); if (M.length < 2 || M.length > 7) return; M.forEach(function (b) { used[b.id] = 1; });
        var full = M.filter(function (b) { return b.h >= 0.9 * a.h; }), n = full.length, mx = full.reduce(function (t, b) { return t + b.cx; }, 0) / n, my = full.reduce(function (t, b) { return t + b.cy; }, 0) / n, sxy = 0, sxx = 0; full.forEach(function (b) { sxy += (b.cx - mx) * (b.cy - my); sxx += (b.cx - mx) * (b.cx - mx); }); var sl = sxx ? sxy / sxx : 0; if (Math.abs(sl) > 0.36) return;
        var hs = full.map(function (b) { return b.h; }).sort(function (p, q) { return p - q; }); out.push({ cx: mx, cy: my, x0: M[0].x0, x1: M[M.length - 1].x1, h: hs[n >> 1], slope: sl, light: light, n: M.length }); });
    }); }); }); });
    /* the same row found in more than one way: once, with the most of its digits */
    var L = []; out.sort(function (a, b) { return b.n - a.n || b.h - a.h; }).forEach(function (o) { var q = L.filter(function (p) { return p.light === o.light && Math.abs(p.h - o.h) < 0.14 * p.h && Math.abs(o.cy - p.cy - p.slope * (o.cx - p.cx)) < 0.25 * p.h && o.x1 > p.x0 - p.h && o.x0 < p.x1 + p.h; })[0]; if (q) { q.x0 = Math.min(q.x0, o.x0); q.x1 = Math.max(q.x1, o.x1); q.k++; if (q.S.length < 3 && Math.abs(q.S[0] - o.slope) > 0.02) q.S.push(o.slope); } else { o.k = 1; o.S = [o.slope]; L.push(o); } }); return L.filter(function (o) { return o.k > 1 || o.n > 2; }).sort(function (a, b) { return b.h - a.h; }).slice(0, 14);
  }
  var Z = 56;                                                                                                                              /* a digit's height in the strip it is read from */
  /** The strip of the picture where the row P is, straight, its digits Z high, with room on each side: { g, W, H, y0: the digits' top }. k: the full picture's pixels for one of the small one's. */
  function strip(g, W, H, P, k, slope) {
    var h = P.h * k, f = h / Z, c = 1 / Math.sqrt(1 + slope * slope), s = slope * c, L = (P.x0 - P.cx) * k / c - 1.7 * h, R = (P.x1 - P.cx) * k / c + 1.7 * h, w = Math.min(900, Math.round((R - L) / f)), hh = Math.round(Z * 1.7), o = new Uint8Array(w * hh), cx = P.cx * k, cy = P.cy * k, y, x;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) { var u = L + (x + 0.5) * f, v = (y + 0.5 - hh / 2) * f, a = cx + u * c - v * s, b = cy + u * s + v * c, xi = Math.floor(a), yi = Math.floor(b); if (xi < 0) xi = 0; if (yi < 0) yi = 0; if (xi > W - 2) xi = W - 2; if (yi > H - 2) yi = H - 2; if (f > 1.6) { var n = 0, t = 0, q = Math.round(f / 2); for (var j = -q; j <= q; j++) for (var i = -q; i <= q; i++) { var X = xi + i, Y = yi + j; if (X >= 0 && Y >= 0 && X < W && Y < H) { t += g[Y * W + X]; n++; } } o[y * w + x] = t / n; } else { var p = Math.min(1, Math.max(0, a - xi)), r = Math.min(1, Math.max(0, b - yi)), z = yi * W + xi; o[y * w + x] = (g[z] * (1 - p) + g[z + 1] * p) * (1 - r) + (g[z + W] * (1 - p) + g[z + W + 1] * p) * r; } }
    return { g: o, W: w, H: hh, L: L, f: f };
  }
  /** How far each pixel is from the screen behind it (its glare and shade taken out), 0–255. */
  function apart(T, light, r) {
    var W = T.W, H = T.H, g = T.g, n = W * H, a = new Uint8Array(n), b = new Uint8Array(n), x, y, i, q; var ext = function (p, s, x0, m) { var v = light ? 255 : 0; for (var j = -r; j <= r; j++) { var z = x0 + j; if (z >= 0 && z < m) { var t = p[s(z)]; if (light ? t < v : t > v) v = t; } } return v; };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) a[y * W + x] = ext(g, function (z) { return y * W + z; }, x, W); for (x = 0; x < W; x++) for (y = 0; y < H; y++) b[y * W + x] = ext(a, function (z) { return z * W + x; }, y, H);
    var S = integral(b, W, H), W1 = W + 1, o = new Uint8Array(n); for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1); i = y * W + x; q = (S[y1 * W1 + x1] - S[y0 * W1 + x1] - S[y1 * W1 + x0] + S[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0)); q = light ? g[i] - q : q - g[i]; o[i] = q > 0 ? q : 0; } return o;
  }
  /** The digits of a strip with ink m, leaning by s; pieces nearer than join (of a digit's height) are one digit: { text, dot, lo, hi: its columns } or null. A digit that cannot be read, or one standing beside the row unread: null, never a shorter number. */
  function cells(m, C, W, H, s, join) {
    var mid = H / 2, B = C.B.filter(function (o) { return o.n >= 5 && o.y1 > H * 0.12 && o.y0 < H * 0.88; }).map(function (o) { return { o: o, x0: 1e9, x1: -1e9 }; }), by = {}, x, y; B.forEach(function (b) { by[b.o.id] = b; });
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var q = m[y * W + x] && by[C.L[y * W + x]]; if (q) { var u = x + s * (y - mid); if (u < q.x0) q.x0 = u; if (u > q.x1) q.x1 = u; } }
    B = B.filter(function (b) { return b.o.h < H * 0.9 || b.x1 - b.x0 < Z; }); var small = function (b) { var o = b.o; return o.w <= 0.24 * Z && o.h <= 0.22 * Z && o.w / o.h < 2.2 && o.h / o.w < 1.8 && o.cy > mid + 0.34 * Z && o.n > 0.45 * o.w * o.h; }, D = B.filter(small), A = B.filter(function (b) { return !small(b); }).sort(function (a, b) { return a.x0 - b.x0; }), K = [];
    A.forEach(function (b) { var k = K[K.length - 1]; if (k && b.x0 - k.x1 < join * Z) { k.x1 = Math.max(k.x1, b.x1); k.y0 = Math.min(k.y0, b.o.y0); k.y1 = Math.max(k.y1, b.o.y1); k.P.push(b.o.id); } else K.push({ x0: b.x0, x1: b.x1, y0: b.o.y0, y1: b.o.y1, P: [b.o.id] }); });
    var tall = K.filter(function (k) { var h = k.y1 - k.y0 + 1; return h > 0.86 * Z && h < 1.2 * Z && k.x1 - k.x0 < 0.8 * Z && k.x1 - k.x0 > 0.33 * Z; }); if (!tall.length) return null; var md = function (L) { L.sort(function (a, b) { return a - b; }); return L[L.length >> 1]; }, top = md(tall.map(function (k) { return k.y0; })), bot = md(tall.map(function (k) { return k.y1; })), h = bot - top + 1;
    var read1 = function (k) {
      var w = k.x1 - k.x0 + 1, own = {}; k.P.forEach(function (i) { own[i] = 1; }); if (k.y0 < top - 0.1 * h || k.y1 > bot + 0.1 * h) return ''; var at = function (u, v) { var yy = Math.round(top + v * (h - 1)), xx = Math.round(k.x0 + u * (w - 1) - s * (yy - mid)), i = yy * W + xx; return yy >= 0 && yy < H && xx >= 0 && xx < W && m[i] && own[C.L[i]]; };
      var bar = function (ua, ub, va, vb, flat) { var c = 0; for (var i = 0; i < 9; i++) { var t = (i + 0.5) / 9, hit = 0; for (var j = 0; j <= 12 && !hit; j++) hit = flat ? at(ua + t * (ub - ua), va + j / 12 * (vb - va)) : at(ua + j / 12 * (ub - ua), va + t * (vb - va)); if (hit) c++; } return c / 9; };
      if (w < 0.33 * h) return k.y0 < top + 0.26 * h && k.y1 > bot - 0.26 * h && bar(0, 1, 0.22, 0.38) > 0.7 && bar(0, 1, 0.62, 0.78) > 0.7 ? '1' : ''; if (w < 0.36 * h || w > 0.78 * h) return '';
      var V = [bar(0.32, 0.68, 0, 0.2, 1), bar(0.68, 1, 0.2, 0.38), bar(0.68, 1, 0.62, 0.8), bar(0.32, 0.68, 0.8, 1, 1), bar(0, 0.32, 0.62, 0.8), bar(0, 0.32, 0.2, 0.38), bar(0.32, 0.68, 0.39, 0.61, 1)], bits = 0, bad = 0; V.forEach(function (v, i) { if (v >= 0.56) bits |= 1 << i; if (v > 0.3 && v < 0.7) bad++; }); return bad > 1 ? '' : BARS[bits] || '';
    };
    K.forEach(function (k) { var hh = k.y1 - k.y0 + 1; k.w = k.x1 - k.x0 + 1; k.c = hh > 0.52 * h ? read1(k) : ''; /* (a 1 and a 4 have no bar across the top or the bottom: shorter) */ k.min = !k.c && hh <= 0.27 * h && k.w >= 0.16 * h && k.w <= 0.75 * h && k.w > 1.3 * hh && Math.abs((k.y0 + k.y1) / 2 - (top + bot) / 2) < 0.16 * h; k.h = hh; });
    /* the longest run of digits read */
    var best = null, i = 0; while (i < K.length) { if (!K[i].c) { i++; continue; } var j = i; while (j + 1 < K.length && K[j + 1].c && K[j + 1].x0 - K[j].x1 < 0.8 * h) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j + 1; } if (!best || best[1] - best[0] < 1 || best[1] - best[0] > 4) return null;
    var a = best[0], z = best[1], L = K[a - 1], N = K[z + 1], t = '', dots = 0; if (L && !L.min && K[a].x0 - L.x1 < 0.75 * h && L.h > 0.35 * h) return null; if (N && N.x0 - K[z].x1 < 0.7 * h && N.h > 0.5 * h) return null;
    for (i = a; i <= z; i++) { t += K[i].c; if (i < z) { var lo = K[i].x1 - 0.18 * h, hi = K[i + 1].x0 + 0.2 * h, p = D.filter(function (d) { var c = (d.x0 + d.x1) / 2; return c > lo && c < hi && Math.abs(d.o.y1 - bot) < 0.14 * h; }); if (p.length) { t += '.'; dots++; } } }
    if (dots > 1) return null; return { text: (L && L.min && K[a].x0 - L.x1 < 0.95 * h ? '-' : '') + t, dot: !!dots, lo: K[a].x0, hi: K[z].x1, bars: K.slice(a, z + 1).filter(function (k) { return k.c !== '1' && k.P.length > 1; }).length };
  }
  /** A number a power meter can show, from digits as read: { v, d: its decimals, dot } or null. Without its point: two decimals, as they show it (dot: false, less sure). */
  function value(t) {
    var neg = /^[-\u2212\u2013]/.test(t), s = t.replace(/^[-\u2212\u2013]/, ''), m = /^(\d{1,2})\.(\d{1,3})$/.exec(s), v = null, dot = true; if (m) v = +(m[1] + '.' + m[2]); else if (/^\d{3,4}$/.test(s)) { dot = false; v = +(s.slice(0, -2) + '.' + s.slice(-2)); } else return null;
    v = neg ? -v : v; return v < LOW || v > TOP ? null : { v: v, d: m ? m[2].length : 2, dot: dot };
  }
  /** The segment digits of a photo: { v, dot, text, box, h, slope, at, bars: they are in pieces, as bars are, sure } or null; the largest digits of the screen that can be read. */
  function seg(px, W, H) {
    var big = Math.max(W, H), k = Math.max(1, big / 640), one = function (ch) {
      var g = gray(px, W * H, ch), w = Math.round(W / k), h = Math.round(H / k), q = g; if (k > 1) { q = new Uint8Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var x0 = Math.floor(x * k), x1 = Math.max(x0 + 1, Math.min(W, Math.floor((x + 1) * k))), y0 = Math.floor(y * k), y1 = Math.max(y0 + 1, Math.min(H, Math.floor((y + 1) * k))), t = 0, n = 0; for (var b = y0; b < y1; b++) for (var a = x0; a < x1; a++) { t += g[b * W + a]; n++; } q[y * w + x] = t / n; } }
      return places(q, w, h).map(function (P) { return look(g, W, H, P, k); }).filter(Boolean);
    }, L = one('l'); if (!L.length) L = one('r'); if (!L.length) L = one('b'); if (!L.length) return null;
    var top = Math.max.apply(null, L.map(function (o) { return o.h; })); L = L.filter(function (o) { return o.h > 0.72 * top; }).sort(function (a, b) { return b.sure - a.sure; }); return L[0];
  }
  /** The rows of a photo where the reading can be, each cut out clean for a text reader (printed digits: a color screen): [{ px (RGBA, black on white, straight), W, H }], the tallest first. */
  function lines(px, W, H) {
    var big = Math.max(W, H), k = Math.max(1, big / 640), g = gray(px, W * H, 'l'), q = g, w = W, h = H; if (k > 1) { w = Math.round(W / k); h = Math.round(H / k); q = new Uint8Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) q[y * w + x] = g[Math.min(H - 1, Math.floor((y + 0.5) * k)) * W + Math.min(W - 1, Math.floor((x + 0.5) * k))]; }
    return places(q, w, h).filter(function (P) { return P.n > 2; }).sort(function (a, b) { return b.h * Math.min(5, b.n) - a.h * Math.min(5, a.n); }).slice(0, 4).map(function (P) {
      var T = strip(g, W, H, P, k, P.S[0]), d = apart(T, P.light, Math.round(Z * 0.2)), hist = new Uint32Array(256), i, c = 0, D = 0; for (i = 0; i < d.length; i++) hist[d[i]]++; for (i = 255; i >= 0 && c < d.length * 0.03; i--) { c += hist[i]; D = i; } if (D < 14) return null;
      var o = new Uint8ClampedArray((T.W + 24) * (T.H + 24) * 4); o.fill(255); for (var y = 0; y < T.H; y++) for (var x = 0; x < T.W; x++) { var e = 255 - Math.max(0, Math.min(255, (d[y * T.W + x] / D - 0.25) / 0.5 * 255)), j = ((y + 12) * (T.W + 24) + x + 12) * 4; o[j] = o[j + 1] = o[j + 2] = e; } var c1 = Math.sqrt(1 + P.S[0] * P.S[0]); return { px: o, W: T.W + 24, H: T.H + 24, h: P.h * k, at: { cx: P.cx * k, cy: P.cy * k, slope: P.S[0], u0: (P.x0 - P.cx) * k * c1, u1: (P.x1 - P.cx) * k * c1, light: P.light } }; }).filter(Boolean);
  }
  /** What two or more of several readings (parse()) say alike, else null: one alone can have a digit wrong. */
  function agree(P) {
    var N = {}; P.filter(Boolean).forEach(function (p) { var k = Math.round(Math.abs(p.v) * 1000), o = N[k] = N[k] || { n: 0, p: p, by: {}, neg: 0 }; o.n++; if (p.v < 0) o.neg++; if (p.by) o.by[p.by] = (o.by[p.by] || 0) + 1; }); var L = Object.keys(N).map(function (k) { return N[k]; }).sort(function (a, b) { return b.n - a.n; }); if (!L.length || L[0].n < 2 || (L[1] && L[1].n * 2 > L[0].n)) return null;
    var a = L[0], u = Object.keys(a.by), by = u.length === 1 && a.by[u[0]] > 1 ? u[0] : ''; return { v: a.neg ? -Math.abs(a.p.v) : a.p.v, u: by, by: by, dot: true, conf: a.n > 2 && !L[1] ? 90 : 70 };
  }
  /** One row looked at closely, in many ways: what most of them read. */
  function look(g, W, H, P, k) {
    var T = {}, n = 0, most = 0; P.S.forEach(function (sl) { var R = strip(g, W, H, P, k, sl), d = apart(R, P.light, Math.round(Z * 0.16)), hist = new Uint32Array(256), i, c = 0, D = 0; for (i = 0; i < d.length; i++) hist[d[i]]++; for (i = 255; i >= 0 && c < d.length * 0.03; i--) { c += hist[i]; D = i; } if (D < 14) return;
      [0.3, 0.4, 0.5, 0.6, 0.7].forEach(function (al) { var m = new Uint8Array(d.length), t = al * D; for (var j = 0; j < d.length; j++) m[j] = d[j] > t ? 1 : 0; var C = pieces(m, m, R.W, R.H); most++; var here = {}; [0, 0.05, 0.1, 0.15, 0.2, 0.25, -0.05].forEach(function (s) { [0.05, 0.09, 0.13].forEach(function (join) { var q = cells(m, C, R.W, R.H, s, join), v = q && value(q.text); if (!v) return; q.at = { cx: P.cx * k, cy: P.cy * k, slope: sl, u0: R.L + q.lo * R.f, u1: R.L + q.hi * R.f, light: P.light }; var key = q.text.replace('-', ''), o = T[key] = T[key] || { n: 0, all: 0, minus: 0, bars: 0, x: v, q: q }; o.all++; if (q.bars) o.bars++; if (q.text[0] === '-') o.minus++; if (here[key]) return; here[key] = 1; o.n++; n++; }); }); }); });
    var L = Object.keys(T).map(function (t) { var o = T[t]; o.t = t; o.p = o.n * (o.x.dot ? 1 : 0.4) * (o.x.d === 2 ? 1 : 0.4); return o; }).sort(function (a, b) { return b.p - a.p; }); if (!L.length) return null;
    var a = L[0], all = L.reduce(function (t, o) { return t + o.p; }, 0), neg = a.minus * 2 >= a.all; return { v: neg ? -Math.abs(a.x.v) : Math.abs(a.x.v), dot: a.x.dot, text: (neg ? '-' : '') + a.t, h: P.h * k, slope: P.slope, at: a.q.at, bars: a.bars * 4 > a.all, box: { x0: P.x0 * k, x1: P.x1 * k, y0: (P.cy - P.h / 2) * k, y1: (P.cy + P.h / 2) * k }, sure: a.p / all * Math.min(1, a.n / Math.max(3, most / P.S.length * 0.6)) * (a.x.dot ? 1 : 0.6) * (a.x.d === 2 ? 1 : 0.5) };
  }

  var UNIT = /(^|[^a-z])[dcao0]\s?[b83&](\s?(?:m|rn|nn|in|n|r\u0131|w))?(?![a-z0-9])/i;
  /** The unit in words: 'dBm', 'dB' or ''. */
  function unitOf(s) { var m = UNIT.exec(String(s || '').replace(/[\u2212\u2013]/g, '-').replace(/(\d)([dc][b8])/gi, '$1 $2')); return !m ? '' : m[2] ? 'dBm' : 'dB'; }
  /** The lines of a text reader ([{ text, conf 0–100, h: how tall (when known) }]): the number and its unit: { v, u, by: the unit right after it, dot, conf } or null. The line of a reference (REF) is not the reading. */
  function parse(lines) {
    var L = (lines || []).map(function (l) { return { t: String(l.text || '').replace(/[\u2212\u2013\u2014_~]/g, '-').replace(/(\d)\s*[,\u00b7]\s*(\d)/g, '$1.$2').replace(/(\d)\s+\.\s*(\d)/g, '$1.$2').replace(/(\d)\.\s+(\d)/g, '$1.$2').replace(/(\.\d\d)[4q](?=\s?[B8]\s?(?:m|rn|nn)?(?![\d.]))/g, '$1 d'), /* (29.54 dB read as 29.544B: the 4 is the d of its unit) */ c: l.conf == null ? 60 : +l.conf, h: +l.h || 0 }; }), N = [], u = '';
    L.forEach(function (l, i) { var ref = /\bre?f|REF|limit|lim\b|thres/i.test(l.t), re = /(-?)\s?(\d{1,2}\.\d{1,3})(?!\d)/g, m; while ((m = re.exec(l.t))) { var x = value((m[1] ? '-' : '') + m[2]); if (x && (x.d < 3 || unitOf(l.t.slice(re.lastIndex, re.lastIndex + 8))) /* a third decimal with no unit after it can be the unit's d */ && !/^\s*(?:km|v\b|%|hz|khz|nm|[nu]w)/i.test(l.t.slice(re.lastIndex))) N.push({ v: x.v, u: unitOf(l.t.slice(re.lastIndex, re.lastIndex + 8)) || '', c: l.c, h: l.h, i: i, ref: ref }); } });
    var A = N.filter(function (x) { return !x.ref; }); if (!A.length) return null; A.sort(function (a, b) { return (b.h - a.h) * (Math.abs(b.h - a.h) > 0.2 * Math.max(a.h, b.h) ? 1 : 0) || (b.u ? 1 : 0) - (a.u ? 1 : 0) || b.c - a.c; }); var a = A[0], by = a.u; u = a.u;
    if (!u) { var near = L.map(function (l, i) { return { u: /\bre?f|limit/i.test(l.t) || N.some(function (x) { return x.i === i && x.i !== a.i; }) ? '' : unitOf(l.t), d: Math.abs(i - a.i) }; }).filter(function (x) { return x.u; }).sort(function (p, q) { return p.d - q.d; })[0]; u = near ? near.u : ''; } return { v: a.v, u: u, by: by, dot: true, conf: a.c };
  }
  /** The unit in the lines of a reader that says where they are ([{ text, x, y, w, h }]), the one nearest the digits s of seg(); a line of the reference or a key (dBm/dB) is not it. */
  function unitNear(L, s) {
    var b = s.box, cx = b.x1, cy = (b.y0 + b.y1) / 2; return L.map(function (l) { var u = /\bre?f|limit|db\s*m?\s*\/\s*db/i.test(l.text) ? '' : unitOf(l.text), dx = Math.max(0, l.x - cx, cx - (l.x + l.w)), dy = Math.max(0, l.y - b.y1, b.y0 - (l.y + l.h)); return { u: u, d: dx + 2 * dy }; }).filter(function (x) { return x.u && x.d < 5 * s.h; }).sort(function (p, q) { return p.d - q.d; }).map(function (x) { return x.u; })[0] || '';
  }
  /** The words round the digits s of seg(), cut out one by one for a text reader: [{ px (RGBA, black on white, straight), W, H, side: 1 right after the last digit | 0 above or below, n: its letters, wide: its width
      over its height }], the likeliest unit first. */
  function words(px, W, H, s) {
    var g = gray(px, W * H, 'l'), A = s.at, h = s.h, F = 132 / h, c = 1 / Math.sqrt(1 + A.slope * A.slope), sn = A.slope * c, x0 = A.u0 - 0.3 * h, w = Math.min(1500, Math.round((A.u1 + 2.6 * h - x0) * F)), hh = Math.round(3.3 * h * F), T = new Uint8Array(w * hh), x, y, i;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) { var u = x0 + x / F, v = (y - hh / 2) / F, a = A.cx + u * c - v * sn, b = A.cy + u * sn + v * c, xi = Math.min(W - 2, Math.max(0, Math.floor(a))), yi = Math.min(H - 2, Math.max(0, Math.floor(b))), p = Math.min(1, Math.max(0, a - xi)), r = Math.min(1, Math.max(0, b - yi)), z = yi * W + xi; T[y * w + x] = (g[z] * (1 - p) + g[z + 1] * p) * (1 - r) + (g[z + W] * (1 - p) + g[z + W + 1] * p) * r; }
    var d = apart({ g: T, W: w, H: hh }, A.light, 11), hist = new Uint32Array(256), n = 0, D = 0, dx = Math.round((A.u1 - x0) * F), mid = hh / 2; for (y = Math.round(mid - 66); y < mid + 66; y++) for (x = 0; x < Math.min(w, dx); x++) { hist[d[y * w + x]]++; n++; } i = 0; for (D = 255; D > 0 && i < n * 0.05; D--) i += hist[D]; if (D < 14) return [];
    var m = new Uint8Array(w * hh); for (i = 0; i < m.length; i++) m[i] = d[i] > 0.42 * D ? 1 : 0; var B = pieces(m, m, w, hh).B.filter(function (o) { return o.h >= 15 && o.h <= 80 && o.w >= 4 && o.w <= 170 && o.n > 0.12 * o.w * o.h && (o.x0 > dx - 4 || o.y1 < mid - 66 + 8 || o.y0 > mid + 66 - 8) && o.x1 < w - 2; }).sort(function (a, b) { return a.x0 - b.x0; }), K = [];
    B.forEach(function (o) { var k = K.filter(function (q) { var t = Math.max(q.h, o.h); return o.x0 - q.x1 < 0.5 * t && Math.min(q.y1, o.y1) - Math.max(q.y0, o.y0) > 0.5 * Math.min(q.y1 - q.y0, o.h); })[0]; if (k) { k.x1 = Math.max(k.x1, o.x1); k.y0 = Math.min(k.y0, o.y0); k.y1 = Math.max(k.y1, o.y1); k.h = Math.max(k.h, o.h); k.n++; } else K.push({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, h: o.h, n: 1 }); });
    return K.map(function (k) { k.w = k.x1 - k.x0 + 1; k.hh = k.y1 - k.y0 + 1; k.side = k.x0 > dx - 4 && k.y1 > mid - 80 && k.y0 < mid + 80 ? 1 : 0; k.d = k.side ? k.x0 - dx : 200 + Math.abs((k.y0 + k.y1) / 2 - mid) + Math.max(0, k.x0 - dx); return k; }).filter(function (k) { return k.w / k.hh > 1 && k.w / k.hh < (k.side ? 4.2 : 9) && k.d < 420; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5).map(function (k) {
      var q = 44 / k.hh, W2 = Math.round(k.w * q) + 40, H2 = 84, o = new Uint8ClampedArray(W2 * H2 * 4); o.fill(255); for (var y = 0; y < 44; y++) for (var x = 0; x < W2 - 40; x++) { var a = k.x0 + x / q, b = k.y0 + y / q, xi = Math.min(w - 2, Math.floor(a)), yi = Math.min(hh - 2, Math.floor(b)), p = a - xi, r = b - yi, z = yi * w + xi, v = (d[z] * (1 - p) + d[z + 1] * p) * (1 - r) + (d[z + w] * (1 - p) + d[z + w + 1] * p) * r, e = 255 - Math.max(0, Math.min(255, (v / D - 0.2) / 0.5 * 255)), i = ((y + 20) * W2 + x + 20) * 4; o[i] = o[i + 1] = o[i + 2] = e; }
      return { px: o, W: W2, H: H2, side: k.side, n: k.n, wide: k.w / k.hh }; });
  }
  /** The unit a word of words() is, by what a text reader makes of it (t) and by its shape: dB is two letters, dBm three; where the two do not agree it is not read. */
  function unitWord(k, t) { if (/\d{2}|\/|ref|lim/i.test(String(t).replace(/^[\s.,:;|]*[dc][b8]/i, ''))) return ''; var u = unitOf(t), three = k.wide > 2.15; return !u ? '' : u === 'dBm' ? (three || k.n > 2 ? 'dBm' : '') : !three && k.n < 3 ? 'dB' : ''; }
  /** What the readers say together: s: seg(); t: agree() of the text reader, on the same row; u: the unit beside the digits. Alike: sure. Not alike: the text reader where the digits are printed and it says so
      each time, else nothing: a wrong number is worse than none. */
  function join(s, t, u) {
    var eq = s && t && Math.round(Math.abs(s.v) * 1000) === Math.round(Math.abs(t.v) * 1000), o = function (x, sure) { return { v: x.v, u: u || (x === t && t.by) || '', sure: sure }; };
    if (eq) return o(s.v < 0 ? s : t, true); if (s && t) return !s.bars && t.conf >= 90 ? o(t, false) : s.bars && s.sure >= 0.95 && t.conf < 90 ? o(s, false) : null; if (s) return s.sure >= (s.bars ? 0.3 : 0.75) ? o(s, s.bars && s.sure >= 0.8) : null; return t ? o(t, t.conf >= 90) : null;
  }
  return { seg: seg, parse: parse, unitOf: unitOf, unitNear: unitNear, words: words, unitWord: unitWord, lines: lines, agree: agree, value: value, join: join };
});
