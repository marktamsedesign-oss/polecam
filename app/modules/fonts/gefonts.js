/* G-eSAA: the fonts of the plan PDF and of the Drawing (beta 7.57, the template's text styles).
   The owner: "The template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text
   styles define it." Before, every TrueType font was one of the PDF's own (Helvetica, Times, Courier) and an SHX font was Helvetica at the
   Hershey simplex's widths with a thicker outline. Now:
   - ONE MAP for the PDF (dxfpdf.js) and the Drawing (app.js): look(file, family, flags) says which bundled font a text style, an MTEXT's
     font code (\f, \F) or a font picked in Text format prints with, and whether that font is bundled or a stand-in (miss, as);
   - the bundled open fonts (modules/fonts/f1/*.ttf: see README.md there), their measures (fontdata.js): the widths a text is laid out with,
     the same on the page, in the worker and in the tests, whether or not the font files have arrived;
   - a TrueType font cut to the characters a PDF uses (cut), to be embedded in it;
   - the Hershey stroke fonts an SHX font is drawn with, as strokes (hText), in the PDF and on the Drawing's canvas;
   - the fonts loaded for the page (load: their bytes for the PDF, the FontFace API for the canvas).
   No screen, no storage; nothing here fails an export: a font that is not there is a stand-in, said once (note). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fontdata.js'));
  else root.GeFonts = factory(root.GeFontData);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const CAP = 0.718, HU = CAP / 21; // the capitals' height of a text in em (dxfpdf.js CAP); a Hershey unit in em (its capitals are 21 units high)
  const FAMS = D.fams, FACES = D.faces;

  /* ---------- the map ---------- */
  const norm = (nm) => String(nm || '').trim().toLowerCase().replace(/^.*[\\/]/, '').replace(/\.(ttf|ttc|otf)$/, '').replace(/[\s_-]+(?:bold|italic|oblique|regular|black|heavy)+\b/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const tight = (s) => s.replace(/ /g, ''); // (LiberationSerif-Regular.ttf, "Liberation Serif": the same font)
  /* A TrueType font by its family's or its file's name: [names, family (FAMS' index), width (a narrow font's), a stand-in said so].
     Each family prints the fonts it has the widths of (Liberation: Arial, Times New Roman, Courier New; Carlito: Calibri; Caladea: Cambria)
     or nearly (DejaVu Sans: Verdana, Tahoma). Arial Narrow: Liberation Sans Narrow's licence (GPL) keeps it out: Liberation Sans, narrowed. */
  const TT = [
    [/^(arialnarrow|arialn[bi]{0,2}|liberationsansnarrow|helveticanarrow)$/, 0, 0.82, true],
    [/^(arial|arialmt|arial(bd|bi|i)|arialunicodems|helvetica|helveticaneue|liberationsans|arimo|gesaasans)$/, 0, 1, false],
    [/^(timesnewroman|times|times(bd|bi|i)|timesnewromanps(mt)?|liberationserif|tinos|gesaaserif)$/, 1, 1, false],
    [/^(couriernew|courier|cour(bd|bi|i)?|couriernewps(mt)?|liberationmono|cousine|gesaamono)$/, 2, 1, false],
    [/^(calibri|calibri[biz]|carlito|gesaasansc)$/, 3, 1, false],
    [/^(cambria|cambria[biz]|cambriamath|caladea|gesaaserifc)$/, 4, 1, false],
    [/^(verdana|verdana[biz]|dejavusans|bitstreamverasans|gesaasansv)$/, 5, 1, false],
    [/^(tahoma|tahomabd)$/, 5, 0.88, false],
  ];
  /** A TrueType font's family: { fam, nw (a narrow one's width), miss (not bundled: its nearest family, as before) } */
  function ttOf(nm) {
    const s = norm(nm); if (!s) return { fam: 0 };
    for (const [re, fam, nw, miss] of TT) if (re.test(tight(s))) return { fam, ...(nw !== 1 ? { nw } : {}), ...(miss ? { miss: true } : {}) };
    if (/narrow|condensed|^arialn|\bcn\b/.test(s)) return { fam: 0, nw: 0.82, miss: true };
    if (/mono|^cour|courier|consol|lucida ?console|^lucon/.test(s)) return { fam: 2, miss: true };
    if (/serif|^times|georgia|garamond|^gara|cambria|^constan|book ?antiqua|^bookos|palatino|^pala|century|bookman|^nimbus ?rom|roman$/.test(s) && !/sans/.test(s)) return { fam: 1, miss: true };
    return { fam: 0, miss: true };
  }
  /* An SHX font: the Hershey font it is drawn with (D.hershey's index). simplex, romans, txt, isocp, monotxt: the simplex roman (monotxt: each
     letter as wide as the text is high); romand: the duplex; romanc, complex: the complex; romant: the triplex; italic, italicc, italict;
     scripts, scriptc; gothice. Any other: the simplex, said so. */
  const SHX = [[/^(simplex|romans|txt|isocp\d?|isoct\d?|monotxt)$/, 0], [/^romand$/, 1], [/^(romanc|complex)$/, 2], [/^romant$/, 3], [/^(italic|italicc)$/, 4], [/^italict$/, 5], [/^scripts$/, 6], [/^scriptc$/, 7], [/^gothice$/, 8]];
  const HNAME = D.hershey.map((h) => `Hershey ${h.id === 'italict' ? 'italic triplex' : h.id === 'scriptc' ? 'script complex' : h.id}`);
  function shxOf(file) {
    const s = String(file || '').trim().toLowerCase().replace(/^.*[\\/]/, '').replace(/\.shx$/, '');
    for (const [re, hx] of SHX) if (re.test(s)) return { hx, ...(s === 'monotxt' ? { mo: 1 } : {}) };
    return { hx: 0, miss: true };
  }
  const famName = (f) => (f && f.x ? HNAME[f.hx || 0] : `${FAMS[(f && f.fam) || 0].name}${f && f.nw && f.nw < 1 ? ' narrowed' : ''}`);
  /** A font as a text style names it: its font file (.ttf, .shx; DXF 3), its TrueType family (the ACAD xdata's 1000) and flags (1071: bold
   *  0x2000000, italic 0x1000000). Returns { f: { b, i, x, fam, nw, hx, mo } (what the text is drawn with), font (its name), as (the bundled
   *  font it is drawn with), miss (true: not bundled, a stand-in) }. */
  function look(file, family, flags) {
    file = String(file || '').trim(); family = String(family || '').trim(); const fl = flags | 0;
    const x = !family && (/\.shx$/i.test(file) || (!!file && !/\.\w+$/.test(file)));
    if (x) { const h = shxOf(file), f = { b: false, i: false, x: true, fam: 0, nw: 1, hx: h.hx, mo: h.mo ? 1 : 0 }; return { f, font: /\.shx$/i.test(file) ? file : `${file}.shx`, as: famName(f), miss: !!h.miss }; }
    const win = /^(arialn|arial|times|cour|verdana|georgia|calibri|cambria|consola|segoeui|trebuc|tahoma)(bd|bi|b|i|it|z)\.tt[fc]$/i.exec(file), suf = win ? win[2].toLowerCase() : '';
    const b = !!(fl & 0x2000000) || /bd|bold|black|heavy/i.test(`${file} ${family}`) || /^(bd|bi|b|z)$/.test(suf);
    const i = !!(fl & 0x1000000) || /italic|oblique/i.test(`${file} ${family}`) || /^(bi|i|it|z)$/.test(suf);
    const t = ttOf(family || (win ? win[1] : file)), f = { b, i, x: false, fam: t.fam, nw: t.nw || 1, hx: 0, mo: 0 };
    return { f, font: file || family, as: famName(f), miss: !!t.miss };
  }
  /** What is said once of the fonts that are not bundled: list: [{ font, as }] → "Fonts not bundled: XYZ.ttf, printed as Liberation Sans" ('' with none).
   *  Each bundled font once, with the fonts it stands in for. max (the Drawing's small note: 3): so many of them named, then how many more (a template
   *  can have dozens of styles); none given: every one (Administration's template check). */
  function note(list, max) {
    const by = new Map(); for (const m of list || []) { if (!m || !m.font) continue; if (!by.has(m.as)) by.set(m.as, []); if (!by.get(m.as).some((x) => x.toLowerCase() === String(m.font).toLowerCase())) by.get(m.as).push(String(m.font)); }
    return by.size ? `Fonts not bundled: ${[...by].map(([as, fonts]) => `${(max > 0 ? fonts.slice(0, max) : fonts).join(', ')}${max > 0 && fonts.length > max ? ` and ${fonts.length - max} more` : ''}, printed as ${as}`).join('; ')}` : '';
  }

  /* ---------- widths ---------- */
  const W1252 = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
  /** A character's Windows-1252 code, as the PDF writes it (reports.js winCode): 63 "?" for one it has not */
  const winCode = (ch) => { const c = ch.codePointAt(0); if ((c >= 32 && c < 0x80) || (c >= 0xA0 && c < 0x100)) return c; const k = c > 0xFF ? W1252.indexOf(c) : -1; return k >= 0 ? 0x80 + k : 63; };
  const uniOf = (code) => (code >= 0x80 && code < 0xA0 ? W1252[code - 0x80] || 0 : code);
  const faceIx = (f) => 4 * ((f && !f.x && f.fam) || 0) + (f && !f.x ? (f.b ? (f.i ? 3 : 1) : f.i ? 2 : 0) : 0);
  const capOf = (f) => (f && f.x ? CAP : FAMS[(f && f.fam) || 0].cap);
  const ttEm = (s, ix) => { const W = FACES[ix].w; let w = 0; for (const ch of String(s)) w += W[winCode(ch) - 32]; return w / 1000; };
  /** A text's width in em (font size 1): a TrueType font's own widths (a narrow one's narrowed), an SHX font's Hershey strokes' */
  const widthEm = (s, f) => (f && f.x ? hWidth(s, f.hx || 0, f.mo) : ttEm(s, faceIx(f)) * (f && f.nw ? f.nw : 1));

  /* ---------- the Hershey stroke fonts ---------- */
  /* the simplex's advance widths as AutoCAD's simplex.shx and romans.shx have them (dxfpdf.js SHXW before; the data's "," "." ":" ";" "`" are 8
     and "_" 18: kept at AutoCAD's 10 and 16, their strokes in the middle), ASCII 32-126, in 21sts of the capitals' height */
  const SHXW = [16, 10, 16, 21, 20, 24, 26, 10, 14, 14, 16, 26, 10, 26, 10, 22, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 10, 10, 24, 26, 24, 18, 27,
    18, 21, 21, 21, 19, 18, 21, 22, 8, 16, 21, 17, 24, 22, 22, 21, 22, 21, 20, 16, 22, 18, 24, 20, 18, 20, 14, 14, 14, 16, 16, 10,
    19, 19, 18, 19, 18, 12, 19, 19, 8, 10, 17, 8, 30, 19, 19, 19, 19, 13, 17, 12, 19, 16, 22, 17, 16, 17, 14, 8, 14, 24];
  const HG = D.hershey.map(() => new Map());
  /* a letter of the data: { w: its advance, P: [[x, y, x, y …] each stroke] } (Hershey units; x from its left edge, y up from its baseline) */
  const hRaw = (hx, c) => {
    const s = D.hershey[hx].g[c - 32], l = s.charCodeAt(0) - 82, r = s.charCodeAt(1) - 82, w = hx === 0 ? SHXW[c - 32] : r - l, pad = (w - (r - l)) / 2, P = []; let cur = null;
    for (let i = 2; i + 1 < s.length; i += 2) { if (s[i] === ' ' && s[i + 1] === 'R') { cur = null; continue; } if (!cur) { cur = []; P.push(cur); } cur.push(s.charCodeAt(i) - 82 - l + pad, 9 - (s.charCodeAt(i + 1) - 82)); }
    return { w, P: P.map((p) => (p.length === 2 ? [p[0], p[1], p[0], p[1]] : p)) };
  };
  const ring = (cx, cy, r) => { const p = []; for (let k = 0; k <= 8; k++) p.push(cx + r * Math.cos(k * Math.PI / 4), cy + r * Math.sin(k * Math.PI / 4)); return p; };
  /* what the data has not: written with what it has */
  const HREP = { '\u2026': '...', '\u00C6': 'AE', '\u00E6': 'ae', '\u0152': 'OE', '\u0153': 'oe', '\u2018': "'", '\u2019': "'", '\u201A': ',', '\u201C': '"', '\u201D': '"', '\u201E': '"', '\u00B5': 'u', '\u00DF': 'ss', '\u00D0': 'D', '\u00F0': 'd', '\u00DE': 'P', '\u00FE': 'p',
    '\u00A0': ' ', '\u00AD': '-', '\u2039': '<', '\u203A': '>', '\u00AB': '<<', '\u00BB': '>>', '\u02C6': '^', '\u02DC': '~', '\u00A6': '|', '\u00A8': '"', '\u00B4': "'", '\u00B8': ',', '\u00A9': '(c)', '\u00AE': '(R)', '\u00BC': '1/4', '\u00BD': '1/2', '\u00BE': '3/4', '\u00A2': 'c' };
  /* an accent over a letter (the letter's middle x, its top y), by its combining mark: acute, grave, circumflex, caron, tilde, diaeresis, ring; the cedilla under it */
  const ACC = { '\u0301': (x, y) => [[x - 1, y, x + 2, y + 4]], '\u0300': (x, y) => [[x + 1, y, x - 2, y + 4]], '\u0302': (x, y) => [[x - 3, y, x, y + 3, x + 3, y]], '\u030C': (x, y) => [[x - 3, y + 3, x, y, x + 3, y + 3]],
    '\u0303': (x, y) => [[x - 4, y + 1, x - 2, y + 3, x + 2, y + 1, x + 4, y + 3]], '\u0308': (x, y) => [[x - 3, y + 1, x - 3, y + 2], [x + 3, y + 1, x + 3, y + 2]], '\u030A': (x, y) => [ring(x, y + 2, 1.8)], '\u0327': (x) => [[x, 0, x, -2, x + 2, -3, x + 1, -5, x - 2, -5]] };
  /** A character's strokes in the Hershey font hx: { w, P } (Hershey units). The degree, the diameter and the plus-minus signs (%%d, %%c, %%p) and
   *  the accents are the app's own strokes; a character with none: "?" */
  function hGlyph(hx, ch) {
    const M = HG[hx]; let g = M.get(ch); if (g) return g;
    const c = ch.codePointAt(0), plain = (q) => hRaw(hx, q.charCodeAt(0));
    if (c >= 32 && c < 127) g = hRaw(hx, c);
    else if (HREP[ch]) { let w = 0; const P = []; for (const q of HREP[ch]) { const a = plain(q); for (const p of a.P) P.push(p.map((v, i) => (i % 2 ? v : v + w))); w += a.w; } g = { w, P }; }
    else if (ch === '\u00B0') g = { w: 14, P: [ring(7, 18, 3)] };
    else if (ch === '\u00D8' || ch === '\u00F8' || ch === '\u2300') { const a = plain(ch === '\u00F8' ? 'o' : 'O'), top = ch === '\u00F8' ? 14 : 21; g = { w: a.w, P: a.P.concat([[2, -1.5, a.w - 2, top + 1.5]]) }; }
    else if (ch === '\u00B1') g = { w: 26, P: [[4, 12, 22, 12], [13, 20, 13, 4], [4, 1, 22, 1]] };
    else if (ch === '\u00D7') g = { w: 22, P: [[4, 2, 18, 16], [4, 16, 18, 2]] };
    else if (ch === '\u00F7') g = { w: 26, P: [[4, 9, 22, 9], [13, 15, 13, 16], [13, 2, 13, 3]] };
    else if (ch === '\u00B7') g = { w: 10, P: [[5, 9, 5, 10]] };
    else if (ch === '\u2022') g = { w: 12, P: [ring(6, 10, 2.2), ring(6, 10, 1)] }; // (the bullet: a dot as thick as two strokes)
    else if (ch === '\u20AC') { const a = plain('C'); g = { w: a.w + 2, P: a.P.map((p) => p.map((v, i) => (i % 2 ? v : v + 2))).concat([[0, 12.5, 13, 12.5], [0, 8.5, 12, 8.5]]) }; } // (the euro: a C with its two bars)
    else if (ch === '\u2122') { const t = plain('T'), m = plain('M'), k = 0.45, sm = (a, dx) => a.P.map((p) => p.map((v, i) => (i % 2 ? v * k + 11.5 : v * k + dx))); g = { w: (t.w + m.w) * k + 1, P: sm(t, 0).concat(sm(m, t.w * k)) }; } // (the trade mark: a small TM, raised)
    else if (ch === '\u2013' || ch === '\u2014') { const n = ch === '\u2013' ? 20 : 30; g = { w: n, P: [[2, 9, n - 2, 9]] }; }
    else if (ch === '\u00B2' || ch === '\u00B3') { const a = plain(ch === '\u00B2' ? '2' : '3'); g = { w: a.w * 0.6, P: a.P.map((p) => p.map((v, i) => (i % 2 ? v * 0.6 + 9 : v * 0.6))) }; }
    else if (ch === '\u00BF' || ch === '\u00A1') { const a = plain(ch === '\u00BF' ? '?' : '!'); g = { w: a.w, P: a.P.map((p) => p.map((v, i) => (i % 2 ? 14 - v : a.w - v))) }; }
    else { const d = ch.normalize ? ch.normalize('NFD') : ch, b = d.codePointAt(0), acc = ACC[d[1]];
      if (d.length === 2 && acc && b >= 32 && b < 127) { const a = hRaw(hx, b), low = d[0] >= 'a' && d[0] <= 'z', P = d[0] === 'i' ? a.P.filter((p) => p.some((v, i) => i % 2 && v < 15)) : a.P; g = { w: a.w, P: P.concat(acc(a.w / 2, (low ? 14 : 21) + 2)) }; }
      else g = plain('?'); }
    M.set(ch, g); return g;
  }
  /* monotxt: each letter in a cell as wide as the text is high (21 units), a wider one squeezed into it */
  const hMono = (g) => { const k = Math.min(1, 20 / (g.w || 1)), dx = (21 - g.w * k) / 2; return { w: 21, P: g.P.map((p) => p.map((v, i) => (i % 2 ? v : v * k + dx))) }; };
  function hWidth(s, hx, mo) { let w = 0; for (const ch of String(s)) w += mo ? 21 : hGlyph(hx, ch).w; return w * HU; }
  /** A text's strokes in the Hershey font hx: { w (em), P: [[x, y, x, y …] each stroke] } (em: font size 1, from the text's start, y up from its baseline) */
  function hText(s, hx, mo) {
    const P = []; let x = 0;
    for (const ch of String(s)) { let g = hGlyph(hx, ch); if (mo) g = hMono(g); for (const p of g.P) { const q = new Array(p.length); for (let i = 0; i < p.length; i += 2) { q[i] = (p[i] + x) * HU; q[i + 1] = p[i + 1] * HU; } P.push(q); } x += g.w; }
    return { w: x * HU, P };
  }

  /* ---------- a TrueType font cut to the characters used ---------- */
  const u16 = (b, o) => (b[o] << 8) | b[o + 1], u32 = (b, o) => ((b[o] * 0x1000000) + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])) >>> 0, i16 = (b, o) => { const v = u16(b, o); return v > 32767 ? v - 65536 : v; };
  const w16 = (b, o, v) => { b[o] = (v >> 8) & 255; b[o + 1] = v & 255; }, w32 = (b, o, v) => { b[o] = (v >>> 24) & 255; b[o + 1] = (v >>> 16) & 255; b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255; };
  /** A font file's tables: { tag: { off, len } } (null: not a TrueType font) */
  function ttTables(b) {
    if (!b || b.length < 12 || (u32(b, 0) !== 0x00010000 && u32(b, 0) !== 0x74727565)) return null;
    const n = u16(b, 4), T = {}; for (let i = 0; i < n; i++) { const o = 12 + 16 * i; if (o + 16 > b.length) return null; T[String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3])] = { off: u32(b, o + 8), len: u32(b, o + 12) }; }
    return T;
  }
  /** Its characters' glyphs: Map(Unicode → glyph number), from its Windows Unicode table (format 4); null without one */
  function ttCmap(b, T) {
    const c = T.cmap; if (!c) return null; const n = u16(b, c.off + 2); let sub = -1;
    for (let i = 0; i < n; i++) { const o = c.off + 4 + 8 * i, p = u16(b, o), e = u16(b, o + 2), at = c.off + u32(b, o + 4); if (u16(b, at) === 4 && ((p === 3 && e === 1) || (p === 0 && sub < 0))) sub = at; }
    if (sub < 0) return null;
    const sc = u16(b, sub + 6) / 2, end = sub + 14, start = end + 2 * sc + 2, delta = start + 2 * sc, ro = delta + 2 * sc, M = new Map();
    for (let i = 0; i < sc; i++) { const e = u16(b, end + 2 * i), s = u16(b, start + 2 * i), d = u16(b, delta + 2 * i), r = u16(b, ro + 2 * i);
      for (let u = s; u <= e && u < 0xFFFF; u++) { let g; if (!r) g = (u + d) & 0xFFFF; else { const at = ro + 2 * i + r + 2 * (u - s); g = at + 1 < b.length ? u16(b, at) : 0; if (g) g = (g + d) & 0xFFFF; } if (g) M.set(u, g); } }
    return M;
  }
  /** What a font file is, for the tests and the PDF: { glyphs, unitsPerEm, cmap: Map, outline(g): its outline's bytes, tables: [tags] } (null: not one) */
  function ttInfo(b) {
    const T = ttTables(b); if (!T || !T.head || !T.maxp || !T.loca || !T.glyf) return null;
    const long = i16(b, T.head.off + 50) === 1, nG = u16(b, T.maxp.off + 4), at = (g) => (long ? u32(b, T.loca.off + 4 * g) : 2 * u16(b, T.loca.off + 2 * g));
    return { glyphs: nG, unitsPerEm: u16(b, T.head.off + 18), cmap: ttCmap(b, T) || new Map(), outline: (g) => (g >= 0 && g < nG ? at(g + 1) - at(g) : 0), tables: Object.keys(T).sort(), T, at };
  }
  /** A TrueType font with only the outlines of the characters used (unis: Unicode numbers), for a PDF: the glyphs keep their numbers (so its
   *  other tables stay as they are), an unused one's outline is left out, a composite's parts are kept. Returns a Uint8Array, or null when
   *  the file cannot be cut (not TrueType outlines): it is then embedded whole. */
  function cut(b, unis) {
    try {
      const I = ttInfo(b); if (!I || !I.T.hhea || !I.T.hmtx) return null; const T = I.T, nG = I.glyphs, keep = new Uint8Array(nG); keep[0] = 1;
      const add = (g, depth) => { if (!(g >= 0 && g < nG) || keep[g] || depth > 8) return; keep[g] = 1; const o = T.glyf.off + I.at(g), e = T.glyf.off + I.at(g + 1);
        if (e - o >= 10 && i16(b, o) < 0) { let p = o + 10, fl; do { fl = u16(b, p); add(u16(b, p + 2), depth + 1); p += 4 + (fl & 1 ? 4 : 2) + (fl & 8 ? 2 : fl & 0x40 ? 4 : fl & 0x80 ? 8 : 0); } while ((fl & 0x20) && p + 4 <= e); } };
      for (const u of unis) { const g = I.cmap.get(u); if (g) add(g, 0); }
      let size = 0; for (let g = 0; g < nG; g++) if (keep[g]) size += (I.at(g + 1) - I.at(g) + 3) & ~3;
      const glyf = new Uint8Array(size), loca = new Uint8Array(4 * (nG + 1)); let at = 0;
      for (let g = 0; g < nG; g++) { w32(loca, 4 * g, at); if (keep[g]) { const o = T.glyf.off + I.at(g), n = I.at(g + 1) - I.at(g); glyf.set(b.subarray(o, o + n), at); at += (n + 3) & ~3; } } w32(loca, 4 * nG, at);
      const head = b.slice(T.head.off, T.head.off + T.head.len); w32(head, 8, 0); w16(head, 50, 1);
      const tabs = Object.keys(T).filter((t) => t !== 'DSIG').sort().map((t) => ({ t, d: t === 'glyf' ? glyf : t === 'loca' ? loca : t === 'head' ? head : b.subarray(T[t].off, T[t].off + T[t].len) }));
      const n = tabs.length; let off = 12 + 16 * n; for (const x of tabs) { x.off = off; off += (x.d.length + 3) & ~3; }
      const out = new Uint8Array(off), sum = (d, o, len) => { let s = 0; for (let i = 0; i < len; i += 4) s = (s + u32(d, o + i)) >>> 0; return s; };
      w32(out, 0, 0x00010000); w16(out, 4, n); const e2 = Math.floor(Math.log2(n)); w16(out, 6, 16 << e2); w16(out, 8, e2); w16(out, 10, 16 * n - (16 << e2));
      tabs.forEach((x, i) => { out.set(x.d, x.off); const o = 12 + 16 * i; for (let k = 0; k < 4; k++) out[o + k] = x.t.charCodeAt(k); w32(out, o + 4, sum(out, x.off, (x.d.length + 3) & ~3)); w32(out, o + 8, x.off); w32(out, o + 12, x.d.length); });
      const hd = tabs.find((x) => x.t === 'head'); w32(out, hd.off + 8, (0xB1B0AFBA - sum(out, 0, out.length)) >>> 0);
      return out;
    } catch (e) { return null; }
  }
  /** A PDF's name for a cut font: six letters of what is in it, "+", its name (ABCDEF+GeSAASans-Regular) */
  const tagOf = (ps, unis) => { let h = 2166136261; for (const u of [...unis].sort((a, b) => a - b)) { h ^= u; h = Math.imul(h, 16777619) >>> 0; } let t = ''; for (let i = 0; i < 6; i++) { t += String.fromCharCode(65 + (h % 26)); h = Math.floor(h / 26) + 7 * (i + 1); } return `${t}+${ps}`; };

  /* ---------- the font files ---------- */
  const NODE = typeof module === 'object' && !!module.exports && typeof process !== 'undefined' && !!(process.versions && process.versions.node);
  const DOC = typeof document !== 'undefined' ? document : null;
  const BASE = (() => { try { const s = DOC && DOC.currentScript && DOC.currentScript.src; if (s) return s.replace(/[^/]*$/, ''); } catch (e) { /* the page's own folder */ } return 'modules/fonts/'; })();
  const BYTES = new Map(), FILES = [...new Set(FACES.map((f) => f.file))];
  const S = { busy: new Map(), reg: new Set(), miss: new Set() }; // (each file being fetched: its promise; the files registered for the canvas; those that did not come)
  /** A face's file as bytes (ix: 4 × family + 0 regular, 1 bold, 2 italic, 3 bold italic): on the page once loaded (load), in the tests from the
   *  folder; null when it is not there (the PDF then names the font without embedding it) */
  function bytes(ix) {
    const fc = FACES[ix]; if (!fc) return null; if (BYTES.has(fc.file)) return BYTES.get(fc.file);
    if (NODE) { let b = null; try { b = new Uint8Array(require('fs').readFileSync(require('path').join(__dirname, D.dir, fc.file))); } catch (e) { b = null; } BYTES.set(fc.file, b); return b; }
    return null;
  }
  const url = (file) => `${BASE}${D.dir}/${file}`;
  const canReg = () => !!DOC && typeof FontFace === 'function' && !!DOC.fonts;
  /* one file fetched (once; one that did not come: again when asked again), its bytes kept for the PDF, its face registered for the canvas (the
     FontFace API: the family's name, its weight and style) */
  function one(file) {
    if (BYTES.get(file) && (S.reg.has(file) || !canReg())) return Promise.resolve(true);
    if (S.busy.has(file)) return S.busy.get(file);
    const p = Promise.resolve().then(() => BYTES.get(file) || fetch(url(file)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((ab) => { const b = new Uint8Array(ab); if (!ttTables(b)) throw new Error('not a font'); BYTES.set(file, b); return b; }))
      .then((b) => { if (!canReg()) return true; const ix = FACES.findIndex((f) => f.file === file), fam = FAMS[ix >> 2], ff = new FontFace(fam.css, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), { weight: ix % 2 ? 'bold' : 'normal', style: (ix % 4) >= 2 ? 'italic' : 'normal' }); DOC.fonts.add(ff); return ff.load().then(() => { S.reg.add(file); return true; }); })
      .then(() => { S.miss.delete(file); return true; }, () => { S.miss.add(file); return false; }).then((ok) => { S.busy.delete(file); return ok; });
    S.busy.set(file, p); return p;
  }
  /** The bundled fonts a page needs, loaded: faces: [face…] (ix as bytes'; none given: every font), only those not loaded yet: a font file is
   *  fetched when a template uses it, not before. Its bytes are kept for the PDF and it is registered for the canvas. Never rejects:
   *  { ok: all came, miss: [the files that did not] } (a font that did not come: the device's nearest on the canvas, the PDF's own in the PDF). */
  function load(faces) {
    if (NODE || typeof fetch !== 'function') return Promise.resolve({ ok: true, miss: [] });
    const want = [...new Set((Array.isArray(faces) ? faces : FACES.map((_, i) => i)).filter((ix) => FACES[ix]).map((ix) => FACES[ix].file))];
    return Promise.all(want.map(one)).then((res) => ({ ok: res.every(Boolean), miss: want.filter((_, i) => !res[i]) }), () => ({ ok: false, miss: want }));
  }
  /** Is this face's bundled font drawn on the canvas now (loaded and registered)? In the tests (Node): always. */
  const has = (ix) => NODE || (!!FACES[ix] && S.reg.has(FACES[ix].file));
  /** Loaded (every one of these faces; none given: every font)? */
  const ready = (faces) => NODE || (Array.isArray(faces) ? faces : FACES.map((_, i) => i)).every((ix) => !FACES[ix] || !!BYTES.get(FACES[ix].file));
  /** A PDF's map from a font's codes (Windows-1252, as the PDF writes its texts) to Unicode, so its text can be found and copied (a ToUnicode CMap) */
  function toUnicode() {
    const h2 = (n) => n.toString(16).toUpperCase().padStart(2, '0'), h4 = (n) => n.toString(16).toUpperCase().padStart(4, '0'), ch = [];
    for (let c = 0x80; c < 0xA0; c++) if (W1252[c - 0x80]) ch.push(`<${h2(c)}> <${h4(W1252[c - 0x80])}>`);
    return ['/CIDInit /ProcSet findresource begin', '12 dict begin', 'begincmap', '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def', '/CMapName /GeSAA-WinAnsi-UCS def', '/CMapType 2 def',
      '1 begincodespacerange', '<00> <FF>', 'endcodespacerange', '2 beginbfrange', '<20> <7E> <0020>', '<A0> <FF> <00A0>', 'endbfrange', `${ch.length} beginbfchar`, ...ch, 'endbfchar', 'endcmap', 'CMapName currentdict /CMap defineresource pop', 'end', 'end'].join('\n');
  }
  /** A face's font for a canvas at 64 px (ix as bytes'): the bundled family first, then the device's nearest. A face the app slants itself (sh) is its upright file. */
  const css = (ix) => { const fc = FACES[ix] || FACES[0], fam = FAMS[(FACES[ix] ? ix : 0) >> 2]; return `${(ix % 4) >= 2 && !fc.sh ? 'italic ' : ''}${ix % 2 ? 'bold ' : ''}64px "${fam.css}", ${fam.back}`; };
  /** A font's family for a page's style (Text format's preview): by its name or its file, through the map */
  const cssFamily = (nm) => { const k = look(/\.\w+$/.test(String(nm || '')) ? nm : '', /\.\w+$/.test(String(nm || '')) ? '' : nm, 0); return k.f.x ? '"GeSAA Mono", "Lucida Console", "Courier New", monospace' : `"${FAMS[k.f.fam].css}", ${FAMS[k.f.fam].back}`; };

  return { CAP, HU, FAMS, FACES, HNAME, SHXW, dir: D.dir, files: FILES, look, ttOf, shxOf, famName, note, winCode, uniOf, faceIx, capOf, widthEm, hGlyph, hText, hWidth, ttTables, ttInfo, cut, tagOf, toUnicode, bytes, load, has, ready, css, cssFamily, url,
    _state: S, _set: (file, b) => { if (b) BYTES.set(file, b); else BYTES.delete(file); } }; // (_state, _set: for the tests)
});
