/* G-eSAA: the fonts of the plan PDF and of the Drawing (beta 7.57, the template's text styles).
   The owner: "The template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text
   styles define it." Before, every TrueType font was one of the PDF's own (Helvetica, Times, Courier) and an SHX font was Helvetica at the
   Hershey simplex's widths with a thicker outline. Now:
   - ONE MAP for the PDF (dxfpdf.js) and the Drawing (app.js): look(file, family, flags) says which bundled font a text style, an MTEXT's
     font code (\f, \F) or a font picked in Text format prints with, and whether that font is bundled or a stand-in (miss, as);
   - the bundled open fonts (vendor/fonts/f1/*.ttf: see README.md there), their measures (fontdata.js): the widths a text is laid out with,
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
  const norm = (nm) => String(nm || '').trim().toLowerCase().replace(/\.(ttf|ttc|otf)$/, '').replace(/[\s_-]+(bold|italic|oblique|regular|black|heavy)\b/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  /* A TrueType font by its family's or its file's name: [names, family (FAMS' index), width (a narrow font's), a stand-in said so].
     Each family prints the fonts it has the widths of (Liberation: Arial, Times New Roman, Courier New; Carlito: Calibri; Caladea: Cambria)
     or nearly (DejaVu Sans: Verdana, Tahoma). Arial Narrow: Liberation Sans Narrow's licence (GPL) keeps it out: Liberation Sans, narrowed. */
  const TT = [
    [/^(arial narrow|arialn[bi]{0,2}|liberation sans narrow|helvetica narrow)$/, 0, 0.82, true],
    [/^(arial|arial mt|arial(bd|bi|i)|arial unicode ms|helvetica|helvetica neue|liberation sans|arimo|gesaa sans)$/, 0, 1, false],
    [/^(times new roman|times|times(bd|bi|i)|liberation serif|tinos|gesaa serif)$/, 1, 1, false],
    [/^(courier new|courier|cour(bd|bi|i)?|liberation mono|cousine|gesaa mono)$/, 2, 1, false],
    [/^(calibri|calibri[biz]|carlito|gesaa sans c)$/, 3, 1, false],
    [/^(cambria|cambria[biz]|cambria math|caladea|gesaa serif c)$/, 4, 1, false],
    [/^(verdana|verdana[biz]|dejavu sans|bitstream vera sans|gesaa sans v)$/, 5, 1, false],
    [/^(tahoma|tahomabd)$/, 5, 0.88, false],
  ];
  /** A TrueType font's family: { fam, nw (a narrow one's width), miss (not bundled: its nearest family, as before) } */
  function ttOf(nm) {
    const s = norm(nm); if (!s) return { fam: 0 };
    for (const [re, fam, nw, miss] of TT) if (re.test(s)) return { fam, ...(nw !== 1 ? { nw } : {}), ...(miss ? { miss: true } : {}) };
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
  /** What is said once of the fonts that are not bundled: list: [{ font, as }] → "Fonts not bundled: XYZ.ttf, printed as Liberation Sans" ('' with none) */
  function note(list) {
    const by = new Map(); for (const m of list || []) { if (!m || !m.font) continue; if (!by.has(m.as)) by.set(m.as, []); if (!by.get(m.as).some((x) => x.toLowerCase() === String(m.font).toLowerCase())) by.get(m.as).push(String(m.font)); }
    return by.size ? `Fonts not bundled: ${[...by].map(([as, fonts]) => `${fonts.join(', ')}, printed as ${as}`).join('; ')}` : '';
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
  const HREP = { '…': '...', 'Æ': 'AE', 'æ': 'ae', 'Œ': 'OE', 'œ': 'oe', '‘': "'", '’': "'", '‚': ',', '“': '"', '”': '"', '„': '"', 'µ': 'u', 'ß': 'ss', 'Ð': 'D', 'ð': 'd', 'Þ': 'P', 'þ': 'p',
    ' ': ' ', '­': '-', '‹': '<', '›': '>', '«': '<<', '»': '>>', 'ˆ': '^', '˜': '~', '¦': '|', '¨': '"', '´': "'", '¸': ',', '™': 'TM', '©': '(c)', '®': '(R)', '¼': '1/4', '½': '1/2', '¾': '3/4', '¢': 'c' };
  const ACC = { '́': (x, y) => [[x - 1, y, x + 2, y + 4]], '̀': (x, y) => [[x + 1, y, x - 2, y + 4]], '̂': (x, y) => [[x - 3, y, x, y + 3, x + 3, y]], '̌': (x, y) => [[x - 3, y + 3, x, y, x + 3, y + 3]],
    '̃': (x, y) => [[x - 4, y + 1, x - 2, y + 3, x + 2, y + 1, x + 4, y + 3]], '̈': (x, y) => [[x - 3, y + 1, x - 3, y + 2], [x + 3, y + 1, x + 3, y + 2]], '̊': (x, y) => [ring(x, y + 2, 1.8)], '̧': (x) => [[x, 0, x, -2, x + 2, -3, x + 1, -5, x - 2, -5]] };
  /** A character's strokes in the Hershey font hx: { w, P } (Hershey units). The degree, the diameter and the plus-minus signs (%%d, %%c, %%p) and
   *  the accents are the app's own strokes; a character with none: "?" */
  function hGlyph(hx, ch) {
    const M = HG[hx]; let g = M.get(ch); if (g) return g;
    const c = ch.codePointAt(0), plain = (q) => hRaw(hx, q.charCodeAt(0));
    if (c >= 32 && c < 127) g = hRaw(hx, c);
    else if (HREP[ch]) { let w = 0; const P = []; for (const q of HREP[ch]) { const a = plain(q); for (const p of a.P) P.push(p.map((v, i) => (i % 2 ? v : v + w))); w += a.w; } g = { w, P }; }
    else if (ch === '°') g = { w: 14, P: [ring(7, 18, 3)] };
    else if (ch === 'Ø' || ch === 'ø' || ch === '⌀') { const a = plain(ch === 'ø' ? 'o' : 'O'), top = ch === 'ø' ? 14 : 21; g = { w: a.w, P: a.P.concat([[2, -1.5, a.w - 2, top + 1.5]]) }; }
    else if (ch === '±') g = { w: 26, P: [[4, 12, 22, 12], [13, 20, 13, 4], [4, 1, 22, 1]] };
    else if (ch === '×') g = { w: 22, P: [[4, 2, 18, 16], [4, 16, 18, 2]] };
    else if (ch === '÷') g = { w: 26, P: [[4, 9, 22, 9], [13, 15, 13, 16], [13, 2, 13, 3]] };
    else if (ch === '·' || ch === '•') g = { w: 10, P: [[5, 9, 5, 10]] };
    else if (ch === '–' || ch === '—') { const n = ch === '–' ? 20 : 30; g = { w: n, P: [[2, 9, n - 2, 9]] }; }
    else if (ch === '²' || ch === '³') { const a = plain(ch === '²' ? '2' : '3'); g = { w: a.w * 0.6, P: a.P.map((p) => p.map((v, i) => (i % 2 ? v * 0.6 + 9 : v * 0.6))) }; }
    else if (ch === '¿' || ch === '¡') { const a = plain(ch === '¿' ? '?' : '!'); g = { w: a.w, P: a.P.map((p) => p.map((v, i) => (i % 2 ? 14 - v : a.w - v))) }; }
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
  const BASE = (() => { try { const s = DOC && DOC.currentScript && DOC.currentScript.src; if (s) return s.replace(/[^/]*$/, ''); } catch (e) { /* the page's own folder */ } return 'vendor/fonts/'; })();
  const BYTES = new Map(), FILES = [...new Set(FACES.map((f) => f.file))];
  const S = { p: null, done: false, miss: [], faces: 0 };
  /** A face's file as bytes (ix: 4 × family + 0 regular, 1 bold, 2 italic, 3 bold italic): on the page once loaded (load), in the tests from the
   *  folder; null when it is not there (the PDF then names the font without embedding it) */
  function bytes(ix) {
    const fc = FACES[ix]; if (!fc) return null; if (BYTES.has(fc.file)) return BYTES.get(fc.file);
    if (NODE) { let b = null; try { b = new Uint8Array(require('fs').readFileSync(require('path').join(__dirname, D.dir, fc.file))); } catch (e) { b = null; } BYTES.set(fc.file, b); return b; }
    return null;
  }
  const url = (file) => `${BASE}${D.dir}/${file}`;
  /** The bundled fonts loaded for the page: their bytes kept for the PDF, each registered for the canvas (the FontFace API). Asked for any number of
   *  times: the files are fetched once (those that did not come, again at the next call). Never rejects: { ok, miss: [file…] }. */
  function load() {
    if (NODE || typeof fetch !== 'function') return Promise.resolve({ ok: BYTES.size, miss: [] });
    if (S.p) return S.p;
    const want = FILES.filter((f) => !BYTES.get(f));
    if (!want.length) return Promise.resolve({ ok: BYTES.size, miss: [] });
    const p = Promise.all(want.map((file) => fetch(url(file)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((ab) => {
      BYTES.set(file, new Uint8Array(ab)); const ix = FACES.findIndex((f) => f.file === file), fam = FAMS[ix >> 2];
      if (DOC && typeof FontFace === 'function' && DOC.fonts) { const ff = new FontFace(fam.css, ab.slice(0), { weight: ix % 2 ? 'bold' : 'normal', style: (ix % 4) >= 2 ? 'italic' : 'normal' }); DOC.fonts.add(ff); return ff.load().then(() => { S.faces++; return true; }, () => true); }
      return true;
    }).catch(() => false))).then((res) => { S.miss = want.filter((_, i) => !res[i]); S.done = true; S.p = null; return { ok: BYTES.size, miss: S.miss.slice() }; });
    S.p = p; return p;
  }
  /** Loaded (every file here)? */
  const ready = () => NODE || FILES.every((f) => !!BYTES.get(f));
  /** A face's font for a canvas at 64 px (ix as bytes'): the bundled family first, then the device's nearest. A face the app slants itself (sh) is its upright file. */
  const css = (ix) => { const fc = FACES[ix] || FACES[0], fam = FAMS[(FACES[ix] ? ix : 0) >> 2]; return `${(ix % 4) >= 2 && !fc.sh ? 'italic ' : ''}${ix % 2 ? 'bold ' : ''}64px "${fam.css}", ${fam.back}`; };
  /** A font's family for a page's style (Text format's preview): by its name or its file, through the map */
  const cssFamily = (nm) => { const k = look(/\.\w+$/.test(String(nm || '')) ? nm : '', /\.\w+$/.test(String(nm || '')) ? '' : nm, 0); return k.f.x ? '"GeSAA Mono", "Lucida Console", "Courier New", monospace' : `"${FAMS[k.f.fam].css}", ${FAMS[k.f.fam].back}`; };

  return { CAP, HU, FAMS, FACES, HNAME, SHXW, dir: D.dir, files: FILES, look, ttOf, shxOf, famName, note, winCode, uniOf, faceIx, capOf, widthEm, hGlyph, hText, hWidth, ttTables, ttInfo, cut, tagOf, bytes, load, ready, css, cssFamily, url,
    _state: S, _set: (file, b) => { if (b) BYTES.set(file, b); else BYTES.delete(file); } };
});
