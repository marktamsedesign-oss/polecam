/* G-eSAA v2.42.9: the plan's sheets as a PDF, drawn from the plan DXF the app made (no CAD program needed): every sheet (layout) of
   the template in its tab order, on its paper size, its title block and texts, and what each of its viewports shows of model space
   (the plan, the legend, the tables, the vicinity map), with the pictures (pole photos, vicinity map, logo) the export has.
   A stand-in for printing from AutoCAD: lines, polylines (widths, arcs), circles, arcs, ellipses, splines, solids and solid
   hatches, texts (beta 7.57: in the template's fonts, see below), blocks and their attributes, dimensions, pictures; colours
   (ACI and true colour), line weights, line types (dashes) and the layers frozen or off (also per viewport) as the DXF has them.
   Pattern hatches are left out. Everything runs on the phone: nothing is uploaded.
   beta 7.4 / 2.45.6: printed as AutoCAD prints it: the colours by AutoCAD's rules (BYLAYER, BYBLOCK, layer 0 in a block, an
   attribute in its block reference's, an MTEXT's own colours in it), the text styles' bold and italic (Helvetica-Bold, -Oblique),
   an SHX font's look (its widths, its strokes as thick as the line weight), a text's own width factor, and the default line
   weight 0.25 mm.
     GeDxfPdf.toPdf(dxfText, { images: { 'VICINITY_MAP.jpg': Uint8Array (JPEG), … }, title, deflate: async (bytes) => bytes })
     → Promise<Uint8Array> (the PDF), with .report = { sheets, pictures, missing }
   (beta 7.9, Drawing preview) GeDxfPdf.planList(dxfText, report) → the plan's model space as its GEO sheets print it, drawn by the same draw(), as a
     display list in model metres for the Drawing screen (modelList); toPdf's output is the same as before, byte for byte. (beta 7.10, Drawing labels) Each
     item of it says which of report.movable it draws (own).
   (beta 7.14, Text format) the text editor's fonts printed as near as the PDF's own go: a serif TrueType font in Times, a monospaced one in Courier (each put
     in the PDF only when a page uses it: a PDF without them is as before, byte for byte), a narrow one in Helvetica narrowed, an SHX one as before; a
     text's underline (TEXT %%u, MTEXT \L … \l) a line under it. planList's texts say their family (ff: 1 Times, 2 Courier; none: Helvetica).
   (beta 7.57, the template's fonts) every text style of the template is read (its font file, its big font, its width factor, oblique angle, fixed height,
     bold and italic, its TrueType family) and looked up in ONE font map, modules/fonts/gefonts.js, the Drawing's too: the PDF embeds the open fonts
     bundled with the app that its pages use, cut to the characters used (their own widths, a map to Unicode so its text is found and copied); an
     SHX font's text is its Hershey strokes at the line weight. A font that is not bundled: its nearest, said once (report.fonts). A font's file
     that cannot be read or embedded never stops an export: that font as before (Helvetica, Times, Courier by name), and said (report.fontFail). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./dxftpl.js'), require('./reports.js'), require('./modules/fonts/gefonts.js'));
  else {
    // ((beta 7.57, the template's fonts) loaded where the font map is not yet (the app loads it first; a page, a worker or a test may not): the map and
    // its fonts' measures are read now, from beside this file, before it is made, so that it can be called at once (a worker: importScripts; a page:
    // read and run in place as a script of its own). Not read: made all the same, its texts' fonts not known (a later map is used once it is there)
    if (!root.GeFonts) {
      const at = (root.document && root.document.currentScript && root.document.currentScript.src) || (root.location && root.location.href) || '';
      for (const f of ['modules/fonts/fontdata.js', 'modules/fonts/gefonts.js']) {
        const u = at ? new URL(f, at).href : f;
        try {
          if (!root.document && typeof root.importScripts === 'function') root.importScripts(u);
          else { const x = new root.XMLHttpRequest(); x.open('GET', u, false); x.send(); if (x.status !== 200 && !(x.status === 0 && x.responseText)) throw new Error(String(x.status)); const s = root.document.createElement('script'); s.text = x.responseText; /* (as it is, with nothing added: the app's page lets these two run by their hash, app.js PAGE_SCRIPTS) */ root.document.head.appendChild(s); }
        } catch (e) { break; }
      }
    }
    root.GeDxfPdf = factory(root.GeDxfTpl, root.PoleReports, root.GeFonts || new Proxy({}, { get: (_, k) => (root.GeFonts || {})[k] }));
  }
}(typeof self !== 'undefined' ? self : this, function (T, R, F) {
  'use strict';
  const typ = (r) => r[0][1];
  const get = (r, c, d) => { for (let i = 1; i < r.length; i++) if (r[i][0] === c) return r[i][1]; return d; };
  const all = (r, c) => r.filter((p, i) => i > 0 && p[0] === c).map((p) => p[1]);
  const num = (r, c, d) => { const v = get(r, c); if (v == null) return d; const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const int = (r, c, d) => { const v = get(r, c); if (v == null) return d; const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
  function owner(r) { let g = 0; for (let i = 1; i < r.length; i++) { const [c, v] = r[i]; if (c === 102) { g = String(v).startsWith('{') ? 1 : 0; continue; } if (c === 330 && !g) return v; } return null; }
  const f2 = (n) => { const v = Math.round(n * 100) / 100; return Object.is(v, -0) ? '0' : String(v); };
  const f4 = (n) => { const v = Math.round(n * 10000) / 10000; return Object.is(v, -0) ? '0' : String(v); };

  /* ---- colours: the AutoCAD colour index (7 is black on paper) ---- */
  const ACI = (() => {
    const t = [[0, 0, 0], [255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255], [0, 0, 0], [128, 128, 128], [192, 192, 192]];
    const hsv = (h, s, v) => { const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [r + m, g + m, b + m].map((q) => Math.round(q * 255)); };
    const V = [1, 0.65, 0.5, 0.3, 0.15];
    for (let i = 10; i < 250; i++) { const s = i % 10; t[i] = hsv(Math.floor((i - 10) / 10) * 15, s % 2 ? 0.5 : 1, V[s >> 1]); }
    [51, 80, 105, 130, 190, 255].forEach((g, k) => { t[250 + k] = [g, g, g]; });
    return t;
  })();

  /* ---- matrices [a b c d e f]: (x, y) -> (a x + c y + e, b x + d y + f) ---- */
  const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  const lin = (M, x, y) => [M[0] * x + M[2] * y, M[1] * x + M[3] * y];
  const scaleOf = (M) => Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1;
  const TR = (x, y) => [1, 0, 0, 1, x, y], SC = (x, y) => [x, 0, 0, y, 0, 0], RO = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };

  /* ---- MTEXT and TEXT strings ---- */
  /* ((beta 7.57, a letter that is not English) \U+XXXX is how a DXF writes a character outside its own letters (the CEF export writes Ñ, a dash, a curly
     quote so: modules/cef/50_export.js dxfStr). Read back in an MTEXT and, since this beta, in a TEXT and an attribute too: it was printed as the code.) */
  const uni = (s) => String(s).replace(/\\U\+([0-9A-Fa-f]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
  function plain(s) {
    return uni(s).replace(/\\\\/g, '\u0001').replace(/\\[{}]/g, (m) => m[1])
      .replace(/\\[ACcFfHhQqTtWw][^;]*;/g, '').replace(/\\p[^;]*;/g, '').replace(/\\S([^;]*);/g, (m, a) => a.replace(/[\^#]/g, '/'))
      .replace(/\\[LlOoKk]/g, '').replace(/\\[PN]/g, '\n').replace(/\\~/g, ' ').replace(/[{}]/g, '').replace(/\^J/g, '\n').replace(/\^I/g, ' ').replace(/\u0001/g, '\\');
  }
  /** beta 4.7: an MTEXT's text as lines of runs [{ s, c }] (c: the colour number a \C code set, null: the entity's colour), read as plain() reads it.
   *  beta 7.4 / 2.45.6: each run with its look as the codes set it, from base (the style's): { s, c (\C: 0 BYBLOCK, 256 BYLAYER),
   *  tc (\c: a true colour, written blue-green-red), b, i (\f…|b1|i1: bold, italic), x (an SHX font: \F…shx), w (\W: width factor),
   *  q (\Q: oblique) }; specials (%%d …) read in each run. */
  /** (beta 7.57, the template's fonts) an MTEXT's font code (\f…; or \F…;: n 'f' or 'F', a: what is between it and its ';') through the one font map: F.look's answer */
  const mtFont = (n, a) => { const [nm, ...fl] = String(a).split('|'), shx = /\.shx\s*$/i.test(nm) || (n === 'F' && !fl.length && !/\.\w+\s*$/.test(nm)); return shx ? F.look(/\.shx\s*$/i.test(nm) ? nm.trim() : `${nm.trim()}.shx`, '', 0) : F.look('', nm, (fl.includes('b1') ? 0x2000000 : 0) | (fl.includes('i1') ? 0x1000000 : 0)); };
  function colourRuns(raw, base) {
    const out = [[]], stack = []; let cur = { c: null, tc: null, ...base }, buf = '';
    const flush = () => { if (buf) { out[out.length - 1].push({ ...cur, s: buf }); buf = ''; } };
    const font = (n, a) => { const k = mtFont(n, a); missed(k); return { ...k.f }; }; // ((beta 7.14, Text format) its family: Times, Courier, narrow) ((beta 7.57, the template's fonts) through the one font map, modules/fonts/gefonts.js: an SHX font's Hershey font too)
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i], n = raw[i + 1];
      if (ch === '\\' && n !== undefined) {
        if ('CcFfWQ'.includes(n)) {
          const j = raw.indexOf(';', i);
          if (j > i) {
            flush(); const a = raw.slice(i + 2, j), v = parseFloat(a);
            if (n === 'C') { if (Number.isFinite(v)) cur = { ...cur, c: Math.round(v), tc: null }; }
            else if (n === 'c') { if (Number.isFinite(v)) cur = { ...cur, tc: [v & 255, (v >> 8) & 255, (v >> 16) & 255] }; } // (AutoCAD writes it blue-green-red)
            else if (n === 'W') { if (v > 0) cur = { ...cur, w: /x\s*$/i.test(a) ? (cur.w || 1) * v : v }; }
            else if (n === 'Q') { if (Number.isFinite(v)) cur = { ...cur, q: v }; }
            else cur = { ...cur, ...font(n, a) };
            i = j; continue;
          }
        }
        if (n === 'P' || n === 'N') { flush(); out.push([]); i++; continue; }
        if (n === '\\' || n === '{' || n === '}') { buf += n; i++; continue; }
        if (n === '~') { buf += ' '; i++; continue; }
        if (n === 'L' || n === 'l') { flush(); cur = { ...cur, u: n === 'L' }; i++; continue; } // ((beta 7.14, Text format) underline on, off)
        if ('OoKk'.includes(n)) { i++; continue; }
        if ('AFfHhQqTtWwp'.includes(n)) { const j = raw.indexOf(';', i); if (j > i) { i = j; continue; } }
        if (n === 'S') { const j = raw.indexOf(';', i); if (j > i) { buf += raw.slice(i + 2, j).replace(/[\^#]/g, '/'); i = j; continue; } }
        if (n === 'U' && raw[i + 2] === '+') { buf += String.fromCharCode(parseInt(raw.slice(i + 3, i + 7), 16)); i += 6; continue; }
      }
      if (ch === '{') { flush(); stack.push(cur); continue; }
      if (ch === '}') { flush(); cur = stack.length ? stack.pop() : { c: null, tc: null, ...base }; continue; }
      if (ch === '^' && (n === 'J' || n === 'I')) { if (n === 'J') { flush(); out.push([]); } else buf += ' '; i++; continue; }
      buf += ch;
    }
    flush(); return out.map((L) => L.map((x) => ({ ...x, s: special(x.s) })));
  }
  const special = (s) => String(s).replace(/%%[dD]/g, '°').replace(/%%[cC]/g, 'Ø').replace(/%%[pP]/g, '±').replace(/%%[uUoOkK]/g, '').replace(/%%%/g, '%');
  const CAP = 0.718; // Helvetica's capital height (AutoCAD's text height is the capitals' height)
  /* beta 7.4 / 2.45.6: a text's font: { b: bold, i: italic, x: an SHX font (AutoCAD's stroke fonts: simplex, romans, txt …) }.
     (beta 7.57, the template's fonts) The owner: "the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles
     define it". A font is looked up in ONE map, modules/fonts/gefonts.js (F), read here and by the Drawing (app.js), so both pick the same font:
     - a TrueType font: one of the open fonts bundled with the app (f.fam: 0 Liberation Sans for Arial, 1 Liberation Serif for Times New Roman, 2
       Liberation Mono for Courier New, 3 Carlito for Calibri, 4 Caladea for Cambria, 5 DejaVu Sans for Verdana and Tahoma; f.nw: a narrow font's
       width), laid out with that font's own widths (each of its four faces: an italic's too) and embedded in the PDF, cut to the characters used
       (writePdf). Before: Helvetica, Times and Courier, the PDF's own, not embedded;
     - an SHX font: a Hershey stroke font (f.hx: F's index; f.mo: monotxt, each letter as wide as the text is high), drawn as strokes at the line
       weight, as AutoCAD plots it. Before: Helvetica stretched to the simplex's widths, its outline thickened;
     - a font that is not bundled: its nearest family, as before, and said once (the report's fonts: F.note). Never an export that fails for a font.
     The text height stays the capitals' height of the font the style names (Arial 0.718 em, Times New Roman 0.662, Courier New 0.571; Carlito's,
     Caladea's and DejaVu Sans' own), so a text is as wide as AutoCAD draws it. */
  const famOf = (nm) => { const t = F.ttOf(nm); return { fam: t.fam, ...(t.nw ? { nw: t.nw } : {}) }; };
  const capOf = (...a) => F.capOf(...a), widthEm = (...a) => F.widthEm(...a); // (a text's width in em, font size 1: its font's own)
  const fontRes = (f) => (f && f.x ? `H${(f.hx || 0) + 1}${f.mo ? 'm' : ''}` : `F${1 + F.faceIx(f)}`); // (a page's name for it: F1-F24 a TrueType face, 4 each family; H1… a Hershey font)
  const FONTX = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique']; // (a PDF's own fonts: only when a bundled font's file is not there)
  const FONTN = ['Arial', 'TimesNewRoman', 'CourierNew', 'Calibri', 'Cambria', 'Verdana'], FONTS4 = ['', ',Bold', ',Italic', ',BoldItalic'];
  let MISS = null; // (the fonts not bundled met while a DXF is drawn: name → { font, as })
  const missed = (k) => { if (k && k.miss && MISS && k.font) MISS.set(String(k.font).toLowerCase(), { font: k.font, as: k.as, ...(k.family ? { fam: k.family } : {}) }); };
  /* ((beta 7.57, the template's fonts) the fonts not bundled, each once: a family an MTEXT names by its own code (\fArial Narrow|…) is not said
     again when a style's file of that family (ARIALN.TTF) is said */
  const oneEach = (list) => { const fams = new Set(list.filter((x) => x.fam).map((x) => String(x.fam).toLowerCase())); return list.filter((x) => /\.\w+$/.test(x.font) || !fams.has(String(x.font).toLowerCase())).map((x) => ({ font: x.font, as: x.as })); };
  const LW0 = 0.25; // beta 7.4 / 2.45.6: the line weight "Default" prints with (mm; AutoCAD's LWDEFAULT; 0.18 before)
  /** beta 7.4 / 2.45.6: a STYLE's look: { wf, obl, f }. Bold, italic: the flags of its font (the ACAD xdata: 1000 the font's family,
   *  1071 bit 0x2000000 bold, 0x1000000 italic: an arial.ttf style can be bold so), else its font file's name (arialbd.ttf, …Bold.ttf). An SHX
   *  font: a .shx file, or a file with no extension ("txt"), with no TrueType family. */
  function styleLook(r) {
    const file = String(get(r, 3, '')).trim(), big = String(get(r, 4, '')).trim(), k = r.findIndex((p) => p[0] === 1001 && String(p[1]).trim() === 'ACAD'); let fam = '', fl = 0;
    if (k > 0) for (let i = k + 1; i < r.length && r[i][0] !== 1001; i++) { if (r[i][0] === 1000 && !fam) fam = String(r[i][1]).trim(); else if (r[i][0] === 1071) fl = parseInt(r[i][1], 10) || 0; }
    const lk = F.look(file, fam, fl); // ((beta 7.57, the template's fonts) the one font map: its bundled font, or its stand-in)
    return { wf: num(r, 41, 1) || 1, obl: num(r, 50, 0), h: num(r, 40, 0), big, file, family: fam, f: lk.f, font: lk.font, as: lk.as, miss: lk.miss }; // (h: its fixed height, 0 none: a TEXT and an MTEXT carry their own; big: its big font, not printed)
  }

  /** The DXF's sheets as page drawings: [{ name, w, h (pt), ops: [] }] and the pictures they use. */
  function layoutPages(text, o) {
    o = o || {};
    MISS = new Map(); // ((beta 7.57, the template's fonts) the fonts not bundled, said once: the report's fonts
    const d = new T.Doc(text), S = T.structure(d), rep = { sheets: [], pictures: 0, missing: new Set() };
    // tables
    const LAY = new Map(), LH = new Map(), LT = new Map(), ST = new Map();
    for (const r of S.T) {
      const t = typ(r);
      if (t === 'LAYER') { const nm = get(r, 2), fl = int(r, 70, 0), c = int(r, 62, 7); LAY.set(nm, { color: Math.abs(c) || 7, tc: get(r, 420) != null ? int(r, 420, 0) : null, off: c < 0 || (fl & 1) === 1 || get(r, 290) === '0' || /^\s*0\s*$/.test(String(get(r, 290, '1'))) || /^defpoints$/i.test(nm), lt: get(r, 6, 'Continuous'), lw: int(r, 370, -3) }); LH.set(get(r, 5), nm); }
      else if (t === 'LTYPE') { const pat = all(r, 49).map(Number).filter(Number.isFinite); if (pat.some((x) => x < 0)) LT.set(String(get(r, 2)).toUpperCase(), pat); }
      else if (t === 'STYLE') { const sl = styleLook(r); ST.set(String(get(r, 2, '')).toUpperCase(), sl); if (sl.big) sl.bigK = { miss: true, font: /\.\w+$/.test(sl.big) ? sl.big : `${sl.big}.shx`, as: sl.as }; } // (beta 7.4 / 2.45.6: its fonts' flags; a style's name is read in any case, as AutoCAD reads it) ((beta 7.57, the template's fonts) its fonts said when a text is in it: styleOf)
    }
    const DEFST = { wf: 1, obl: 0, f: { b: false, i: false, x: false, fam: 0, nw: 1, hx: 0, mo: 0 } }, styleOf = (nm) => { const st = ST.get(String(nm == null ? 'Standard' : nm).toUpperCase()) || DEFST; if (st.miss) missed(st); if (st.bigK) missed(st.bigK); return st; }; // ((beta 7.57, the template's fonts) a font not bundled said once a text is drawn in its style: only the fonts that print are named (a template's table can hold dozens it never uses))
    const LTS = (() => { const v = d.headerVar('$LTSCALE'); const n = v ? parseFloat(v[1]) : 1; return Number.isFinite(n) && n > 0 ? n : 1; })();
    const IMGDEF = new Map(); for (const r of S.O) if (typ(r) === 'IMAGEDEF') IMGDEF.set(get(r, 5), String(get(r, 1, '')).replace(/^.*[\\/]/, ''));
    // block boxes (once each), for culling what a viewport does not show
    const bbMemo = new Map(), bbox = (name) => { if (!bbMemo.has(name)) bbMemo.set(name, T.blockBox(S, name, 0)); return bbMemo.get(name); };
    const boxMemo = new WeakMap(), boxOf = (r) => { if (!boxMemo.has(r)) boxMemo.set(r, boxOf0(r)); return boxMemo.get(r); };
    const boxOf0 = (r) => {
      if (typ(r) !== 'INSERT') return T.drawnBox(S, r);
      const b = S.blocks.get(get(r, 2)), bb = bbox(get(r, 2)), ix = num(r, 10, 0), iy = num(r, 20, 0);
      if (!b || !bb) return [ix, iy, ix, iy];
      const bx = num(b.begin, 10, 0), by = num(b.begin, 20, 0), sx = num(r, 41, 1), sy = num(r, 42, 1), a = num(r, 50, 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const P = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]].map(([u, v]) => { const X = (u - bx) * sx, Y = (v - by) * sy; return [ix + X * c - Y * s, iy + X * s + Y * c]; });
      return [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))];
    };
    const images = new Map(); // file -> { idx, w, h }
    const imageOf = (file) => {
      if (!file) return null;
      if (images.has(file)) return images.get(file);
      const src = o.images && (o.images[file] || o.images[file.toLowerCase()]); let im = null;
      if (src) { try { const bytes = src.bytes || src, info = R.jpegInfo(bytes); im = { idx: images.size, bytes, ...info }; } catch (e) { im = null; } }
      else if (o.model) im = { idx: images.size, file }; // ((beta 7.9, Drawing preview) its place only: the Drawing draws its picture there)
      if (!im) rep.missing.add(file);
      images.set(file, im); return im;
    };

    /* beta 7.4 / 2.45.6: colours, line weights and line types by AutoCAD's rules. inh: what a block's entities take from the block
       reference they are drawn in (none outside a block): { color (its colour, resolved), layer (its layer: layer 0 in a block is the
       reference's, in turn), lw, lt }. A true colour (420) wins; BYBLOCK (0): the reference's colour (black outside a block); BYLAYER
       (256, or none): the colour of the entity's layer (of the reference's when it is on layer 0 in a block; not the reference's own
       colour, as before); colour 7 prints black on the white paper. An attribute is drawn in its block reference's (draw()). */
    const tcRGB = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const effLayer = (r, inh) => { const l = get(r, 8, '0'); return l === '0' && inh && inh.layer ? inh.layer : l; };
    const layerRGB = (nm) => { const L = LAY.get(nm) || LAY.get('0'); if (L && L.tc != null) return tcRGB(L.tc); return ACI[L ? L.color : 7] || [0, 0, 0]; };
    const aciRGB = (c, r, inh) => (c === 0 ? (inh && inh.color) || ACI[7] : c > 0 && c < 256 ? ACI[c] : layerRGB(effLayer(r, inh)));
    function colorOf(r, inh) {
      const tc = get(r, 420); if (tc != null) return tcRGB(parseInt(tc, 10));
      return aciRGB(int(r, 62, 256), r, inh);
    }
    const lwOf = (r, inh) => { let w = int(r, 370, -1); if (w === -2) return inh.lw; if (w === -1) { const L = LAY.get(effLayer(r, inh)); w = L ? L.lw : -3; } return w >= 0 ? w : -3; };
    const ltOf = (r, inh) => { let n = String(get(r, 6, 'BYLAYER')).toUpperCase(); if (n === 'BYBLOCK') return inh.lt; if (n === 'BYLAYER') { const L = LAY.get(effLayer(r, inh)); n = String(L ? L.lt : 'CONTINUOUS').toUpperCase(); } return LT.get(n) || null; };
    /** What the entities of a block reference r (an INSERT, a DIMENSION; and its attributes) take from it. */
    const blockInh = (r, inh) => ({ color: colorOf(r, inh), layer: effLayer(r, inh), lw: lwOf(r, inh), lt: ltOf(r, inh) });

    /** Draws records with M (to page pt); ctx: { ops, k (pt per paper unit), frozen, inh, depth, page box for culling } */
    function draw(recs, M, ctx) {
      const { ops } = ctx;
      let ins = null, insInh = null; // beta 7.4 / 2.45.6: the block reference the attributes after it belong to
      for (let n = 0; n < recs.length; n++) {
        const r = recs[n], t = typ(r), lay = get(r, 8, '0');
        if (ctx.tag && !ctx.depth) { const w = ctx.tag.get(get(r, 5)); ctx.tag.cur = w != null ? w : (t === 'ATTRIB' || t === 'SEQEND') && ctx.tag.has(owner(r)) ? ctx.tag.get(owner(r)) : -1; ctx.tag.ldc = ctx.tag.lead && ctx.tag.lead.has(get(r, 5)) ? (t === 'LWPOLYLINE' ? 1 : 2) : 0; } // ((beta 7.10, Drawing labels) the item this record draws, for the Drawing: report.movable) ((beta 7.21, fast edits) ldc: one of its lines to what it names)
        if (t === 'INSERT') { ins = r; insInh = null; } else if (t !== 'ATTRIB') ins = null;
        if (t === 'SEQEND' || t === 'ATTDEF' || t === 'VIEWPORT' || t === 'VERTEX') continue;
        const L = LAY.get(lay); if ((L && L.off) || ctx.frozen.has(lay) || int(r, 60, 0) === 1) { if (t === 'POLYLINE') while (n + 1 < recs.length && typ(recs[n + 1]) === 'VERTEX') n++; continue; }
        if (ctx.cull && t !== 'ATTRIB') { const b = boxOf(r); if (b && (b[2] < ctx.cull[0] || b[0] > ctx.cull[2] || b[3] < ctx.cull[1] || b[1] > ctx.cull[3])) { if (t === 'POLYLINE') while (n + 1 < recs.length && typ(recs[n + 1]) === 'VERTEX') n++; continue; } }
        const inh = t === 'ATTRIB' && ins ? insInh || (insInh = blockInh(ins, ctx.inh)) : ctx.inh; // (beta 7.4 / 2.45.6: an attribute: its BYBLOCK, its layer 0 are its block reference's, as AutoCAD draws it)
        const col = colorOf(r, inh), lwv = lwOf(r, inh), pat = ltOf(r, inh), ocs = num(r, 230, 1) < 0 && !['LINE', 'MTEXT', 'POINT', 'IMAGE'].includes(t) ? mul(M, SC(-1, 1)) : M;
        const lwPt = (lwv >= 0 ? Math.max(0.05, lwv / 100) : LW0) * 72 / 25.4;
        const rgb = (c) => `${f4(c[0] / 255)} ${f4(c[1] / 255)} ${f4(c[2] / 255)}`;
        const dash = (sc) => { if (!pat) return ''; const L2 = pat.map((x) => Math.max(Math.abs(x) * LTS * num(r, 48, 1) * sc, x === 0 ? 0.5 : 0.01)); return L2.reduce((a, b) => a + b, 0) < 1.5 ? '' : `[${L2.map(f2).join(' ')}] 0 d `; };
        const stroke = (P, closed, w, cap) => {
          if (P.length < 2) return;
          const Q = P.map(([x, y]) => ap(ocs, x, y));
          ops.push(`q ${rgb(col)} RG ${f2(w != null ? w : lwPt)} w ${cap || '1 J 1 j'} ${dash(ctx.ltk || ctx.k)}${f2(Q[0][0])} ${f2(Q[0][1])} m ${Q.slice(1).map((q) => `${f2(q[0])} ${f2(q[1])} l`).join(' ')}${closed ? ' h' : ''} S Q`);
        };
        const fill = (loops) => {
          const parts = loops.filter((P) => P.length > 2).map((P) => { const Q = P.map(([x, y]) => ap(ocs, x, y)); return `${f2(Q[0][0])} ${f2(Q[0][1])} m ${Q.slice(1).map((q) => `${f2(q[0])} ${f2(q[1])} l`).join(' ')} h`; });
          if (parts.length) ops.push(`q ${rgb(col)} rg ${parts.join(' ')} f* Q`);
        };
        if (t === 'LINE') stroke([[num(r, 10, 0), num(r, 20, 0)], [num(r, 11, 0), num(r, 21, 0)]]);
        else if (t === 'LWPOLYLINE') {
          const V = []; for (let i = 1; i < r.length; i++) { const [c, v] = r[i]; if (c === 10) V.push([+v, 0, 0]); else if (c === 20 && V.length) V[V.length - 1][1] = +v; else if (c === 42 && V.length) V[V.length - 1][2] = +v; }
          const closed = (int(r, 70, 0) & 1) === 1, w = num(r, 43, 0), ww = w > 0 ? w * scaleOf(ocs) : 0;
          stroke(bulgePts(V, closed), closed, w > 0 ? Math.max(lwPt, ww) : null, ww >= lwPt ? '0 J 0 j' : null); // (beta 7.4 / 2.45.6: a wide one square-ended and mitred, as AutoCAD draws it: the scale bar's steps)
        } else if (t === 'POLYLINE') {
          const V = []; while (n + 1 < recs.length && typ(recs[n + 1]) === 'VERTEX') { const v = recs[++n]; V.push([num(v, 10, 0), num(v, 20, 0), num(v, 42, 0)]); }
          const closed = (int(r, 70, 0) & 1) === 1; stroke(bulgePts(V, closed), closed);
        } else if (t === 'CIRCLE' || t === 'ARC') {
          const cx = num(r, 10, 0), cy = num(r, 20, 0), q = num(r, 40, 0); let a0 = t === 'ARC' ? num(r, 50, 0) : 0, a1 = t === 'ARC' ? num(r, 51, 360) : 360; if (a1 <= a0) a1 += 360;
          const N = Math.max(12, Math.ceil((a1 - a0) / 6)), P = []; for (let i = 0; i <= N; i++) { const a = (a0 + (a1 - a0) * i / N) * Math.PI / 180; P.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
          const cir = ops.wantAl && t === 'CIRCLE' && !ctx.depth; if (cir) ops.al = { k: 'C' }; // ((beta 7.22, automatic) the Drawing's list: a circle of its own (a block's turns with its block; one of its own is always drawn from its east))
          stroke(P, t === 'CIRCLE'); if (cir) ops.al = null;
        } else if (t === 'ELLIPSE') {
          const cx = num(r, 10, 0), cy = num(r, 20, 0), mx = num(r, 11, 1), my = num(r, 21, 0), k = num(r, 40, 1); let p0 = num(r, 41, 0), p1 = num(r, 42, 2 * Math.PI); if (p1 <= p0) p1 += 2 * Math.PI;
          const N = Math.max(16, Math.ceil((p1 - p0) / 0.1)), P = []; for (let i = 0; i <= N; i++) { const p = p0 + (p1 - p0) * i / N, c = Math.cos(p), s = Math.sin(p); P.push([cx + mx * c - my * k * s, cy + my * c + mx * k * s]); }
          stroke(P, false);
        } else if (t === 'SPLINE') stroke(splinePts(r), (int(r, 70, 0) & 1) === 1);
        else if (t === 'SOLID' || t === 'TRACE' || t === '3DFACE') {
          const P = [[num(r, 10, 0), num(r, 20, 0)], [num(r, 11, 0), num(r, 21, 0)], [num(r, 13, num(r, 12, 0)), num(r, 23, num(r, 22, 0))], [num(r, 12, 0), num(r, 22, 0)]];
          const hl = t === 'SOLID' && ops.wantAl && !ctx.depth && ctx.tag && ctx.tag.hl && ctx.tag.hl.has(get(r, 5)); if (hl) ops.al = { k: 'H' }; // ((beta 7.30, text highlight) the Drawing's list: a fill behind a text (et 2)
          if (t === '3DFACE') stroke([P[0], P[1], [num(r, 12, 0), num(r, 22, 0)], [num(r, 13, 0), num(r, 23, 0)]], true); else fill([P]); if (hl) ops.al = null;
        } else if (t === 'HATCH') { const H = hatchLoops(r); if (H.solid) fill(H.loops); }
        else if (t === 'WIPEOUT') { // ((beta 7.19, riser detail) a mask (AutoCAD's WIPEOUT): its boundary filled white, what is drawn before it hidden, as on paper)
          const x = num(r, 10, 0), y = num(r, 20, 0), U = [num(r, 11, 0) * num(r, 13, 1), num(r, 21, 0) * num(r, 13, 1)], V = [num(r, 12, 0) * num(r, 23, 1), num(r, 22, 0) * num(r, 23, 1)], X = all(r, 14).map(Number), Y = all(r, 24).map(Number);
          const at = (px, py) => [x + U[0] * (px + 0.5) + V[0] * (py + 0.5), y + U[1] * (px + 0.5) + V[1] * (py + 0.5)], B = int(r, 71, 1) === 1 && X.length >= 2 ? [at(X[0], Y[0]), at(X[1], Y[0]), at(X[1], Y[1]), at(X[0], Y[1])] : X.map((v, i) => at(v, Y[i]));
          const Q = B.map(([qx, qy]) => ap(ocs, qx, qy)); if (Q.length > 2) ops.push(`q 1 1 1 rg ${f2(Q[0][0])} ${f2(Q[0][1])} m ${Q.slice(1).map((q) => `${f2(q[0])} ${f2(q[1])} l`).join(' ')} h f Q`);
        }
        else if (t === 'LEADER') { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number); stroke(X.map((x, i) => [x, Y[i]])); }
        else if (t === 'TEXT' || t === 'ATTRIB') { if (t === 'ATTRIB' && (int(r, 70, 0) & 1)) continue; if (ops.wantAl) ops.alK = ctx.depth ? 'B' : t === 'TEXT' ? 'T' : 'A'; textOps(r, ocs, col, ops, lwPt); }
        else if (t === 'MTEXT') { if (ops.wantAl) ops.alK = ctx.depth ? 'B' : 'M'; mtextOps(r, M, col, ops, inh, lwPt); }
        else if (t === 'IMAGE') {
          const file = IMGDEF.get(get(r, 340)), im = imageOf(file), x = num(r, 10, 0), y = num(r, 20, 0), U = [num(r, 11, 0) * num(r, 13, 0), num(r, 21, 0) * num(r, 13, 0)], V = [num(r, 12, 0) * num(r, 23, 0), num(r, 22, 0) * num(r, 23, 0)];
          const o0 = ap(M, x, y), u = lin(M, U[0], U[1]), v = lin(M, V[0], V[1]);
          if (im) { ops.push(`q ${f4(u[0])} ${f4(u[1])} ${f4(v[0])} ${f4(v[1])} ${f2(o0[0])} ${f2(o0[1])} cm /Im${im.idx} Do Q`); rep.pictures++; }
          else ops.push(`q 0.6 0.6 0.6 RG 0.3 w ${f2(o0[0])} ${f2(o0[1])} m ${f2(o0[0] + u[0])} ${f2(o0[1] + u[1])} l ${f2(o0[0] + u[0] + v[0])} ${f2(o0[1] + u[1] + v[1])} l ${f2(o0[0] + v[0])} ${f2(o0[1] + v[1])} l h S Q`);
        } else if (t === 'INSERT' || t === 'DIMENSION') {
          if (ctx.depth > 8) continue;
          const b = S.blocks.get(get(r, 2)); if (!b) continue;
          let BM = M;
          if (t === 'INSERT') { const bx = num(b.begin, 10, 0), by = num(b.begin, 20, 0); BM = mul(mul(mul(mul(ocs, TR(num(r, 10, 0), num(r, 20, 0))), RO(num(r, 50, 0) * Math.PI / 180)), SC(num(r, 41, 1), num(r, 42, 1))), TR(-bx, -by)); }
          const bi = { color: col, layer: effLayer(r, inh), lw: lwv, lt: pat }; // (beta 7.4 / 2.45.6: blockInh(); its layer for its entities on layer 0)
          draw(b.ents, BM, { ...ctx, inh: bi, depth: ctx.depth + 1, cull: null, ltk: (ctx.ltk || ctx.k) });
        }
      }
    }
    function bulgePts(V, closed) {
      const loop = closed && V.length ? V.concat([V[0]]) : V, P = [];
      for (let i = 0; i < loop.length; i++) {
        const [x, y, b] = loop[i]; P.push([x, y]);
        if (b && i + 1 < loop.length) {
          const [x2, y2] = loop[i + 1], th = 4 * Math.atan(b), ch = Math.hypot(x2 - x, y2 - y); if (!(ch > 0)) continue;
          const rad = ch / (2 * Math.sin(th / 2)), mx = (x + x2) / 2, my = (y + y2) / 2, nx = -(y2 - y) / ch, ny = (x2 - x) / ch, dd = rad * Math.cos(th / 2), cx = mx + nx * dd, cy = my + ny * dd, a0 = Math.atan2(y - cy, x - cx), R0 = Math.abs(rad);
          const N = Math.max(4, Math.ceil(Math.abs(th) / 0.15)); for (let k = 1; k < N; k++) { const a = a0 + th * k / N; P.push([cx + R0 * Math.cos(a), cy + R0 * Math.sin(a)]); }
        }
      }
      return P;
    }
    function splinePts(r) {
      const fx = all(r, 11).map(Number), fy = all(r, 21).map(Number); if (fx.length > 1) return fx.map((x, i) => [x, fy[i]]);
      const cx = all(r, 10).map(Number), cy = all(r, 20).map(Number), K = all(r, 40).map(Number), W = all(r, 41).map(Number), p = int(r, 71, 3), C = cx.map((x, i) => [x, cy[i]]);
      if (C.length < 2 || K.length !== C.length + p + 1) return C;
      const out = [], t0 = K[p], t1 = K[C.length], N = Math.max(16, C.length * 8);
      for (let s = 0; s <= N; s++) {
        const u = Math.min(t0 + (t1 - t0) * s / N, t1 - 1e-12); let k = p; while (k < C.length - 1 && u >= K[k + 1]) k++;
        const D = []; for (let j = 0; j <= p; j++) { const w = W.length ? W[k - p + j] || 1 : 1, q = C[k - p + j]; D.push([q[0] * w, q[1] * w, w]); }
        for (let rr = 1; rr <= p; rr++) for (let j = p; j >= rr; j--) { const i = k - p + j, den = K[i + p - rr + 1] - K[i], a = den ? (u - K[i]) / den : 0; D[j] = [0, 1, 2].map((q) => (1 - a) * D[j - 1][q] + a * D[j][q]); }
        out.push([D[p][0] / D[p][2], D[p][1] / D[p][2]]);
      }
      return out;
    }
    function hatchLoops(r) {
      const k0 = r.findIndex((p) => p[0] === 100 && p[1] === 'AcDbHatch'), loops = []; if (k0 < 0) return { solid: false, loops };
      let i = k0 + 1; const next = () => r[i++] || [0, ''], val = (c) => { while (i < r.length && r[i][0] !== c) i++; return i < r.length ? r[i++][1] : null; };
      let solid = false, np = 0;
      // the header: elevation point, extrusion, pattern name, solid fill flag, associativity, number of paths
      while (i < r.length) { const [c, v] = next(); if (c === 70) solid = parseInt(v, 10) === 1; if (c === 91) { np = parseInt(v, 10) || 0; break; } }
      for (let pth = 0; pth < np && i < r.length; pth++) {
        const flags = parseInt(val(92), 10) || 0, P = [];
        if (flags & 2) {
          const hasB = parseInt(val(72), 10) || 0; val(73); const nv = parseInt(val(93), 10) || 0, V = [];
          for (let q = 0; q < nv; q++) { const x = +val(10), y = +val(20); let b = 0; if (hasB && r[i] && r[i][0] === 42) b = +next()[1]; V.push([x, y, b]); }
          P.push(...bulgePts(V, true));
        } else {
          const ne = parseInt(val(93), 10) || 0;
          for (let e = 0; e < ne; e++) {
            const et = parseInt(val(72), 10) || 0;
            if (et === 1) { const a = [+val(10), +val(20)], b = [+val(11), +val(21)]; if (!P.length) P.push(a); P.push(b); }
            else if (et === 2 || et === 3) {
              const cx = +val(10), cy = +val(20); let mx = 0, my = 0; if (et === 3) { mx = +val(11); my = +val(21); }
              const rr = +val(40), a0 = +val(50), a1 = +val(51), ccw = (parseInt(val(73), 10) || 0) !== 0;
              let s0 = a0 * Math.PI / 180, s1 = a1 * Math.PI / 180; if (!ccw) { s0 = -s0; s1 = -s1; } if (s1 < s0) s1 += 2 * Math.PI;
              const N = Math.max(8, Math.ceil((s1 - s0) / 0.12));
              for (let q = 0; q <= N; q++) { const a = s0 + (s1 - s0) * q / N; if (et === 2) P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); else { const c = Math.cos(a), s = Math.sin(a); P.push([cx + mx * c - my * rr * s, cy + my * c + mx * rr * s]); } }
            } else if (et === 4) { // a spline edge: its control points
              val(94); val(73); val(74); const nk = parseInt(val(95), 10) || 0, nc = parseInt(val(96), 10) || 0; for (let q = 0; q < nk; q++) val(40);
              for (let q = 0; q < nc; q++) P.push([+val(10), +val(20)]);
            }
          }
        }
        const ns = r[i] && r[i][0] === 97 ? parseInt(next()[1], 10) || 0 : 0; for (let q = 0; q < ns; q++) if (r[i] && r[i][0] === 330) i++;
        if (P.length > 2) loops.push(P);
      }
      return { solid, loops };
    }
    const enc = (s) => (R.pdfEsc ? R.pdfEsc(s) : String(s).replace(/[()\\]/g, (m) => `\\${m}`));
    /** A line of text from (x, y) (its baseline's left end, in the entity's space). beta 7.4 / 2.45.6: f, its font ({ b, i, x }:
     *  Helvetica, -Bold, -Oblique, -BoldOblique; an SHX font as AutoCAD draws it); obl: slant (degrees); lwPt: its line weight (pt). */
    function textLine(ops, M, col, s, x, y, ang, h, wf, f, obl, lwPt) {
      if (!s || !(h > 0)) return;
      const shx = !!(f && f.x), sh = shx ? 0 : (F.FACES[F.faceIx(f)].sh || 0); // (sh: a face the app slants itself: DejaVu Sans' italic)
      const fs = h / capOf(f), nw = !shx && f && f.nw ? f.nw : 1, c = Math.cos(ang), sn = Math.sin(ang), k = (obl ? Math.tan(obl * Math.PI / 180) : 0) + sh, o0 = ap(M, x, y), u = lin(M, c * fs * wf * nw, sn * fs * wf * nw), v = lin(M, (-sn + c * k) * fs, (c + sn * k) * fs); // ((beta 7.14, Text format) Times' and Courier's capitals as high as the text, a narrow font narrowed)
      if (Math.hypot(v[0], v[1]) < 0.4) return; // under 0.4 pt: not readable
      const rgb = `${f4(col[0] / 255)} ${f4(col[1] / 255)} ${f4(col[2] / 255)}`, tm = `${f4(u[0])} ${f4(u[1])} ${f4(v[0])} ${f4(v[1])} ${f2(o0[0])} ${f2(o0[1])} Tm (${enc(s)}) Tj`;
      if (!shx) { ops.push(`BT ${rgb} rg /${fontRes(f)} 1 Tf ${tm} ET`); return; }
      /* (beta 7.57, the template's fonts) an SHX font: its Hershey strokes at the line weight AutoCAD plots them with (round ends and corners). Written here as
         a text in the font H1… (so the Drawing's list keeps it a text: listOf); writePdf makes it the strokes (shxPaths). */
      ops.push(`q ${rgb} RG ${rgb} rg ${f2(lwPt > 0 ? lwPt : LW0 * 72 / 25.4)} w 1 J 1 j BT /${fontRes(f)} 1 Tf ${tm} ET Q`);
    }
    /** (beta 7.14, Text format) a text's underline: a line from a to b along its baseline from (x, y) (in its own space, turned ang), 0.15 of its height under
        it, 0.06 of its height thick (as AutoCAD draws a TrueType text's), in its colour */
    function underOps(ops, M, col, x, y, ang, h, a, b) {
      if (!(b - a > 0) || !(h > 0)) return;
      const c = Math.cos(ang), sn = Math.sin(ang), d = 0.15 * h, P = [a, b].map((t) => ap(M, x + c * t + sn * d, y + sn * t - c * d)), lw = 0.06 * h * scaleOf(M);
      if (lw < 0.02) return;
      ops.push(`q ${f4(col[0] / 255)} ${f4(col[1] / 255)} ${f4(col[2] / 255)} RG ${f2(lw)} w 0 J ${f2(P[0][0])} ${f2(P[0][1])} m ${f2(P[1][0])} ${f2(P[1][1])} l S Q`);
    }
    function textOps(r, M, col, ops, lwPt) {
      const s = special(uni(get(r, 1, ''))); if (!s.trim()) return; // ((beta 7.57) \U+XXXX read here too)
      const st = styleOf(get(r, 7)), h = num(r, 40, st.h > 0 ? st.h : 2.5), f = st.f, wf = num(r, 41, 1) || 1; // ((beta 7.57, the template's fonts) a text with no height of its own: its style's fixed height) // (beta 7.4 / 2.45.6: its own width factor, 1 when it has none, as AutoCAD reads it; the style's is what a new text starts with, not this one's)
      const ha = int(r, 72, 0), va = typ(r) === 'ATTRIB' ? int(r, 74, 0) : int(r, 73, 0), ang = num(r, 50, 0) * Math.PI / 180, fs = h / capOf(f);
      const w = widthEm(s, f) * fs * wf;
      let ax = num(r, 10, 0), ay = num(r, 20, 0), dx = 0, dy = 0, wfx = wf;
      if (ha || va) { ax = num(r, 11, ax); ay = num(r, 21, ay); }
      if (ha === 3 || ha === 5) { const x0 = num(r, 10, 0), y0 = num(r, 20, 0), L = Math.hypot(ax - x0, ay - y0); if (L > 0 && w > 0) wfx = wf * L / w; ax = x0; ay = y0; }
      else dx = ha === 1 || ha === 4 ? -w / 2 : ha === 2 ? -w : 0;
      dy = ha === 4 ? -h / 2 : va === 1 ? 0.29 * h : va === 2 ? -h / 2 : va === 3 ? -h : 0;
      const c = Math.cos(ang), sn = Math.sin(ang), x0 = ax + dx * c - dy * sn, y0 = ay + dx * sn + dy * c;
      if (ops.wantAl) { const q = ap(M, ax, ay); ops.al = { x: q[0], y: q[1], fx: ha === 3 || ha === 5 ? -1 : ha === 1 || ha === 4 ? 0.5 : ha === 2 ? 1 : 0, k: ops.alK }; } // ((beta 7.22, automatic) the Drawing's list: where it is aligned, how much of its width is left of there)
      textLine(ops, M, col, s, x0, y0, ang, h, wfx, f, num(r, 51, 0), lwPt); // (51: v2.42.11, the street names slanted)
      if (ops.wantAl) ops.al = null;
      const raw = uni(get(r, 1, '')); if (/%%u/i.test(raw)) { let on = false, at = 0; for (const part of raw.split(/(%%[uU])/)) { if (/^%%u$/i.test(part)) { on = !on; continue; } const wd = widthEm(special(part), f) * fs * wfx; if (on) underOps(ops, M, col, x0, y0, ang, h, at, at + wd); at += wd; } } // ((beta 7.14, Text format) %%u: underlined from there to the next %%u)
    }
    function mtextOps(r, M, col, ops, inh, lwPt) {
      const raw = all(r, 3).join('') + get(r, 1, ''), s = special(plain(raw)); if (!s.trim()) return;
      const st = styleOf(get(r, 7)), h = num(r, 40, st.h > 0 ? st.h : 2.5), base = { ...st.f, w: st.wf, q: st.obl };
      // beta 7.4 / 2.45.6: its parts as its codes make them (colour, font, bold, italic, width, slant), each line a list of them; always
      // (a Tidy label's only before, and only unwrapped: the title block's values {\C256;…} printed in their red, not by their layer)
      let paras = colourRuns(raw, base); const want = s.split('\n');
      if (paras.length !== want.length || paras.some((p, i) => p.map((x) => x.s).join('') !== want[i])) paras = want.map((t) => [{ c: null, tc: null, ...base, s: t }]); // (read otherwise than plain() reads it: as one part, as before)
      const fs = h / CAP, pitch = h * 5 / 3 * num(r, 44, 1), att = Math.min(9, Math.max(1, int(r, 71, 1))), ci = (att - 1) % 3, ri = Math.floor((att - 1) / 3), refW = num(r, 41, 0);
      const key = (x) => `${x.b ? 1 : 0}${x.i ? 1 : 0}${x.x ? 1 : 0}|${x.w}|${x.q}|${x.fam || 0}|${x.nw || 1}|${x.u ? 1 : 0}|${x.x ? `${x.hx || 0}${x.mo ? 'm' : ''}` : ''}`, txt = (L) => L.map((x) => x.s).join(''), fsOf = (x) => (x && !x.x && x.fam ? h / capOf(x) : fs); // ((beta 7.14, Text format) a part's family, narrowness, underline; Times' and Courier's capitals as high as the text)
      const wOf = (L) => { let w = 0, i = 0; while (i < L.length) { let j = i, t = ''; while (j < L.length && key(L[j]) === key(L[i])) t += L[j++].s; w += widthEm(t, L[i]) * fsOf(L[i]) * L[i].w; i = j; } return w; };
      const trimEnd = (L) => { const q = L.slice(); while (q.length) { const z = q[q.length - 1], t = z.s.trimEnd(); if (t) { q[q.length - 1] = { ...z, s: t }; break; } q.pop(); } return q; };
      const trimStart = (L) => { const q = L.slice(); while (q.length) { const t = q[0].s.trimStart(); if (t) { q[0] = { ...q[0], s: t }; break; } q.shift(); } return q; };
      const lines = [];
      for (const para of paras) { // wrapped at its box's width, as AutoCAD does
        if (!(refW > 0) || wOf(para) <= refW * 1.02) { lines.push(para); continue; }
        const words = []; let wd = []; for (const x of para) for (const piece of x.s.split(/(?<=\s)/)) { if (!piece) continue; wd.push({ ...x, s: piece }); if (/\s$/.test(piece)) { words.push(wd); wd = []; } } if (wd.length) words.push(wd);
        let cur = []; for (const w of words) { if (txt(cur) && wOf(trimEnd(cur.concat(w))) > refW * 1.02) { lines.push(trimEnd(cur)); cur = trimStart(w); } else cur = cur.concat(w); } lines.push(trimEnd(cur));
      }
      const lw = lines.map(wOf), maxW = Math.max(0, ...lw), colW = refW > maxW * 0.5 ? refW : maxW;
      const Hh = h + pitch * (lines.length - 1), top = ri === 0 ? 0 : ri === 1 ? Hh / 2 : Hh, left = -(ci === 0 ? 0 : ci === 1 ? colW / 2 : colW);
      const pq = /\\p[^;]*?[x,]q([lcr])[;,]/.exec(raw), al = /\\p[^;]*q?c[;,]|\\pxqc|\\pqc/.test(raw) ? 'c' : /\\pxqr|\\pqr/.test(raw) ? 'r' : /\\pxql|\\pql/.test(raw) ? 'l' : pq ? pq[1] : 'lcr'[ci]; // ((beta 7.14, Text format) also a paragraph code with other options before its alignment: \\pxi-3,l3,qr;)
      let dir = [num(r, 11, 1), num(r, 21, 0)]; const k50 = r.findIndex((p) => p[0] === 50), k101 = r.findIndex((p) => p[0] === 101);
      if (k50 > 0 && (k101 < 0 || k50 < k101) && get(r, 11) == null) dir = [Math.cos(num(r, 50, 0)), Math.sin(num(r, 50, 0))];
      const ang = Math.atan2(dir[1], dir[0]), c = Math.cos(ang), sn = Math.sin(ang), ax = num(r, 10, 0), ay = num(r, 20, 0);
      const bg = int(r, 90, 0); if (bg & 3) { // beta 3.8: its background mask (the drawing's background: white on paper; or its colour)
        const m = Math.max(0, num(r, 45, 1.5) - 1) * h * 0.5, x0 = left - m, x1 = left + colW + m, y0 = top - Hh - m, y1 = top + m, W2 = (x, y) => ap(M, ax + x * c - y * sn, ay + x * sn + y * c);
        const fc = bg & 2 ? [255, 255, 255] : (ACI[int(r, 63, 7)] || [255, 255, 255]), Q = [W2(x0, y0), W2(x1, y0), W2(x1, y1), W2(x0, y1)];
        ops.push(`q ${f4(fc[0] / 255)} ${f4(fc[1] / 255)} ${f4(fc[2] / 255)} rg ${Q.map((q, i) => `${f2(q[0])} ${f2(q[1])} ${i ? 'l' : 'm'}`).join(' ')} h f Q`);
      }
      // a part's colour: \c a true colour; \C0 its block reference's (BYBLOCK), \C256 its layer's (BYLAYER), \Cn that colour; none: the MTEXT's
      const partCol = (x) => (x.tc ? x.tc : x.c == null ? col : aciRGB(x.c, r, inh)), sameCol = (a, b) => a === b || (a[0] === b[0] && a[1] === b[1] && a[2] === b[2]);
      const alq = ops.wantAl ? ap(M, ax, ay) : null; // ((beta 7.22, automatic) the Drawing's list: each line's MTEXT, where it is aligned, its line)
      lines.forEach((L, i) => {
        if (!txt(L).trim()) return;
        const dx = left + (al === 'c' ? (colW - lw[i]) / 2 : al === 'r' ? colW - lw[i] : 0), dy = top - h - i * pitch;
        if (alq) ops.al = { x: alq[0], y: alq[1], fx: al === 'c' ? 0.5 : al === 'r' ? 1 : 0, k: 'M', li: i, n: lines.length, np: paras.length, ci, ri, wrap: refW > 0 ? 1 : 0, parts: L.length };
        let x = dx; for (let j = 0; j < L.length;) { // the line's parts, those of one look and colour as one
          const z = L[j], cz = partCol(z); let t = '', e = j; while (e < L.length && key(L[e]) === key(z) && sameCol(partCol(L[e]), cz)) t += L[e++].s;
          if (t.trim()) textLine(ops, M, cz, t, ax + x * c - dy * sn, ay + x * sn + dy * c, ang, h, z.w, z, z.q, lwPt);
          const wt = widthEm(t, z) * fsOf(z) * z.w; if (z.u && t.trim()) underOps(ops, M, cz, ax + x * c - dy * sn, ay + x * sn + dy * c, ang, h, 0, wt); // ((beta 7.14, Text format) \L … \l: underlined)
          x += wt; j = e;
        }
      });
      if (alq) ops.al = null;
    }

    // the sheets in their tab order
    const layouts = S.layouts.filter((L) => L.name !== 'Model').sort((a, b) => int(a.rec, 71, 0) - int(b.rec, 71, 0));
    const MODEL = S.E.filter((r) => owner(r) === S.modelH && String(get(r, 67, '0')).trim() !== '1');
    const modelIns = new Set(MODEL.filter((r) => typ(r) === 'INSERT').map((r) => get(r, 5)));
    const model = []; for (const r of S.E) { const ow = owner(r); if ((ow === S.modelH && String(get(r, 67, '0')).trim() !== '1') || (typ(r) === 'ATTRIB' && modelIns.has(ow)) || (typ(r) === 'SEQEND' && modelIns.has(ow))) model.push(r); }
    /** A sheet's paper: what is on its sheet, its page (W, H: pt), pt per paper unit (k) and the matrix from the paper to the page; null:
     *  nothing to print. */
    function paperOf(L) {
      const br = S.br.get(L.brh), bn = get(br, 2), ents = bn === '*Paper_Space' ? S.E.filter((e) => String(get(e, 67, '0')).trim() === '1') : (S.blocks.get(bn) || { ents: [] }).ents;
      // the paper: the layout's plot window, else what its sheet holds
      let win = [num(L.rec, 48, 0), num(L.rec, 49, 0), num(L.rec, 140, 0), num(L.rec, 141, 0)];
      if (!(win[2] - win[0] > 1 && win[3] - win[1] > 1)) {
        const B = ents.filter((e) => typ(e) !== 'VIEWPORT').map((e) => boxOf(e)).filter(Boolean);
        if (!B.length) return null;
        win = [Math.min(...B.map((b) => b[0])), Math.min(...B.map((b) => b[1])), Math.max(...B.map((b) => b[2])), Math.max(...B.map((b) => b[3]))];
      }
      const pw = Math.max(num(L.rec, 44, 420), num(L.rec, 45, 297)) * 72 / 25.4, ph = Math.min(num(L.rec, 44, 420), num(L.rec, 45, 297)) * 72 / 25.4;
      const land = win[2] - win[0] >= win[3] - win[1], W = land ? pw : ph, H = land ? ph : pw;
      const k = Math.min(W / (win[2] - win[0]), H / (win[3] - win[1])), ox = (W - (win[2] - win[0]) * k) / 2, oy = (H - (win[3] - win[1]) * k) / 2;
      return { ents, W, H, k, PM: [k, 0, 0, k, ox - win[0] * k, oy - win[1] * k] };
    }
    /* (beta 7.9, Drawing preview) The plan's model space as its sheets print it, for the Drawing screen: draw() as the map viewport of the plan's
       sheet (mo.sheet, else GEO) draws it, with its frozen layers and at its scale (the line weights, line types and texts as printed),
       from mo.origin (model units); what is outside mo.cull ([x0, y0, x1, y1]) and the entities of mo.skip (handles) left out. Its PDF
       operators, in pt from the origin; K: pt per model unit on that sheet. The pages (toPdf) are not made. */
    function modelOps(mo) {
      const L = layouts.find((x) => x.name === (mo.sheet || 'GEO')) || layouts.find((x) => /^GEO\b/.test(x.name)), pp = L ? paperOf(L) : null; if (!pp) return null;
      const vps = pp.ents.filter((e) => typ(e) === 'VIEWPORT').slice(1).filter((v) => int(v, 69, 0) !== 1 && !(int(v, 90, 0) & 131072) && num(v, 40, 0) > 0 && num(v, 41, 0) > 0 && num(v, 45, 0) > 0)
        .sort((a, b) => num(b, 40, 0) * num(b, 41, 0) - num(a, 40, 0) * num(a, 41, 0));
      const vp = vps.find((v) => Math.abs(num(v, 40, 0) - num(v, 41, 0)) < 1) || vps[0]; if (!vp) return null; // (its map: the square one the plan aims, else the largest)
      const K = pp.k * num(vp, 41, 0) / num(vp, 45, 0), ox = +((mo.origin || [])[0]) || 0, oy = +((mo.origin || [])[1]) || 0, skip = new Set(mo.skip || []), ops = [];
      const frozen = new Set([...all(vp, 331), ...all(vp, 341)].map((h2) => LH.get(h2)).filter(Boolean));
      const tag = mo.tag instanceof Map && mo.tag.size ? mo.tag : null, opOwn = tag ? [] : null, opLead = tag ? [] : null, opAl = tag ? [] : null; // ((beta 7.10, Drawing labels) mo.tag: handle → item: each operator's item (opOwn), as drawn) ((beta 7.21, fast edits) opLead: a line to what it names) ((beta 7.22, automatic) opAl: a text's alignment)
      if (tag) { tag.cur = -1; tag.ldc = 0; ops.wantAl = true; ops.al = null; ops.push = function (...a) { for (const x of a) { Array.prototype.push.call(this, x); opOwn.push(tag.cur); opLead.push(tag.ldc || 0); opAl.push(this.al); } return this.length; }; }
      draw(skip.size ? model.filter((r) => !skip.has(get(r, 5))) : model, [K, 0, 0, K, -ox * K, -oy * K], { ops, k: K, ltk: pp.k, frozen, inh: { color: [0, 0, 0], lw: -3, lt: null }, depth: 0, cull: mo.cull || null, tag });
      return { ops, opOwn, opLead, opAl, K, sheet: L.name, origin: [ox, oy], frozen: [...frozen].sort(), fonts: oneEach([...MISS.values()]), files: Object.fromEntries([...images.values()].filter(Boolean).map((im) => [`Im${im.idx}`, im.file])) };
    }
    if (o.model) return modelOps(o.model);
    const pages = [];
    for (const L of layouts) {
      if (o.only && !o.only.includes(L.name)) continue;
      const pp = paperOf(L); if (!pp) continue;
      const { ents, W, H, k, PM } = pp, ops = [];
      // the viewports: what each shows of model space, clipped to it
      for (const vp of ents.filter((e) => typ(e) === 'VIEWPORT').slice(1)) { // (the first is the sheet itself; 68 / 69 are 0 on a sheet not open)
        if (int(vp, 69, 0) === 1 || (int(vp, 90, 0) & 131072)) continue; // the sheet's own, or turned off
        const vw = num(vp, 40, 0), vh = num(vp, 41, 0), mh = num(vp, 45, 0); if (!(vw > 0 && vh > 0 && mh > 0)) continue;
        const pcx = num(vp, 10, 0), pcy = num(vp, 20, 0), s = vh / mh, tw = num(vp, 51, 0) * Math.PI / 180;
        const tx = num(vp, 17, 0), ty = num(vp, 27, 0), vcx = num(vp, 12, 0), vcy = num(vp, 22, 0);
        // model -> paper: (x, y) - target, turned by -twist, - view centre, scaled, + the viewport's centre
        const VM = mul(mul(mul(TR(pcx, pcy), SC(s, s)), TR(-vcx, -vcy)), mul(RO(-tw), TR(-tx, -ty)));
        const frozen = new Set([...all(vp, 331), ...all(vp, 341)].map((h2) => LH.get(h2)).filter(Boolean)); // 331 (341: G-eSAA before v2.42.10)
        const half = Math.hypot(vw, vh) / 2 / s, mc = ap(mul(RO(tw), TR(0, 0)), vcx, vcy), cull = [mc[0] + tx - half, mc[1] + ty - half, mc[0] + tx + half, mc[1] + ty + half];
        const a = ap(PM, pcx - vw / 2, pcy - vh / 2), b = ap(PM, pcx + vw / 2, pcy + vh / 2);
        ops.push(`q ${f2(a[0])} ${f2(a[1])} ${f2(b[0] - a[0])} ${f2(b[1] - a[1])} re W n`);
        draw(model, mul(PM, VM), { ops, k: k * s, ltk: k, frozen, inh: { color: [0, 0, 0], lw: -3, lt: null }, depth: 0, cull });
        ops.push('Q');
      }
      draw(ents, PM, { ops, k, ltk: k, frozen: new Set(), inh: { color: [0, 0, 0], lw: -3, lt: null }, depth: 0, cull: null });
      pages.push({ name: L.name, w: W, h: H, ops });
      rep.sheets.push(L.name);
    }
    return { pages, images: [...images.values()].filter(Boolean), report: { sheets: rep.sheets, pictures: rep.pictures, missing: [...rep.missing], fonts: oneEach([...MISS.values()]) } }; // ((beta 7.57, the template's fonts) fonts: those not bundled [{ font, as }], to be said once)
  }

  /* (beta 7.57, the template's fonts) What the pages use of each font: Map(its page name, F1… a TrueType face, H1… a Hershey font → the Windows-1252 codes
     written with it) */
  const TXT_RE = /\/([FH]\d+m?) [\d.]+ Tf|\(((?:\\[\s\S]|[^\\()])*)\) Tj/g;
  function fontsUsed(pages) {
    const used = new Map();
    for (const pg of pages) for (const op of pg.ops) { if (op.indexOf(') Tj') < 0) continue; TXT_RE.lastIndex = 0; let m, cur = null;
      while ((m = TXT_RE.exec(op))) { if (m[1]) { cur = m[1]; if (!used.has(cur)) used.set(cur, new Set()); } else if (cur) { const S2 = used.get(cur), t = m[2]; for (let i = 0; i < t.length; i++) { if (t[i] === '\\' && i + 1 < t.length) i++; S2.add(t.charCodeAt(i) & 255); } } } }
    return used;
  }
  /** The TrueType faces the pages use (F's face numbers: 4 × family + 0 regular, 1 bold, 2 italic, 3 bold italic), an SHX text's unseen words' (the first) too */
  function facesUsed(pages) { const u = fontsUsed(pages), out = new Set(); for (const k of u.keys()) { if (k[0] === 'H') out.add(0); else { const ix = +k.slice(1) - 1; if (ix >= 0 && ix < F.FACES.length) out.add(ix); } } return [...out].sort((a, b) => a - b); }
  /* An SHX text (textLine's: a text in the font H1…) as the PDF draws it: its Hershey strokes, each point through the text's matrix, stroked at the line
     weight with round ends and corners (the pen AutoCAD plots an SHX font with). Under them the same words in no ink (3 Tr, the first font, as wide), so
     the PDF's text can still be found and copied. */
  const SHX_RE = /q ([\d.]+ [\d.]+ [\d.]+) RG [\d.]+ [\d.]+ [\d.]+ rg ([\d.]+) w 1 J 1 j BT \/H(\d+)(m?) 1 Tf (\S+) (\S+) (\S+) (\S+) (\S+) (\S+) Tm \(((?:\\[\s\S]|[^\\()])*)\) Tj ET Q/g;
  const shxPaths = (op) => (op.indexOf('/H') < 0 ? op : op.replace(SHX_RE, (all, rgb, lw, hx, mo, a, b, c, d, e, f, t) => {
    let s = ''; for (let i = 0; i < t.length; i++) { if (t[i] === '\\' && i + 1 < t.length) i++; s += String.fromCharCode(F.uniOf(t.charCodeAt(i) & 255) || 63); }
    const H = F.hText(s, Math.max(1, Math.min(F.HNAME.length, +hx)) - 1, !!mo), out = [`q ${rgb} RG ${lw} w 1 J 1 j`]; a = +a; b = +b; c = +c; d = +d; e = +e; f = +f;
    for (const q of H.P) for (let i = 0; i < q.length; i += 2) out.push(`${f2(a * q[i] + c * q[i + 1] + e)} ${f2(b * q[i] + d * q[i + 1] + f)} ${i ? 'l' : 'm'}`);
    const hv = F.widthEm(s, null), k = hv > 0 && H.w > 0 ? H.w / hv : 1;
    out.push(`${H.P.length ? 'S ' : ''}BT 3 Tr /F1 1 Tf ${f4(a * k)} ${f4(b * k)} ${f4(c)} ${f4(d)} ${f2(e)} ${f2(f)} Tm (${t}) Tj ET Q`); return out.join(' ');
  }));
  /** The pages as a PDF (JPEG pictures; each page's drawing compressed when deflate is given). (beta 7.57, the template's fonts) Each TrueType font a page
   *  uses is embedded, cut to the characters used (F.cut: WinAnsiEncoding, its own widths, a FontDescriptor, a map to Unicode, its file deflated with
   *  o.deflate), and only those. A font whose file is not there or cannot be embedded (o.font(face) or F.bytes(face): null) is named as before
   *  (Helvetica, Times, Courier: the PDF's own), never a failure: o.fontFail (an array, when given) gets what was not embedded and why. An SHX text:
   *  strokes (shxPaths). */
  async function writePdf(pages, images, o) {
    const parts = []; let pos = 0; const offsets = [];
    const latin1 = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
    const push = (x) => { const u = typeof x === 'string' ? latin1(x) : x; parts.push(u); pos += u.length; };
    const obj = (n, body) => { offsets[n] = pos; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    const firstImg = 7, firstPage = firstImg + images.length, info = firstPage + pages.length * 2;
    const said = new Set(), fail = (what, e) => { const t = `${what}: ${String((e && e.message) || e || 'not there').slice(0, 120)}`; if (!said.has(t)) { said.add(t); if (o && Array.isArray(o.fontFail)) o.fontFail.push(t); } };
    let used = new Map(), shx = false, faces = [];
    try { used = fontsUsed(pages); shx = [...used.keys()].some((k) => k[0] === 'H');
      if (shx) { const u1 = used.get('F1') || new Set(); for (const [k, v] of used) if (k[0] === 'H') for (const c of v) u1.add(c); used.set('F1', u1); } // (an SHX text's unseen words: in the first font)
      faces = [...used.keys()].filter((k) => k[0] === 'F').map((k) => +k.slice(1) - 1).filter((ix) => ix >= 0 && ix < F.FACES.length).sort((x, y) => x - y);
    } catch (e) { fail('the fonts used', e); used = new Map(); shx = false; faces = [0, 1, 2, 3]; }
    const bytesOf = (ix) => { try { return o && typeof o.font === 'function' ? o.font(ix) : F.bytes(ix); } catch (e) { fail(F.FACES[ix].file, e); return null; } };
    const EMB = new Map(); // (each font file embedded: its cut font, its PDF name, its two objects)
    for (const ix of faces) { const fc = F.FACES[ix], codes = used.get(`F${ix + 1}`) || []; if (EMB.has(fc.file)) { for (const c of codes) EMB.get(fc.file).codes.add(c); continue; } const raw = bytesOf(ix); if (raw && raw.length && F.ttTables(raw)) EMB.set(fc.file, { fc, raw, codes: new Set(codes) }); else fail(fc.file, 'not loaded'); }
    const extra = []; // (the objects after the Info: a font's dictionary beyond F1-F4, each embedded file's descriptor and file, a font named only: its descriptor, the map to Unicode)
    const more = faces.filter((ix) => ix >= 4).map((ix) => { extra.push({ font: ix }); return ix; });
    for (const E of [...EMB.values()]) {
      try { const unis = [...E.codes].map((c) => F.uniOf(c)).filter(Boolean); let data = F.cut(E.raw, unis); if (!data) { fail(E.fc.file, 'not cut: embedded whole'); data = E.raw; } E.len1 = data.length; E.name = F.tagOf(E.fc.ps, unis); E.filter = '';
        if (o && o.deflate) { try { data = await o.deflate(data); E.filter = ' /Filter /FlateDecode'; } catch (e) { E.filter = ''; } }
        E.data = data; extra.push({ desc: E }); E.dn = info + extra.length; extra.push({ file: E }); E.fn = info + extra.length;
      } catch (e) { fail(E.fc.file, e); EMB.delete(E.fc.file); } // (never an export that fails for a font: named, not embedded)
    }
    const NAMED = new Map(); // (a face of Carlito, Caladea or DejaVu Sans whose file is not there: named (Calibri, Cambria, Verdana) with its widths, so its texts stay where they are)
    for (const ix of more) if (ix >= 12 && !(EMB.get(F.FACES[ix].file) || {}).dn) { extra.push({ named: ix }); NAMED.set(ix, info + extra.length); }
    let tu = 0; if ([...EMB.values()].some((E) => E.dn)) { try { let data = latin1(F.toUnicode()), filter = ''; if (o && o.deflate) { try { data = await o.deflate(data); filter = ' /Filter /FlateDecode'; } catch (e) { data = latin1(F.toUnicode()); filter = ''; } } extra.push({ tu: { data, filter } }); tu = info + extra.length; } catch (e) { fail('the map to Unicode', e); tu = 0; } }
    const last = info + extra.length;
    const descOf = (fc, name, fn) => `<< /Type /FontDescriptor /FontName /${name} /Flags ${fc.fl} /FontBBox [${fc.bb.join(' ')}] /ItalicAngle ${fc.ia} /Ascent ${fc.asc} /Descent ${fc.desc} /CapHeight ${Math.round(fc.cap * 1000)} /StemV ${fc.sv}${fn ? ` /FontFile2 ${fn} 0 R` : ''} >>`;
    const fontDict = (ix) => { const fc = F.FACES[ix], E = EMB.get(fc.file);
      if (E && E.dn) return `<< /Type /Font /Subtype /TrueType /BaseFont /${E.name} /FirstChar 32 /LastChar 255 /Widths [${fc.w.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${E.dn} 0 R${tu ? ` /ToUnicode ${tu} 0 R` : ''} >>`;
      if (NAMED.has(ix)) return `<< /Type /Font /Subtype /TrueType /BaseFont /${FONTN[ix >> 2]}${FONTS4[ix % 4]} /FirstChar 32 /LastChar 255 /Widths [${fc.w.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${NAMED.get(ix)} 0 R >>`;
      return `<< /Type /Font /Subtype /Type1 /BaseFont /${FONTX[ix < 12 ? ix : ix % 4]} /Encoding /WinAnsiEncoding >>`; }; // (its file not there: the PDF's own font, as before)
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${firstPage + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`));
    for (let ix = 0; ix < 4; ix++) obj(3 + ix, () => push(faces.includes(ix) ? fontDict(ix) : '<< >>')); // (beta 7.4 / 2.45.6: the italic styles) ((beta 7.57) F1-F4: Liberation Sans' four, each embedded when a page uses it; one not used: an empty object, no font)
    images.forEach((im, i) => obj(firstImg + i, () => {
      const cs = im.comps === 1 ? '/DeviceGray' : im.comps === 4 ? '/DeviceCMYK /Decode [1 0 1 0 1 0 1 0]' : '/DeviceRGB';
      push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace ${cs} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`); push(im.bytes); push('\nendstream');
    }));
    const xo = images.map((im, i) => `/Im${im.idx} ${firstImg + i} 0 R`).join(' ');
    const fres = `${faces.filter((ix) => ix < 4).map((ix) => `/F${ix + 1} ${3 + ix} 0 R`).join(' ')}${more.map((ix, j) => ` /F${ix + 1} ${info + 1 + j} 0 R`).join('')}`.trim(); // (only the fonts the pages use)
    for (let i = 0; i < pages.length; i++) {
      const pg = pages[i]; let body = pg.ops; if (shx) body = pg.ops.map((op) => { try { return shxPaths(op); } catch (e) { fail('an SHX font', e); return op.replace(/\/H\d+m? 1 Tf/g, '/F1 1 Tf'); } }); // (its strokes cannot be made: the text in the first font, never a page that fails)
      const pn = firstPage + i * 2, raw = latin1(body.join('\n'));
      let data = raw, filter = '';
      if (o && o.deflate) { try { data = await o.deflate(raw); filter = ' /Filter /FlateDecode'; } catch (e) { data = raw; filter = ''; } }
      obj(pn, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f2(pg.w)} ${f2(pg.h)}] /Resources << /Font << ${fres} >>${xo ? ` /XObject << ${xo} >>` : ''} >> /Contents ${pn + 1} 0 R >>`));
      obj(pn + 1, () => { push(`<< /Length ${data.length}${filter} >>\nstream\n`); push(data); push('\nendstream'); });
    }
    const esc = (s) => String(s || '').replace(/[()\\]/g, (m) => `\\${m}`).replace(/[^\x20-\x7e]/g, '?');
    obj(info, () => push(`<< /Title (${esc(o && o.title)}) /Producer (G-eSAA) /Creator (G-eSAA plan sheets from the DXF) >>`));
    extra.forEach((x, j) => obj(info + 1 + j, () => {
      if (x.font != null) push(fontDict(x.font));
      else if (x.named != null) push(descOf(F.FACES[x.named], `${FONTN[x.named >> 2]}${FONTS4[x.named % 4]}`, 0));
      else if (x.tu) { push(`<< /Length ${x.tu.data.length}${x.tu.filter} >>\nstream\n`); push(x.tu.data); push('\nendstream'); }
      else if (x.desc) push(descOf(x.desc.fc, x.desc.name, x.desc.fn));
      else { push(`<< /Length ${x.file.data.length} /Length1 ${x.file.len1}${x.file.filter} >>\nstream\n`); push(x.file.data); push('\nendstream'); }
    }));
    const xref = pos;
    push(`xref\n0 ${last + 1}\n0000000000 65535 f \n`);
    for (let n = 1; n <= last; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
    push(`trailer\n<< /Size ${last + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(pos); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }

  /* (beta 7.9, Drawing preview) The plan's model space as the plan's sheets print it, for a canvas (the Drawing screen): modelOps' PDF operators
     read back as a PDF reader reads them, so what the canvas draws is what the PDF prints (the same lines, colours, line weights, line
     types, texts and symbols). o: { origin: [x, y], cull: [x0, y0, x1, y1], skip: [handle…], sheet, tag } (model units; (beta 7.10, Drawing labels) tag: a Map
     of entity handles to the item each draws (a number)). Returns null without
     a plan sheet, else { K: pt per model unit printed, sheet, origin, frozen, pts: Float32Array (x, y in model units from the origin),
     subs: Int32Array ([first point, points, closed] each subpath), items: Int32Array ([kind, index, first subpath, subpaths] each, in the
     order printed; kind 0: a line (index: styles), 1: a fill, 2: an even-odd fill, 3: a text (index: texts), 4: a picture (index: images)),
     boxes: Float32Array ([x0, y0, x1, y1] each item), own: Int32Array (each item's tag: the item its entity draws, -1: none; (beta 7.10, Drawing labels)),
     styles: [{ c: '#rrggbb', w, cap, join, dash }], texts: [{ s, f: 0 Helvetica, 1 bold,
     2 oblique, 3 bold oblique, c, m: [a, b, c, d, e, f] (1 em to model units), w: its Helvetica width (em), sc, lw: an SHX font's
     strokes, their colour and width (em) }], images: [{ name: its file, m: [a, b, c, d, e, f] (its unit square to model units) }]: each
     picture's place in the order printed (the pictures are not read), ops: the operators read }. Widths, dashes in model units. */
  const W1252 = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
  function modelList(text, o) {
    const r = layoutPages(text, { model: o || {} }); if (!r) return null;
    return { ...listOf(r.ops, r.K, r.files, r.opOwn, r.opLead, r.opAl), K: r.K, sheet: r.sheet, origin: r.origin, frozen: r.frozen, ops: r.ops.length, fonts: r.fonts || [] };
  }
  /** (beta 7.9, Drawing preview) The plan's model space for the Drawing, from the plan made (dxftpl.js: its text and report): what is on its GEO sheets
   *  and a quarter of a sheet round them, from the grid's origin, the grid's own lines and names left out (report.grid: the Drawing draws the
   *  sheets itself). As modelList; null without a grid. (beta 7.10, Drawing labels) own: each item's index in report.movable (the label, number, pole
   *  details or photo its entity draws; -1: none), so the Drawing can find, outline and move one. */
  function planList(text, report) {
    const G = (report && report.grid) || {}, B = (G.sheets || []).map((x) => x.box), m = (+G.cell || 440) * 0.25; if (!B.length) return null;
    const cull = [Math.min(...B.map((b) => b[0])) - m, Math.min(...B.map((b) => b[1])) - m, Math.max(...B.map((b) => b[2])) + m, Math.max(...B.map((b) => b[3])) + m];
    const tag = new Map(); ((report && report.movable) || []).forEach((it, i) => (it.handles || []).forEach((h) => tag.set(h, i))); // ((beta 7.10, Drawing labels) each item the Drawing may move: its index in report.movable, own)
    /* (beta 7.21, fast edits) the Drawing's preview (the plan made with job.prevEd): lead, each item drawn that is one of its lines to what it names (report.movable
       leads); looks, the look (styles index) of each thin line the Drawing may draw (report.looks: its samples, drawn here, then left out of the list) */
    const LK = report && report.looks && typeof report.looks === 'object' ? Object.entries(report.looks) : [];
    tag.lead = new Set(((report && report.movable) || []).flatMap((it) => it.leads || [])); LK.forEach(([, h], k) => tag.set(h, -2 - k));
    tag.hl = new Set(((report && report.movable) || []).filter((it) => it && it.hl && it.hl.h).map((it) => it.hl.h)); // ((beta 7.30, text highlight) each fill behind a text
    const L = modelList(text, { origin: G.origin || [0, 0], cull, skip: (G.ents || []).filter((h) => !tag.has(h)), tag }); if (!L || !LK.length) return L; // ((beta 7.26, grid and reference items) the sheets' names that are items (report.movable): drawn, to be edited
    const looks = {}, keep = [], n = L.items.length / 4; for (let k = 0; k < n; k++) { const ow = L.own[k]; if (ow <= -2) { if (L.items[4 * k] === 0) looks[LK[-2 - ow][0]] = { ...L.styles[L.items[4 * k + 1]] }; } else keep.push(k); }
    if (keep.length === n) return { ...L, looks };
    const P = [], SB = [], IT = [], BX = [], OW = [], LD = [], ET = [], ST = [], sMap = new Map(); // (the samples' items, their subpaths, points and looks out: the list as the plan without them makes it, its looks numbered as first drawn)
    for (const k of keep) { const kind = L.items[4 * k], s0 = L.items[4 * k + 2], ns = L.items[4 * k + 3], f0 = SB.length / 3; let ix = L.items[4 * k + 1];
      if (kind <= 2) { for (let q = s0; q < s0 + ns; q++) { const f = L.subs[3 * q], c = L.subs[3 * q + 1]; SB.push(P.length / 2, c, L.subs[3 * q + 2]); for (let m = 0; m < c; m++) P.push(L.pts[2 * (f + m)], L.pts[2 * (f + m) + 1]); }
        if (!sMap.has(ix)) { sMap.set(ix, ST.length); ST.push(L.styles[ix]); } ix = sMap.get(ix); }
      IT.push(kind, ix, kind <= 2 ? f0 : 0, kind <= 2 ? ns : 0); BX.push(L.boxes[4 * k], L.boxes[4 * k + 1], L.boxes[4 * k + 2], L.boxes[4 * k + 3]); OW.push(L.own[k]); LD.push(L.lead[k]); ET.push(L.et ? L.et[k] : 0); }
    return { ...L, pts: new Float32Array(P), subs: new Int32Array(SB), items: new Int32Array(IT), boxes: new Float32Array(BX), own: new Int32Array(OW), lead: new Uint8Array(LD), et: new Uint8Array(ET), styles: ST, looks };
  }
  function listOf(ops, K, files, opOwn, opLead, opAl) {
    const P = [], SUB = [], IT = [], BX = [], OWN = [], LDF = [], ETA = [], styles = [], sIdx = new Map(), texts = [], images = [], stack = [], A = []; let ow = -1, ld = 0, al0 = null; // ((beta 7.22, automatic) ETA: 1 for a circle of the model's own) // ((beta 7.10, Drawing labels) OWN: each item's report.movable index (-1: none), from opOwn) ((beta 7.21, fast edits) LDF: a line to what it names (opLead))
    let g = { S: '#000000', F: '#000000', w: 1, J: 0, j: 0, d: null, f: 0, ff: 0, hx: 0, mo: 0, tr: 0, tw: 0, cm: null }, tm = null, sub0 = 0, cur = -1, b = null;
    const hex = (x, y, z) => `#${[x, y, z].map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('')}`;
    const styleIx = (key, mk) => { let i = sIdx.get(key); if (i == null) { i = styles.length; styles.push(mk()); sIdx.set(key, i); } return i; };
    const grow = (x, y) => { if (!b) b = [x, y, x, y]; else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } };
    const pt = (x, y) => { const X = x / K, Y = y / K; P.push(X, Y); grow(X, Y); if (cur >= 0) SUB[cur + 1]++; };
    const move = (x, y) => { cur = SUB.length; SUB.push(P.length / 2, 0, 0); pt(x, y); };
    const paint = (kind, style) => { const n = SUB.length / 3 - sub0; if (n > 0 && b) { IT.push(kind, style, sub0, n); BX.push(b[0], b[1], b[2], b[3]); OWN.push(ow); LDF.push(ld); ETA.push(al0 && al0.k === 'C' ? 1 : al0 && al0.k === 'H' ? 2 : 0); } sub0 = SUB.length / 3; cur = -1; b = null; }; // ((beta 7.30, text highlight) 2: a fill behind a text
    const boxOf = (m, x0, y0, x1, y1) => { let q = null; for (const [u, v] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const x = m[0] * u + m[2] * v + m[4], y = m[1] * u + m[3] * v + m[5]; if (!q) q = [x, y, x, y]; else { q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); } } return q; };
    const str = (s) => { let o2 = ''; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); o2 += c >= 0x80 && c < 0xA0 ? String.fromCharCode(W1252[c - 0x80] || 63) : s[i]; } return o2; };
    for (let oi = 0; oi < ops.length; oi++) {
      const op = ops[oi], n = op.length; let i = 0; ow = opOwn ? opOwn[oi] : -1; ld = opLead ? opLead[oi] : 0; al0 = opAl ? opAl[oi] : null; // ((beta 7.22, automatic) a text's alignment, model units)
      while (i < n) {
        const ch = op.charCodeAt(i);
        if (ch === 32 || ch === 10 || ch === 13 || ch === 9) { i++; continue; }
        if ((ch >= 48 && ch <= 57) || ch === 45 || ch === 46 || ch === 43) { let j = i + 1; while (j < n) { const c = op.charCodeAt(j); if ((c >= 48 && c <= 57) || c === 46 || c === 101 || c === 69 || c === 45) j++; else break; } A.push(+op.slice(i, j)); i = j; continue; }
        if (ch === 47) { let j = i + 1; while (j < n && !/[\s/\[\]()]/.test(op[j])) j++; A.push(op.slice(i + 1, j)); i = j; continue; } // a name
        if (ch === 40) { let j = i + 1, s = ''; while (j < n && op[j] !== ')') { if (op[j] === '\\' && j + 1 < n) { s += op[j + 1]; j += 2; } else s += op[j++]; } A.push({ s }); i = j + 1; continue; } // a string (pdfEsc: \( \) \\)
        if (ch === 91) { const j = op.indexOf(']', i); A.push(op.slice(i + 1, j < 0 ? n : j).trim().split(/\s+/).filter(Boolean).map(Number)); i = j < 0 ? n : j + 1; continue; } // an array of numbers
        let j = i + 1; while (j < n) { const c = op.charCodeAt(j); if (c === 32 || c === 10 || c === 13 || c === 9) break; j++; }
        const w = op.slice(i, j); i = j;
        switch (w) {
          case 'q': stack.push({ ...g }); break;
          case 'Q': g = stack.pop() || g; break;
          case 'RG': g.S = hex(A[0], A[1], A[2]); break;
          case 'rg': g.F = hex(A[0], A[1], A[2]); break;
          case 'w': g.w = A[0]; break;
          case 'J': g.J = A[0]; break;
          case 'j': g.j = A[0]; break;
          case 'd': g.d = Array.isArray(A[0]) && A[0].length ? A[0] : null; break;
          case 'm': move(A[0], A[1]); break;
          case 'l': if (cur < 0) move(A[0], A[1]); else pt(A[0], A[1]); break;
          case 'h': if (cur >= 0) SUB[cur + 2] = 1; break;
          case 're': move(A[0], A[1]); pt(A[0] + A[2], A[1]); pt(A[0] + A[2], A[1] + A[3]); pt(A[0], A[1] + A[3]); SUB[cur + 2] = 1; break;
          case 'S': { const c = g.S, lw = g.w / K, J = g.J, jn = g.j, d = g.d ? g.d.map((x) => x / K) : null;
            paint(0, styleIx(`S${c}|${lw}|${J}|${jn}|${d}`, () => ({ c, w: lw, cap: J === 1 ? 'round' : J === 2 ? 'square' : 'butt', join: jn === 1 ? 'round' : jn === 2 ? 'bevel' : 'miter', dash: d }))); break; }
          case 'f': case 'F': case 'f*': { const c = g.F; paint(w === 'f*' ? 2 : 1, styleIx(`F${c}`, () => ({ c }))); break; }
          case 'n': SUB.length = sub0 * 3; cur = -1; b = null; break; // (a clip's path: nothing drawn)
          case 'BT': tm = [1, 0, 0, 1, 0, 0]; break;
          case 'Tf': { const hm = /^H(\d+)(m?)$/.exec(A[0]), fi = hm ? 0 : +(/^F(\d+)$/.exec(A[0]) || [0, 1])[1] - 1, ok = fi >= 0 && fi < F.FACES.length; g.f = ok ? fi % 4 : 0; g.ff = ok ? Math.floor(fi / 4) : 0; g.hx = hm ? +hm[1] : 0; g.mo = hm && hm[2] ? 1 : 0; break; } // ((beta 7.57, the template's fonts) ff: its family (F.FAMS); hx: an SHX text's Hershey font, 1…) // ((beta 7.14, Text format) ff: 1 Times, 2 Courier)
          case 'Tm': tm = A.slice(0, 6); break;
          case 'Tr': g.tr = A[0]; break;
          case 'Tw': g.tw = A[0]; break;
          case 'Tj': { const s = str((A[0] && A[0].s) || ''), m = tm || [1, 0, 0, 1, 0, 0], sp = (s.match(/ /g) || []).length, wE = g.hx ? F.hWidth(s, g.hx - 1, g.mo) : widthEm(s, { b: g.f === 1 || g.f === 3, i: g.f >= 2, fam: g.ff }) + (g.tw || 0) * sp, mm = m.map((v) => v / K);
            /* (beta 7.57, the template's fonts) w: its width in em, its font's own (the Drawing draws it with the same bundled font: no stretching); an SHX text:
               hx (its Hershey font, 1…), mo (monotxt), c and sc its colour, lw its strokes' width (model units) */
            texts.push({ s, f: g.f, c: g.hx ? g.S : g.F, m: mm, w: wE, sc: g.hx ? g.S : null, lw: g.hx ? g.w / K : 0, ...(g.hx ? { hx: g.hx, ...(g.mo ? { mo: 1 } : {}) } : {}), ...(g.ff ? { ff: g.ff } : {}), ...(al0 ? { al: { ...al0, x: al0.x / K, y: al0.y / K } } : {}) }); // ((beta 7.14, Text format) ff: its family, for the Drawing's canvas)
            IT.push(3, texts.length - 1, 0, 0); BX.push(...boxOf(mm, 0, -0.25, wE, 1)); OWN.push(ow); LDF.push(ld); ETA.push(0); break; }
          case 'cm': g.cm = A.slice(0, 6); break;
          case 'Do': { const m = (g.cm || [1, 0, 0, 1, 0, 0]).map((v) => v / K); images.push({ name: (files && files[A[0]]) || A[0], m }); IT.push(4, images.length - 1, 0, 0); BX.push(...boxOf(m, 0, 0, 1, 1)); OWN.push(ow); LDF.push(ld); ETA.push(0); break; }
          default: break; // (ET, W, W*: nothing to draw)
        }
        A.length = 0;
      }
    }
    return { pts: new Float32Array(P), subs: new Int32Array(SUB), items: new Int32Array(IT), boxes: new Float32Array(BX), own: new Int32Array(OWN), lead: new Uint8Array(LDF), et: new Uint8Array(ETA), styles, texts, images };
  }

  async function toPdf(text, o) {
    const L = layoutPages(text, o || {}), ff = [];
    try { await F.load(facesUsed(L.pages)); } catch (e) { ff.push(`the fonts: ${String((e && e.message) || e).slice(0, 120)}`); } // ((beta 7.57, the template's fonts) the bundled fonts its pages use, fetched now (the page; in the tests they are read from the folder); one that does not come: named, not embedded)
    const pdf = await writePdf(L.pages, L.images, { ...(o || {}), fontFail: ff });
    /** @type {any} */ (pdf).report = { ...L.report, fontFail: ff }; // (fontFail: what could not be embedded and why; [] when every font used is in the PDF)
    return pdf;
  }
  /* (beta 7.21, fast edits) The owner: "is there a much better way that the editing simply works fast enough without recalculation or redrawing the plan so
     much and eating time?". With the plan's places kept (dxftpl.js job.lock), moving an item on the Drawing changes only that item in the plan the export makes:
     planMove draws it there at once, on the preview's display list (planList's, made with job.prevEd), as the plan builder draws it (DT's rules and those of
     the items placed by hand), so no plan is made again for it. L: the list; M: report.movable it was made with (its ed, leads); moves: [{ i (M's index), at:
     [dE, dN] (its pin's at as kept: its box's middle from its anchor), rot (a pole's details: its angle as kept) }]; o.sheets: the printed sheets' boxes.
     Returns { L, mv: { i: { box, how, line } } } (a new list; the items' report entries as the plan will have them), or { why } when a move cannot be drawn
     exactly here (the plan made behind it then): a kind it does not draw (a cable's label, a Tidy block, a tower…), its lines' look not known, a pole's
     details turned or lined up at their other end, a photo that was made smaller, a place off the printed sheets (the plan adds a sheet there).
     (beta 7.22, parts) An element's parts (report.movable par: its ID, its lat / long, a landmark's name…) that have no place of their own (placed) go with it,
     as far, as the plan moves them; a closure's bubble circle (bubble: its pointer turned to its lines) is made behind. */
  const pmAdd = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k], pmDist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const pmUnit = (a, b) => { const L = pmDist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const pmNear = (B, q) => { const u = [Math.cos(B.a * Math.PI / 180), Math.sin(B.a * Math.PI / 180)], dx = q[0] - B.cx, dy = q[1] - B.cy, x = Math.max(-B.w / 2, Math.min(B.w / 2, dx * u[0] + dy * u[1])), y = Math.max(-B.h / 2, Math.min(B.h / 2, -dx * u[1] + dy * u[0])); return [B.cx + u[0] * x - u[1] * y, B.cy + u[1] * x + u[0] * y]; };
  const pmRead = (deg) => { let d = ((deg % 360) + 360) % 360; if (d > 90 && d <= 270) d -= 180; return d; };
  /** (beta 7.84; dxftpl.js ptrGeo, the same) a label's arrow, from where the label is: B its box { cx, cy, w, h, a }, P { at (what it points to) or pcs (the cable's
   *  lines: it points to the nearest of it), R (how far round it stands off), th (its letters' height) } → { a0 (its tail, at the label's edge nearest to it), b0 (its head's foot), a1 (its tip), v, far (there is room for a line) };
   *  tip inside the label: all in one point, nothing to see. dxftpl.js and dxfpdf.js have the same. */
  function ptrGeo(B, P) {
    const A = (B.a || 0) * Math.PI / 180, c = Math.cos(A), s = Math.sin(A), D = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), edge = (q) => { const x = q[0] - B.cx, y = q[1] - B.cy, u = x * c + y * s, w = -x * s + y * c, U = Math.max(-B.w / 2, Math.min(B.w / 2, u)), W = Math.max(-B.h / 2, Math.min(B.h / 2, w)); return { q: [B.cx + U * c - W * s, B.cy + U * s + W * c], in: Math.abs(u) <= B.w / 2 && Math.abs(w) <= B.h / 2 }; };
    let t = P.at || null; if (Array.isArray(P.pcs)) { let b = null; for (const L of P.pcs) for (let k = 1; k < L.length; k++) { const p = L[k - 1], q = L[k], x = q[0] - p[0], y = q[1] - p[1], l2 = x * x + y * y || 1e-9; let m = [B.cx, B.cy], z = null; for (let n = 0; n < 3; n++) { const f = Math.max(0, Math.min(1, ((m[0] - p[0]) * x + (m[1] - p[1]) * y) / l2)); z = [p[0] + x * f, p[1] + y * f]; m = edge(z).q; } const d = D(z, m); if (!b || d < b.d - 1e-6) b = { d, z }; } if (b) t = b.z; }
    if (!t) return null; const E = edge(t), th = P.th || 1, L = D(E.q, t), ah = 0.9 * th; if (E.in || L < 1e-6) return { a0: t.slice(), b0: t.slice(), a1: t.slice(), v: [0, 0], far: false, none: true };
    const v = [(E.q[0] - t[0]) / L, (E.q[1] - t[1]) / L], ad = (p, k) => [p[0] + v[0] * k, p[1] + v[1] * k], a0 = ad(E.q, -0.25 * th), a1 = ad(t, (P.R || 0) + 0.15 * th), b0 = ad(a1, ah), gap = L - 0.25 * th - (P.R || 0) - 0.15 * th; if (gap < 0.35 * ah) return { a0: t.slice(), b0: t.slice(), a1: t.slice(), v: [0, 0], far: false, none: true };
    return { a0, a1, b0, v, far: gap > ah * 1.05 };
  }
  function planMove(L, M, moves, o) {
    const OX = L.origin[0], OY = L.origin[1], IT = L.items, SB = L.subs, n = IT.length / 4, P = Float32Array.from(L.pts), BXa = Float32Array.from(L.boxes), texts = L.texts.slice(), images = L.images.slice(), styles = L.styles.slice();
    const sheets = (o && o.sheets) || [], inSheets = (q) => sheets.some((b) => q[0] >= b[0] - 1e-6 && q[0] <= b[2] + 1e-6 && q[1] >= b[1] - 1e-6 && q[1] <= b[3] + 1e-6);
    const boxIn = (B) => { const a = B.a * Math.PI / 180, c = Math.cos(a), s2 = Math.sin(a); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([x, y]) => inSheets([B.cx + c * x * B.w / 2 - s2 * y * B.h / 2, B.cy + s2 * x * B.w / 2 + c * y * B.h / 2])); };
    const lineIn = (A) => !A || A.every((q, i) => i === 0 || [0, 0.25, 0.5, 0.75, 1].every((t) => inSheets([A[i - 1][0] + (q[0] - A[i - 1][0]) * t, A[i - 1][1] + (q[1] - A[i - 1][1]) * t])));
    const byI = new Map(); for (let k = 0; k < n; k++) { const ow = L.own[k]; if (ow >= 0) (byI.get(ow) || byI.set(ow, []).get(ow)).push(k); }
    const drop = new Set(), repl = new Map(), tail = [], mv = {}; // (repl: an item's first drawn thing → its new ones in its place; tail: new lines, last, as the plan adds them last)
    const kidsOf = new Map(); M.forEach((x, j) => { if (x && x.par != null) (kidsOf.get(x.par) || kidsOf.set(x.par, []).get(x.par)).push(j); }); // ((beta 7.22, parts) each element's parts)
    const styleOf = (st) => { const k = styles.findIndex((x) => x.c === st.c && x.w === st.w && x.cap === st.cap && x.join === st.join && JSON.stringify(x.dash) === JSON.stringify(st.dash)); if (k >= 0) return k; styles.push({ ...st }); return styles.length - 1; };
    const lineOf = (A, style, ow, ld) => ({ kind: 0, style, subs: [{ pts: A.map((q) => [q[0] - OX, q[1] - OY]), cl: 0 }], own: ow, lead: ld });
    const fillOf = (A, style, ow, ld, kind) => ({ kind: kind || 1, style, subs: [{ pts: A.map((q) => [q[0] - OX, q[1] - OY]), cl: 1 }], own: ow, lead: ld });
    const ptsOf = (k) => { const s0 = IT[4 * k + 2], ns = IT[4 * k + 3], out = []; for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1], pts = []; for (let m = 0; m < c; m++) pts.push([P[2 * (f + m)], P[2 * (f + m) + 1]]); out.push({ pts, cl: SB[3 * q + 2] }); } return out; };
    const shift = (k, d, keep1) => { const kind = IT[4 * k]; // (an item's drawn thing moved by d; keep1: a line to what it names, its first point kept)
      if (kind <= 2) { const s0 = IT[4 * k + 2], ns = IT[4 * k + 3]; for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; for (let m = keep1 && q === s0 ? 1 : 0; m < c; m++) { P[2 * (f + m)] += d[0]; P[2 * (f + m) + 1] += d[1]; } }
        BXa[4 * k] += keep1 ? 0 : d[0]; BXa[4 * k + 1] += keep1 ? 0 : d[1]; BXa[4 * k + 2] += keep1 ? 0 : d[0]; BXa[4 * k + 3] += keep1 ? 0 : d[1]; if (keep1) rebox(k); return; }
      if (kind === 3) { const t = texts[IT[4 * k + 1]]; texts[IT[4 * k + 1]] = { ...t, m: [t.m[0], t.m[1], t.m[2], t.m[3], t.m[4] + d[0], t.m[5] + d[1]], ...(t.al ? { al: { ...t.al, x: t.al.x + d[0], y: t.al.y + d[1] } } : {}) }; } // ((beta 7.22, automatic) its alignment with it)
      else { const im = images[IT[4 * k + 1]]; images[IT[4 * k + 1]] = { ...im, m: [im.m[0], im.m[1], im.m[2], im.m[3], im.m[4] + d[0], im.m[5] + d[1]] }; }
      BXa[4 * k] += d[0]; BXa[4 * k + 1] += d[1]; BXa[4 * k + 2] += d[0]; BXa[4 * k + 3] += d[1]; };
    const turnK = (k, c0, a) => { const c = [c0[0] - OX, c0[1] - OY], A = a * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), R2 = (x, y) => [c[0] + (x - c[0]) * ca - (y - c[1]) * sa, c[1] + (x - c[0]) * sa + (y - c[1]) * ca], kind = IT[4 * k]; // ((beta 7.22, automatic) a pole's details turned with their stack)
      if (kind <= 2) { const s0 = IT[4 * k + 2], ns = IT[4 * k + 3]; for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], cn = SB[3 * q + 1]; for (let m = 0; m < cn; m++) { const v = R2(P[2 * (f + m)], P[2 * (f + m) + 1]); P[2 * (f + m)] = v[0]; P[2 * (f + m) + 1] = v[1]; } } rebox(k); return; }
      const X = kind === 3 ? texts : images, ix = IT[4 * k + 1], t = X[ix], m = t.m, e = R2(m[4], m[5]), al = t.al ? R2(t.al.x, t.al.y) : null;
      X[ix] = { ...t, m: [m[0] * ca - m[1] * sa, m[0] * sa + m[1] * ca, m[2] * ca - m[3] * sa, m[2] * sa + m[3] * ca, e[0], e[1]], ...(al ? { al: { ...t.al, x: al[0], y: al[1] } } : {}) };
      const B0 = kind === 3 ? [0, -0.25, t.w, 1] : [0, 0, 1, 1], M2 = X[ix].m; let b = null; for (const [u, v] of [[B0[0], B0[1]], [B0[2], B0[1]], [B0[2], B0[3]], [B0[0], B0[3]]]) { const x = M2[0] * u + M2[2] * v + M2[4], y = M2[1] * u + M2[3] * v + M2[5]; b = b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] : [x, y, x, y]; } for (let j = 0; j < 4; j++) BXa[4 * k + j] = b[j]; };
    const rebox = (k) => { const s0 = IT[4 * k + 2], ns = IT[4 * k + 3]; let b = null; for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; for (let m = 0; m < c; m++) { const x = P[2 * (f + m)], y = P[2 * (f + m) + 1]; if (!b) b = [x, y, x, y]; else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } } } if (b) for (let j = 0; j < 4; j++) BXa[4 * k + j] = b[j]; };
    const isOpen = (k) => IT[4 * k] === 0 && IT[4 * k + 3] === 1 && !SB[3 * IT[4 * k + 2] + 2];
    /** (a measure within a millimetre of where the plan draws a line or not, or lines a text up at its other end: the plan's own arithmetic decides it) */
    const edge = (...xs) => xs.some(([a, b]) => Math.abs(a - b) < 1e-3);
    for (const mvx of moves) {
      const i = mvx.i, m = M[i]; if (!m || !Array.isArray(mvx.at)) return { i, why: 'no such item' }; const K = byI.get(i) || [], ed = m.ed || {}, kind = m.kind; // ((beta 7.22, automatic) i: which move could not be drawn)
      if (m.hidden) return { i, why: 'hidden' };
      const an = m.anchor, T = [an[0] + mvx.at[0], an[1] + mvx.at[1]], C = [m.box[0], m.box[1]], d = [T[0] - C[0], T[1] - C[1]], B = { cx: T[0], cy: T[1], w: m.box[2], h: m.box[3], a: m.box[4] || 0 };
      if (!boxIn(B) && kind !== 'gridname') return { i, why: 'off the printed sheets' }; // ((beta 7.26, grid and reference items) a sheet's name: no sheet added for it (dxftpl.js))
      if (kind === 'photo') { // as a photo placed by hand (dxftpl.js pinPl): its picture and frame there, its thin line to its point where it does not touch it
        if (m.block || !ed.r) return { i, why: 'a photo in a Tidy block' }; if (ed.wh && (Math.abs(ed.wh[0] - B.w) > 1e-6 || Math.abs(ed.wh[1] - B.h) > 1e-6)) return { i, why: 'a photo made smaller' };
        const dp = an, q = T, u = pmUnit(dp, q), r = ed.r, t = Math.min(Math.abs(u[0]) > 1e-9 ? (B.w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (B.h / 2) / Math.abs(u[1]) : 1e9);
        const gap = Math.hypot(Math.max(Math.abs(q[0] - dp[0]) - B.w / 2, 0), Math.max(Math.abs(q[1] - dp[1]) - B.h / 2, 0)) - r, la = pmAdd(dp, u, r + 0.3), lb = pmAdd(q, u, -t), lead = !ed.nolead && gap > 0.3 && pmDist(la, lb) > 0.5 && pmDist(dp, lb) > r + 0.3 ? [la, lb] : null; // ((stage 40, item 158) its line off: none (ed.nolead), as the plan
        if (!ed.nolead && edge([gap, 0.3], [pmDist(la, lb), 0.5], [pmDist(dp, lb), r + 0.3])) return { i, why: 'at the edge of a line' };
        const old = K.filter(isOpen), st = old.length ? IT[4 * old[0] + 1] : L.looks && L.looks[ed.lk || 'ph'] ? styleOf(L.looks[ed.lk || 'ph']) : -1; if (lead && st < 0) return { i, why: 'the look of its line' }; if (!lineIn(lead)) return { i, why: 'its line off the printed sheets' };
        const body = K.filter((k) => !isOpen(k)); body.forEach((k) => shift(k, d)); old.forEach((k) => drop.add(k));
        if (K.length) repl.set(K[0], [...(lead ? [lineOf(lead, st, i, 1)] : []), ...body.map((k) => ({ k }))]); body.forEach((k) => drop.add(k)); // ((beta 7.22, automatic) lead 1
        mv[i] = { box: [T[0], T[1], B.w, B.h, B.a], how: 'by hand', line: lead }; continue;
      }
      if (kind === 'number') { // as a number placed by hand (dxftpl.js numPinGeo): its circle and number there, its shadow, its line to its point where it stands away
        if (m.block || ed.tidy || !ed.r) return { i, why: 'a number in a Tidy block' };
        const dp = an, q = T, u = pmUnit(dp, q), la0 = pmAdd(dp, u, ed.r + 0.2), lb0 = pmAdd(q, u, -ed.nd / 2), far = !ed.nolead && pmDist(la0, lb0) > (ed.lead ? 0.5 : Math.max(0.5, ed.g + 1.5)) && (la0[0] - dp[0]) * (lb0[0] - la0[0]) + (la0[1] - dp[1]) * (lb0[1] - la0[1]) > 0; // ((stage 40, item 158) its line off: none
        if (!ed.nolead && edge([pmDist(la0, lb0), ed.lead ? 0.5 : Math.max(0.5, ed.g + 1.5)], [(la0[0] - dp[0]) * (lb0[0] - la0[0]) + (la0[1] - dp[1]) * (lb0[1] - la0[1]), 0])) return { i, why: 'at the edge of a line' };
        const la = far ? la0 : null, lb = far ? pmAdd(q, u, -(ed.D || ed.hT) / 2 - 0.2) : null, lead = !!(la && pmDist(la, lb) > 0.5), so = ed.so; if (la && edge([pmDist(la, lb), 0.5])) return { i, why: 'at the edge of a line' };
        const circ = K.filter((k) => IT[4 * k] === 0 && !isOpen(k)), tx = K.filter((k) => IT[4 * k] === 3), sc = ed.sh && ed.D ? circ[0] : null, mc = ed.D ? circ[circ.length - 1] : null, hf = K.filter((k) => L.et && L.et[k] === 2); // ((beta 7.30) hf: the fill behind its number
        if (lead && (mc == null || (ed.sh && sc == null))) return { i, why: 'the look of its line' }; if (lead && !lineIn([la, lb])) return { i, why: 'its line off the printed sheets' };
        [...circ, ...tx, ...hf].forEach((k) => shift(k, d)); const sh = [la, lb].map((v) => (v ? [v[0] + so, v[1] - so] : v));
        const shT = tx.length > 1 ? tx[0] : null, mT = tx[tx.length - 1];
        const G = [...(sc != null ? [{ k: sc }] : []), ...(lead && ed.sh ? [lineOf(sh, IT[4 * sc + 1], i, 1)] : []), ...hf.map((k) => ({ k })), ...(shT != null ? [{ k: shT }] : []), ...(mc != null && mc !== sc ? [{ k: mc }] : []), { k: mT }, ...(lead ? [lineOf([la, lb], IT[4 * mc + 1], i, 1)] : [])];
        K.forEach((k) => drop.add(k)); if (K.length) repl.set(K[0], G);
        mv[i] = { box: [T[0], T[1], B.w, B.h, B.a], how: 'by hand', line: lead ? [la, lb] : null }; continue;
      }
      if (kind === 'details') { // a pole's Standard stack placed by hand (dxftpl.js stackPin): lined up at the end nearer its pole, its thin line to it where it stands further out
        if (ed.tidy) { // ((beta 7.22, automatic) a Tidy block placed by hand (dxftpl.js pinBlock): as it is, its number and its photo in it with it; its line to its pole drawn again by fill's rule
          const t = ed.tidy, cu = t.u, pv = [-cu[1], cu[0]], rx = t.dp[0] - T[0], ry = t.dp[1] - T[1], xl = rx * cu[0] + ry * cu[1], yl = rx * pv[0] + ry * pv[1], dx = xl < -0.3 ? 1 : xl > 0.3 ? -1 : 0;
          if (Math.abs((mvx.rot != null ? +mvx.rot : B.a) - B.a) > 0.01 && mvx.rot != null) return { i, why: 'a Tidy block turned' }; if (edge([xl, -0.3], [xl, 0.3])) return { i, why: 'at the edge of a line' };
          const W = m.with || [], Wi = W.map((w) => M.findIndex((x) => x && x.id === w)); if (Wi.some((j) => j < 0) || (t.ph && W.some((w) => /^ph:/.test(w)))) return { i, why: 'a Tidy block\'s photo beside it' };
          let rects = t.rects; const flip = new Map(); // (on its pole's other side: read from there, as tidyGeo lays it out: its lines lined up at that end, its number and its photo at that end)
          if (dx !== t.dx) { if (!t.LN || t.Wt == null) return { i, why: 'a Tidy block read from its other side' }; const B0 = !!t.bd, P0 = !!t.pw, attOf = (x) => (B0 || P0 ? (x < 0 ? 3 : 1) : x > 0 ? 1 : x < 0 ? 3 : 2), a0 = t.att, a1 = attOf(dx), L0 = -t.Wt / 2, R0 = t.Wt / 2;
            if (a1 !== a0) { const axOf = (a) => (a === 1 ? L0 + t.bw : a === 3 ? R0 - t.bw : 0), fxOf = (a) => (a === 1 ? 0 : a === 3 ? 1 : 0.5), dAx = axOf(a1) - axOf(a0);
              rects = t.LN.map(([w, tt, hh]) => [a1 === 1 ? axOf(a1) : a1 === 3 ? axOf(a1) - w : axOf(a1) - w / 2, t.top - tt, w, hh]); if (B0) rects.push([(a1 === 3 ? R0 - t.bd / 2 : L0 + t.bd / 2) - t.bd / 2, rects.length ? t.rects[t.LN.length][1] : 0, t.bd, t.bd]); if (P0) rects.push([a1 === 3 ? L0 : R0 - t.pw, t.rects[t.rects.length - 1][1], t.pw, t.rects[t.rects.length - 1][3]]);
              for (const k of K) { if (IT[4 * k] !== 3) continue; const tx = texts[IT[4 * k + 1]]; if (!tx.al || tx.al.fx !== fxOf(a0)) return { i, why: 'a Tidy block read from its other side' }; flip.set(k, { v: dAx - (fxOf(a1) - fxOf(a0)) * tx.w * Math.hypot(tx.m[0], tx.m[1]), a: dAx, fx: fxOf(a1) }); }
              const nb = B0 ? (a1 === 3 ? R0 - t.bd / 2 : L0 + t.bd / 2) - (a0 === 3 ? R0 - t.bd / 2 : L0 + t.bd / 2) : 0, np = P0 ? (a1 === 3 ? L0 : R0 - t.pw) - (a0 === 3 ? L0 : R0 - t.pw) : 0;
              for (const j of Wi) { const wk = M[j].kind; for (const k of byI.get(j) || []) { const v = wk === 'number' ? nb : wk === 'photo' ? np : 0; flip.set(k, { v, a: v }); } } } }
          let qx = xl, qy = yl, dl = Infinity; for (const [x0, yt, w, hh] of rects) { const px = Math.min(Math.max(xl, x0), x0 + w), py = Math.min(Math.max(yl, yt - hh), yt), dd = Math.hypot(px - xl, py - yl); if (dd < dl) { dl = dd; qx = px; qy = py; } }
          if (!ed.nolead && edge([dl, t.thr])) return { i, why: 'at the edge of a line' };
          let lead = null; if (dl > t.thr && !ed.nolead) { /* ((stage 40, item 158) its line off: none */ const qw = [T[0] + cu[0] * qx + pv[0] * qy, T[1] + cu[1] * qx + pv[1] * qy], u2 = [(qw[0] - t.dp[0]) / dl, (qw[1] - t.dp[1]) / dl]; lead = [pmAdd(t.dp, u2, t.rp + 0.3 / t.kk), [qw[0] - u2[0] * 0.4 / t.kk, qw[1] - u2[1] * 0.4 / t.kk]]; }
          const old = K.filter(isOpen), st = old.length ? IT[4 * old[0] + 1] : L.looks && L.looks[t.lk] ? styleOf(L.looks[t.lk]) : -1; if (lead && st < 0) return { i, why: 'the look of its line' }; if (!lineIn(lead)) return { i, why: 'its line off the printed sheets' };
          const fl = (k) => { const f = flip.get(k); if (!f || !f.v) return; shift(k, [cu[0] * f.v, cu[1] * f.v]); const t2 = IT[4 * k] === 3 ? texts[IT[4 * k + 1]] : null; if (t2 && t2.al) texts[IT[4 * k + 1]] = { ...t2, al: { ...t2.al, x: t2.al.x + cu[0] * (f.a - f.v), y: t2.al.y + cu[1] * (f.a - f.v), ...(f.fx != null ? { fx: f.fx } : {}) } }; }; // (its alignment point where the plan puts it now)
          const body = K.filter((k) => !isOpen(k)); body.forEach((k) => { fl(k); shift(k, d); }); old.forEach((k) => drop.add(k));
          const k0 = old.length ? old[0] : Math.min(...body, ...Wi.flatMap((j) => byI.get(j) || [])); if (lead && Number.isFinite(k0)) repl.set(k0, [lineOf(lead, st, i, 1)]); // (its line first: the plan writes it before its block's number and lines)
          for (const j of Wi) { for (const k of byI.get(j) || []) { fl(k); shift(k, d); } const q = M[j]; mv[j] = { box: [q.box[0] + d[0], q.box[1] + d[1], q.box[2], q.box[3], q.box[4]] }; }
          mv[i] = { box: [T[0], T[1], B.w, B.h, B.a], how: 'by hand', line: lead }; continue;
        }
        if (m.number || ed.rp == null) return { i, why: 'a Tidy block' }; const rr = pmRead(mvx.rot != null ? +mvx.rot : 0);
        const dr = ((rr - ed.rr) % 360 + 540) % 360 - 180; if (Math.abs(dr) > 0.01 && !(o && o.turn)) return { i, why: 'turned' }; // ((beta 7.22, automatic) o.turn: turned too, as the plan turns its stack about its middle)
        const uu = [Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], hd = (T[0] - an[0]) * uu[0] + (T[1] - an[1]) * uu[1], ha = hd >= 0 ? 0 : 2; if (edge([hd, 0]) || (ha !== ed.ha && !(o && o.turn && ed.pad != null))) return { i, why: 'lined up at its other end' };
        if (ha !== ed.ha) { // ((beta 7.22, automatic) now on its pole's other side: its lines lined up at the stack's other end (as stackPin lays it out with ha), each by the box's width less its own (as the PDF measures it)
          const u0 = [Math.cos(ed.rr * Math.PI / 180), Math.sin(ed.rr * Math.PI / 180)], sg = ha === 2 ? 1 : -1;
          for (const k of K) { if (IT[4 * k] !== 3) continue; const ix = IT[4 * k + 1], t = texts[ix]; if (!t.al || t.al.fx !== (ed.ha === 2 ? 1 : 0)) return { i, why: 'lined up at its other end' };
            const wd = t.w * Math.hypot(t.m[0], t.m[1]), sa = sg * (m.box[2] - 2 * (ed.pad || 0)), sh = sa - sg * wd; texts[ix] = { ...t, m: [t.m[0], t.m[1], t.m[2], t.m[3], t.m[4] + u0[0] * sh, t.m[5] + u0[1] * sh], al: { ...t.al, x: t.al.x + u0[0] * sa, y: t.al.y + u0[1] * sa, fx: ha === 2 ? 1 : 0 } };
            BXa[4 * k] += u0[0] * sh; BXa[4 * k + 2] += u0[0] * sh; BXa[4 * k + 1] += u0[1] * sh; BXa[4 * k + 3] += u0[1] * sh; } }
        const B2 = { ...B, a: rr }, Pn = pmNear(B2, an), dl = pmDist(an, Pn), w0 = dl > 1e-9 ? [(Pn[0] - an[0]) / dl, (Pn[1] - an[1]) / dl] : [1, 0], lead = !ed.nolead && dl - ed.rp > 6 ? [pmAdd(an, w0, ed.rp + 0.3), pmAdd(Pn, w0, -0.4)] : null; // ((stage 40, item 158) its line off: none
        if (!ed.nolead && edge([dl - ed.rp, 6])) return { i, why: 'at the edge of a line' };
        const old = K.filter(isOpen), st = old.length ? IT[4 * old[0] + 1] : L.looks && L.looks[ed.lk] ? styleOf(L.looks[ed.lk]) : -1; if (lead && st < 0) return { i, why: 'the look of its line' }; if (!lineIn(lead)) return { i, why: 'its line off the printed sheets' };
        const body = K.filter((k) => !isOpen(k)); if (Math.abs(dr) > 0.01) body.forEach((k) => turnK(k, C, dr)); body.forEach((k) => shift(k, d)); K.forEach((k) => drop.add(k));
        if (K.length) repl.set(K[0], [...body.map((k) => ({ k })), ...(lead ? [lineOf(lead, st, i, 1)] : [])]); // ((beta 7.22, automatic) lead 1, as above
        mv[i] = { box: [T[0], T[1], B.w, B.h, rr], how: 'by hand', line: lead }; continue;
      }
      if (kind === 'note' || kind === 'notephoto') { // ((beta 7.22, automatic) a note of the user's (dxftpl.js NOTES): drawn where it now is; its thin line to its point (ed.lead) drawn again from the edge of its box, as the plan draws it once the note is where it goes
        const old = K.filter((k) => L.lead && L.lead[k] === 1), body = K.filter((k) => !(L.lead && L.lead[k])); body.forEach((k) => shift(k, d)); let ln = null;
        if (ed.lead && !ed.nolead) { const e = pmNear(B, ed.lead); if (edge([pmDist(e, ed.lead), 0.5])) return { i, why: 'at the edge of a line' }; if (pmDist(e, ed.lead) > 0.5) { const st = old.length ? IT[4 * old[0] + 1] : L.looks && L.looks[ed.lk || 'note'] ? styleOf(L.looks[ed.lk || 'note']) : -1; if (st < 0) return { i, why: 'the look of its line' }; const u = pmUnit(ed.lead, e); ln = lineOf([ed.lead, pmAdd(e, u, -0.3)], st, i, 1); if (!lineIn(ln.subs[0].pts.map((q) => [q[0] + OX, q[1] + OY]))) return { i, why: 'its line off the printed sheets' }; } }
        K.forEach((k) => drop.add(k)); if (K.length) repl.set(K[0], [...body.map((k) => ({ k })), ...(ln ? [ln] : [])]);
        mv[i] = { box: [T[0], T[1], B.w, B.h, B.a], how: 'by hand', anchor: T.slice() }; continue;
      }
      if (['cable', 'pole', 'site', 'riserdet', 'guy', 'ground', 'arm', 'closure', 'loopsym', 'cableline', 'riserlbl', 'bubble'].includes(kind) || (ed.about)) return { i, why: `a ${kind} moved` }; // ((beta 7.22, parts) a closure's bubble circle: its pointer turned to its lines)
      // the other elements (DT: xformEl): moved, their lines to what they name keep their far end; a span's or loop's thin line, a closure's arrow drawn again
      const lead1 = K.filter((k) => L.lead && L.lead[k] === 1), lead2 = K.filter((k) => L.lead && L.lead[k] === 2), body = K.filter((k) => !(L.lead && L.lead[k]));
      body.forEach((k) => shift(k, d));
      if (kind === 'span' || kind === 'loop') {
        if (!ed.thin) return { i, why: 'its line' }; lead1.forEach((k) => drop.add(k)); lead2.forEach((k) => shift(k, [0, 0])); if (!ed.nolead) { // ((stage 40, item 158) its line off: none
        const tp = Array.isArray(ed.thin[0]) ? (() => { const [a, b] = ed.thin, dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((T[0] - a[0]) * dx + (T[1] - a[1]) * dy) / L2)); return [a[0] + t * dx, a[1] + t * dy]; })() : ed.thin;
        const e = pmNear(B, tp); if (edge([pmDist(e, tp), ed.gap])) return { i, why: 'at the edge of a line' };
        if (pmDist(e, tp) > ed.gap) { const u = pmUnit(tp, e), A = [pmAdd(tp, u, 0.3), pmAdd(e, u, -0.3)], st = lead1.length ? IT[4 * lead1[0] + 1] : L.looks && L.looks[ed.lk] ? styleOf(L.looks[ed.lk]) : -1; if (st < 0) return { i, why: 'the look of its line' }; if (!lineIn(A)) return { i, why: 'its line off the printed sheets' }; tail.push(lineOf(A, st, i, 1)); }
      } } else if ((kind === 'closurelabel' || (kind === 'cablename' && ed.clo)) && !ed.nolead) { // ((stage 40, item 158) its arrow off: moved as it is (below); ((beta 7.84) a cable's name with an arrow: the same)
        if (!ed.clo) return { i, why: 'a closure bubble' }; const E = ed.clo, G1 = E.nw ? ptrGeo(B, E) : (() => { /* (CORE and ACCESS: as before) */ const th = E.th, c = T, v = pmUnit(E.at, c), uu = [Math.cos(B.a * Math.PI / 180), Math.sin(B.a * Math.PI / 180)], ex = Math.abs(v[0] * uu[0] + v[1] * uu[1]) * B.w / 2 + Math.abs(-v[0] * uu[1] + v[1] * uu[0]) * B.h / 2, a0 = pmAdd(c, v, -(ex + 0.25 * th)), a1 = pmAdd(E.at, v, (E.R || 0) + 0.15 * th), ah = 0.9 * th; return { a0, a1, b0: pmAdd(a1, v, ah), v, far: pmDist(a0, a1) > ah * 1.05 && (a0[0] - a1[0]) * v[0] + (a0[1] - a1[1]) * v[1] > 0, old: pmDist(a0, a1) }; })(), th = E.th, ah = 0.9 * th, aw = G1.none ? 0 : 0.38 * th, { a0, a1, b0, v, far } = G1, pv = [-v[1], v[0]];
        if (G1.old != null ? edge([G1.old, ah * 1.05], [(a0[0] - a1[0]) * v[0] + (a0[1] - a1[1]) * v[1], 0]) : !G1.none && edge([(a0[0] - a1[0]) * v[0] + (a0[1] - a1[1]) * v[1], ah * 1.05])) return { i, why: 'at the edge of a line' };
        const ln = lead1.find((k) => isOpen(k)), hd = lead2.find((k) => IT[4 * k] === 1 || IT[4 * k] === 2); if (far && ln == null) return { i, why: 'a new arrow' }; if (hd == null) return { i, why: 'its arrow' };
        const R = new Map(); if (ln != null) R.set(ln, lineOf(far ? [a0, b0] : [b0, b0], IT[4 * ln + 1], i, 1)); R.set(hd, fillOf([a1, pmAdd(b0, pv, aw), pmAdd(b0, pv, -aw), pmAdd(b0, pv, -aw)], IT[4 * hd + 1], i, 2, IT[4 * hd])); // (a SOLID: as dxfpdf fills one, f*)
        for (const [k, x] of R) { drop.add(k); repl.set(k, [x]); } lead1.filter((k) => k !== ln).forEach((k) => shift(k, d, true));
      } else { lead1.forEach((k) => shift(k, d, true)); }
      mv[i] = { box: [T[0], T[1], B.w, B.h, B.a], how: 'by hand', ...(m.par != null ? { placed: true } : {}) };
      for (const j of kidsOf.get(m.id) || []) { // ((beta 7.22, parts) its parts where the plan put them: with it, as far, whole (their lines to it too); none moved twice)
        const F = M[j]; if (!F || F.hidden || F.placed || moves.some((x) => x.i === j) || mv[j]) continue; const KF = byI.get(j) || [];
        KF.forEach((k) => shift(k, d));
        mv[j] = { box: [F.box[0] + d[0], F.box[1] + d[1], F.box[2], F.box[3], F.box[4]], how: F.how };
      }
    }
    // the new list: each item as it was, moved, or replaced in its place; the new lines last
    const NP = [], NS = [], NI = [], NB = [], NO = [], NL = [], NE = [];
    const emit = (x) => { if (x.k != null) { const k = x.k, kind = IT[4 * k], f0 = NS.length / 3; if (kind <= 2) for (const sp of ptsOf(k)) { NS.push(NP.length / 2, sp.pts.length, sp.cl); for (const q of sp.pts) NP.push(q[0], q[1]); } NI.push(kind, IT[4 * k + 1], kind <= 2 ? f0 : 0, kind <= 2 ? IT[4 * k + 3] : 0); NB.push(BXa[4 * k], BXa[4 * k + 1], BXa[4 * k + 2], BXa[4 * k + 3]); NO.push(L.own[k]); NL.push(L.lead ? L.lead[k] : 0); NE.push(L.et ? L.et[k] : 0); return; }
      const f0 = NS.length / 3; let b = null; for (const sp of x.subs) { NS.push(NP.length / 2, sp.pts.length, sp.cl); for (const q of sp.pts) { NP.push(q[0], q[1]); if (!b) b = [q[0], q[1], q[0], q[1]]; else { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); } } }
      NI.push(x.kind, x.style, f0, x.subs.length); NB.push(...(b || [0, 0, 0, 0])); NO.push(x.own); NL.push(x.lead || 0); NE.push(0); };
    for (let k = 0; k < n; k++) { if (repl.has(k)) repl.get(k).forEach(emit); if (!drop.has(k)) emit({ k }); }
    tail.forEach(emit);
    return { L: { ...L, pts: new Float32Array(NP), subs: new Int32Array(NS), items: new Int32Array(NI), boxes: new Float32Array(NB), own: new Int32Array(NO), lead: new Uint8Array(NL), et: new Uint8Array(NE), styles, texts, images }, mv };
  }

  /* (beta 7.21, fast edits) A point moved on the Drawing (its record's place): drawn there at once, as near as the display list can say it, while the plan made
     with it (dxftpl.js with the places kept: what is on the point goes with it, a span's length and cable label with the middle of its span) is made behind it,
     and swapped in when it comes (the owner's video: the pole jumped back until the plan came). Not exact: a span's length still says what it said, a cable
     line's end stays cut where the symbol was. L: the preview's display list; o.shift: [[own index, [dE, dN]]] (every drawn thing of that item moved);
     o.ends: [{ i, a: [E, N], b: [E, N], d: [dE, dN] }] (a cable's line from b to the point at a: each of its points moved by d as far as it is along the way
     from b to a, so the line still runs from b to the point, and its middle goes as far as its span's length); o.runs: [{ a: [E, N], nb: [[E, N]…], r, d }]
     (a cable's run drawn as one line through its points, no item's own: its corner nearest a, within r, with a corner beside it within r of one of a's
     neighbours nb, moved by d; a road or a sheet's edge near the point is left). A new list. */
  function planNudge(L, o) {
    const OX = L.origin[0], OY = L.origin[1], IT = L.items, SB = L.subs, n = IT.length / 4, P = Float32Array.from(L.pts), BX = Float32Array.from(L.boxes), texts = L.texts.slice(), images = L.images.slice();
    const SH = new Map(o.shift || []), EN = new Map(); for (const e of o.ends || []) (EN.get(e.i) || EN.set(e.i, []).get(e.i)).push(e);
    const RU = (o.runs || []).map((u) => ({ ...u, a: [u.a[0] - OX, u.a[1] - OY], nb: u.nb.map((q) => [q[0] - OX, q[1] - OY]) })), dq = (j, q) => Math.hypot(P[j] - q[0], P[j + 1] - q[1]);
    if (RU.length) for (let k = 0; k < n; k++) { if (L.own[k] >= 0 || IT[4 * k] !== 0) continue; const s0 = IT[4 * k + 2], ns = IT[4 * k + 3]; let hit = false;
      for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; if (c < 2 || SB[3 * q + 2]) continue;
        for (const u of RU) { let jb = -1, db = u.r; for (let m = 0; m < c; m++) { const dd = dq(2 * (f + m), u.a); if (dd <= db) { db = dd; jb = m; } } if (jb < 0) continue;
          if (![jb - 1, jb + 1].some((m) => m >= 0 && m < c && u.nb.some((w) => dq(2 * (f + m), w) <= u.r))) continue;
          P[2 * (f + jb)] += u.d[0]; P[2 * (f + jb) + 1] += u.d[1]; hit = true; } }
      if (hit) { let b = null; for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; for (let m = 0; m < c; m++) { const x = P[2 * (f + m)], y = P[2 * (f + m) + 1]; if (!b) b = [x, y, x, y]; else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } } } if (b) for (let j = 0; j < 4; j++) BX[4 * k + j] = b[j]; } }
    for (let k = 0; k < n; k++) {
      const ow = L.own[k], kind = IT[4 * k], d = SH.get(ow), E = d ? null : EN.get(ow); if (!d && !E) continue;
      if (kind <= 2) { const s0 = IT[4 * k + 2], ns = IT[4 * k + 3]; let b = null;
        for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; for (let m = 0; m < c; m++) { const j = 2 * (f + m);
          if (d) { P[j] += d[0]; P[j + 1] += d[1]; } else for (const e of E) { const ux = e.a[0] - e.b[0], uy = e.a[1] - e.b[1], t = Math.max(0, Math.min(1, ((P[j] + OX - e.b[0]) * ux + (P[j + 1] + OY - e.b[1]) * uy) / (ux * ux + uy * uy || 1e-9))); P[j] += e.d[0] * t; P[j + 1] += e.d[1] * t; }
          const x = P[j], y = P[j + 1]; if (!b) b = [x, y, x, y]; else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } } }
        if (b) for (let j = 0; j < 4; j++) BX[4 * k + j] = b[j]; continue; }
      if (!d) continue;
      if (kind === 3) { const t = texts[IT[4 * k + 1]]; texts[IT[4 * k + 1]] = { ...t, m: [t.m[0], t.m[1], t.m[2], t.m[3], t.m[4] + d[0], t.m[5] + d[1]], ...(t.al ? { al: { ...t.al, x: t.al.x + d[0], y: t.al.y + d[1] } } : {}) }; } // ((beta 7.22, automatic) its alignment with it)
      else { const im = images[IT[4 * k + 1]]; images[IT[4 * k + 1]] = { ...im, m: [im.m[0], im.m[1], im.m[2], im.m[3], im.m[4] + d[0], im.m[5] + d[1]] }; }
      BX[4 * k] += d[0]; BX[4 * k + 1] += d[1]; BX[4 * k + 2] += d[0]; BX[4 * k + 3] += d[1];
    }
    return { ...L, pts: P, boxes: BX, texts, images };
  }


  /* (beta 7.22, automatic) The owner (1 Dec, on beta 7.21): "allow also to put automatic/recalculation On or Off. allowing user to edit with great detail and
     freedom as they want it to be"; asked, "No rebuild at all while the user edit … off is pointing to editing of elements and its placement". With Automatic
     Off the Drawing makes no plan for an edit: planEdit draws every edit of the plan shown at once on its display list, as the plan made with the edit draws
     it (dxftpl.js DT, in its order: 7.10's pins, the texts, the styles of 7.10's items, the other items' styles, their pins (moved, turned; their thin lines
     and arrows drawn again), 7.10's items turned, the draw order), so the export (the plan made with the edits) is what is shown. L: the display list of a
     plan made (the base: its edits since are given, not those it was made with); M: its report.movable (made with job.prevEd: ed, leads; its texts with
     their alignment, al); E: { items: [{ i, at, rot (a pin: its place from its anchor, its angle), h (its texts' size, times; 7.10's items and labels), sc
     (a symbol's size, times), col (its colour: '#rrggbb' as the list has it), lw (a line's weight: pt per model unit, as the list has it), font ({ b, i }) }],
     order: [{ i, op }] (new draw order steps, in order) }; o: { sheets }. Returns { L, mv: { i: report entry fields } } or { why, i } (that edit cannot be
     drawn here exactly: the plan is made for it). */
  const peHexOf = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(+f4(v / 255) * 255))).toString(16).padStart(2, '0')).join('')}`; // (as listOf reads a colour back from its PDF operator)
  /** an item's AutoCAD colour (1–255, as the plan takes an item's style colour; others: none) as the display list has it */
  const peColor = (c) => { const v = +c; return Number.isInteger(v) && v >= 1 && v <= 255 && ACI[v] ? peHexOf(ACI[v]) : null; };
  /** a line weight (1/100 mm, as the plan snaps it) as the display list has it: its width in model units (K: pt per model unit) */
  const peLw = (w, K) => +f2(Math.max(0.05, w / 100) * 72 / 25.4) / K;
  function planEdit(L0, M, E, o) {
    const opts = { sheets: (o && o.sheets) || [], turn: true }, items = (E && E.items) || [], byIx = new Map(items.map((e) => [e.i, e])), mv = {}, Mx = M.slice();
    const put = (i, x) => { mv[i] = { ...(mv[i] || {}), ...x }; Mx[i] = { ...Mx[i], ...x }; };
    const MVK = new Set(['details', 'number', 'photo', 'cable']), ATTK = new Set(['guy', 'ground', 'arm']), SCALEK = new Set(['pole', 'site', 'nap', 'closure', 'guy', 'ground', 'arm', 'landmark', 'notephoto', 'loopsym', 'refpin']); // ((beta 7.26) a reference pin: from its place, ed.on)
    const TXTK = new Set(['span', 'loop', 'road', 'sitename', 'sitedetails', 'closurelabel', 'details', 'number', 'cable', 'note', 'riserlbl']), SNAPK = new Set(['closure', 'loopsym']);
    const norm = (a) => { let x = ((a % 360) + 360) % 360; if (x > 180) x -= 360; return Math.abs(x) < 1e-9 ? 0 : x; };
    for (const e of items) { const m = M[e.i]; if (!m) return { i: e.i, why: 'no such item' }; if (m.hidden) return { i: e.i, why: 'hidden' }; }
    /* ((beta 7.22, parts) an element's parts (report.movable par: its ID, its lat / long, a guy's code…) that have no place of their own go with it as the plan
       moves them (dxftpl.js DT): sized with it, their places from where it is sized, their sizes kept (scaleRecs, as its own texts: 'sym'); turned with it, whole
       (their lines to it too); moved with it (planMove). A part with an edit of its own (its size, turn or place) while its element is sized or turned: made. */
    const kidsOf = new Map(); M.forEach((x, j) => { if (x && x.par != null) (kidsOf.get(x.par) || kidsOf.set(x.par, []).get(x.par)).push(j); });
    const kidsGo = (i) => { const out = []; for (const j of kidsOf.get(M[i].id) || []) { const f = byIx.get(j); if (M[j].hidden || Mx[j].placed || (f && f.at) || M[j].kind === 'bubble' || M[j].kind === 'towerarrow') continue; /* (a closure's bubble is neither sized nor turned with it; (beta 7.25) a tower's arrow: taOf below) */ if (f && ((f.h && Math.abs(f.h - 1) > 1e-9) || f.rot != null || (f.sc && Math.abs(f.sc - 1) > 1e-9))) return null; out.push(j); } return out; };
    let L = L0;
    /* 0. ((beta 7.30, text highlight) the fill behind an item's texts first (e.hl '#rrggbb'; null: none), so that its other edits move, turn and size it with its texts as
       the plan does (dxftpl.js works it out last, from its texts as they end up): a new one from the box of its texts as the plan measures them (report ed.tb: middle,
       width, height, angle, its margin), put just before its first text (a block's attribute first: made); one there: its colour; none: taken off */
    if (items.some((e) => e.hl !== undefined)) { const D0 = peDoc(L), ins = new Map(), of0 = (i) => (D0.byI.get(i) || []).map(D0.mat);
      for (const e of items) { if (e.hl === undefined) continue; const i = e.i, X = of0(i), F = X.filter((x) => x.et === 2);
        if (!e.hl && M[i].hl && M[i].hl.over) return { i, why: 'a highlight over its block taken off' }; // ((beta 7.32, highlight order) its texts go back under its block: the plan
        if (!e.hl) { F.forEach((x) => { x.gone = true; }); put(i, { hl: null }); continue; }
        const hex = peHexOf([1, 3, 5].map((k) => parseInt(String(e.hl).slice(k, k + 2), 16))); if (!/^#[0-9a-f]{6}$/.test(hex)) return { i, why: 'a highlight\'s colour' };
        if (F.length) { F.forEach((x) => { x.st = { ...x.st, c: hex }; }); put(i, { hl: { ...(M[i].hl || {}), c: hex.toUpperCase() } }); continue; }
        const tb = M[i].ed && M[i].ed.tb, TX = X.filter((x) => x.kind === 3 && !(x.t.al && x.t.al.k === 'B')); if (!tb || !TX.length) return { i, why: 'the box of its texts' }; if (TX[0].t.al && TX[0].t.al.k === 'A') return { i, why: 'a highlight behind a block\'s text' };
        if (M[i].par != null) { const w = M.findIndex((x) => x && x.id === M[i].par), K = w >= 0 ? D0.byI.get(w) || [] : []; if (K.length && Math.max(...K) > Math.min(...(D0.byI.get(i) || [Infinity]))) return { i, why: 'a highlight over its element' }; } // ((beta 7.32) a part drawn before its element: drawn over it (the plan)
        const a = tb[4] * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), hw = tb[2] / 2 + tb[5], hh = tb[3] / 2 + tb[5], O = L.origin, at = (u, v) => [tb[0] + u * c - v * sn - O[0], tb[1] + u * sn + v * c - O[1]];
        (ins.get(TX[0].k) || ins.set(TX[0].k, []).get(TX[0].k)).push({ kind: 2, st: { c: hex }, subs: [{ pts: [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)], cl: 1 }], own: i, lead: 0, et: 2 }); put(i, { hl: { c: hex.toUpperCase(), h: null } }); } // (as a SOLID fills: its corners 1, 2, 4, 3)
      D0.ins = ins; L = peEmit(D0); }
    const hlHas = (i) => !!(Mx[i] && Mx[i].hl && Mx[i].hl.c); // ((beta 7.30) an item with a fill behind its texts, now
    // 1. 7.10's pins: a pole's details (placed and turned), a number, a photo moved (planMove, the builder's own rules)
    const mv1 = items.filter((e) => e.at && ['details', 'number', 'photo'].includes(M[e.i].kind)).map((e) => ({ i: e.i, at: e.at, rot: M[e.i].kind === 'details' ? (e.rot != null ? e.rot : M[e.i].box[4]) : null }));
    if (items.some((e) => M[e.i].kind === 'cable' && (e.at || e.rot != null))) { const e = items.find((x) => M[x.i].kind === 'cable' && (x.at || x.rot != null)); return { i: e.i, why: 'a cable label moved' }; }
    if (mv1.length) { const R = planMove(L, Mx, mv1, opts); if (!R || R.why) return { i: R ? R.i : null, why: R ? R.why : 'none' }; L = R.L; for (const [i, x] of Object.entries(R.mv)) put(+i, x); }
    // the rest on the items' own drawn things, each made an object once (the others copied as they are)
    let D = peDoc(L);
    const ofI = (i) => (D.byI.get(i) || []).map(D.mat);
    /** item i's drawn things through the matrix A ([a b c d e f], model units): lines (lead 1: its first point kept; lead 2: left), texts (how: 'full', the
        whole; 'pos', where it is aligned only, its size kept; 'each', each about where it is aligned, its size times A's), pictures */
    const xf = (i, A, how, leadMode) => { for (const x of ofI(i)) peXf(x, A, how, leadMode); };
    const scl = (c, s) => [s, 0, 0, s, c[0] - L.origin[0] - s * (c[0] - L.origin[0]), c[1] - L.origin[1] - s * (c[1] - L.origin[1])];
    const rotA = (c, a) => { const A = a * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), x = c[0] - L.origin[0], y = c[1] - L.origin[1]; return [ca, sa, -sa, ca, x - ca * x + sa * y, y - sa * x - ca * y]; };
    const boxScale = (i, c, s) => { const b = Mx[i].box; put(i, { box: [c[0] + (b[0] - c[0]) * s, c[1] + (b[1] - c[1]) * s, b[2] * s, b[3] * s, b[4]] }); };
    const colorOn = (i, hex, noLead, keepW) => { for (const x of ofI(i)) { if (x.kind === 4 || x.et === 2 || (noLead && x.lead) || (keepW && x.kind <= 2 && x.st && /^#f{6}$/i.test(x.st.c))) continue; /* ((beta 7.30) its highlight keeps its own colour) */ if (x.kind === 3) { if (x.t.c === SHD && x.t.al && x.t.al.k !== 'B') continue; x.t = { ...x.t, c: hex, ...(x.t.sc ? { sc: hex } : {}) }; } else { if (x.st.c === SHD) continue; x.st = { ...x.st, c: hex }; } } };
    const SHD = peHexOf(ACI[250]);
    // 2. 7.10's items' styles: their texts' size from their middle (a Tidy block's number with its details), their lines to what they name kept at their far end
    for (const e of items) { const m = Mx[e.i]; if (!MVK.has(m.kind)) continue;
      if (e.h && Math.abs(e.h - 1) > 1e-9 && m.kind !== 'photo') { const c = [m.box[0], m.box[1]], A = scl(c, e.h); xf(e.i, A, 'full', 1); boxScale(e.i, c, e.h);
        if (m.kind === 'details' && m.number) for (const w of m.with || []) { const j = M.findIndex((x) => x.id === w && x.kind === 'number'); if (j >= 0) { xf(j, A, 'full', 1); boxScale(j, c, e.h); } } }
      if (e.font) return { i: e.i, why: 'bold or italic' };
      if (e.col && m.kind !== 'photo') colorOn(e.i, e.col); }
    /* 2b. ((beta 7.25, tower arrow) a tower's arrow (or its line, report.movable kind towerarrow) drawn again as the plan draws it (dxftpl.js, its own copy of the arrow:
       peArw*): its tail (e.arw.from), tip (to: [dE, dN] from its point; null: the plan's) and bend (bend; null: the plan's), at its width (e.sc: times); the user's
       places as the build reads them, its 25 filled pieces (a line: its two points) in place, its box their box. A line's tail back to its tower: made. */
    const at3 = (pt, v) => (Array.isArray(v) && v.length >= 2 && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) ? [pt[0] + +v[0], pt[1] + +v[1]] : null);
    const tailSet = (j) => { const f = byIx.get(j); return f && f.arw ? !!at3([0, 0], f.arw.from) : !!(M[j].arrow && M[j].arrow.set && M[j].arrow.set.from); };
    const drawnBox = (j) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const x of ofI(j)) if (x.kind <= 2) for (const sp of x.subs) for (const q of sp.pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      return x0 <= x1 ? [(x0 + x1) / 2 + L.origin[0], (y0 + y1) / 2 + L.origin[1], x1 - x0, y1 - y0, 0] : null; };
    const taNow = (j) => { const b = drawnBox(j), ln = Mx[j].arrow && Mx[j].arrow.line ? ofI(j).find((x) => x.kind === 0) : null, Q = ln ? ln.subs[0].pts.map((q) => r3([q[0] + L.origin[0], q[1] + L.origin[1]])) : null; put(j, { ...(b ? { box: b } : {}), ...(Q ? { arrow: { ...Mx[j].arrow, from: Q[Q.length - 1], path: Q } } : {}) }); }; // (its box, a line's tail, as drawn now)
    const r3 = (q) => [+q[0].toFixed(3), +q[1].toFixed(3)], taOf = (i) => (kidsOf.get(M[i].id) || []).filter((j) => M[j].kind === 'towerarrow' && !M[j].hidden);
    for (const e of items) { const m = Mx[e.i]; if (m.kind !== 'towerarrow' || (!e.arw && !(e.sc && Math.abs(e.sc - 1) > 1e-9))) continue;
      const R = (M[e.i].ed || {}).arw, S0 = (M[e.i].arrow || {}).set; if (!R || !S0) return { i: e.i, why: 'a tower\'s arrow' };
      const nw = e.arw || null, pt = R.pt, fP = nw ? at3(pt, nw.from) : S0.from ? R.A : null, tP = nw ? at3(pt, nw.to) : S0.to ? R.B : null, X = ofI(e.i), O = L.origin, rel = (q) => [q[0] - O[0], q[1] - O[1]];
      if (R.line) { if (!fP && S0.from) return { i: e.i, why: 'a tower\'s line back to its tower' }; // (its tail where its tower, turned or sized, now puts it: the plan)
        const ln = X.filter((x) => x.kind === 0); if (ln.length !== 1 || X.length !== 1 || ln[0].subs.length !== 1 || ln[0].subs[0].pts.length !== 2) return { i: e.i, why: 'a tower\'s line' };
        const q0 = fP || R.A0, tail = fP || R.autoA, tp = tP || pt, d = Math.hypot(q0[0] - tp[0], q0[1] - tp[1]), k = d > 1.8 ? 0.9 / d : 0;
        ln[0].subs = [{ pts: [rel([tp[0] + (q0[0] - tp[0]) * k, tp[1] + (q0[1] - tp[1]) * k]), rel(tail)], cl: ln[0].subs[0].cl }];
        put(e.i, { box: drawnBox(e.i), arrow: { ...m.arrow, from: r3(tail), to: r3(tp), set: { from: !!fP, to: !!tP, bend: false }, path: ln[0].subs[0].pts.map((q) => r3([q[0] + O[0], q[1] + O[1]])) } }); continue; }
      const bv = nw ? (nw.bend != null && nw.bend !== '' && Number.isFinite(+nw.bend) ? Math.max(-3, Math.min(3, +nw.bend)) : null) : S0.bend ? R.bend : null, ws = e.sc && Math.abs(e.sc - 1) > 1e-9 ? Math.max(0.2, Math.min(5, R.ws * e.sc)) : R.ws;
      const ed = !!(fP || tP || bv != null), A = fP || R.auto.A, B = tP || R.auto.B, bend = bv != null ? bv : R.auto.bend, C = ed ? peArwC(A, B, bend) : R.auto.C, P = ed ? peArwPts(A, B, C) : peArwPts(R.auto.A, R.auto.B, R.auto.C), G = peArwShape(P, R.K, ws);
      const F = X.filter((x) => x.kind === 1 || x.kind === 2); if (F.length !== 25 || X.length !== 25 || F.some((x) => x.subs.length !== 1)) return { i: e.i, why: 'a tower\'s arrow' };
      G.quads.forEach((q, j) => { F[j].subs = [{ pts: [rel(q[0]), rel(q[1]), rel(q[3]), rel(q[2])], cl: F[j].subs[0].cl }]; }); F[24].subs = [{ pts: [rel(G.head[0]), rel(G.head[1]), rel(G.head[2]), rel(G.head[2])], cl: F[24].subs[0].cl }]; // (as a SOLID draws: 1, 2, 4, 3; its head's 4th corner its 3rd)
      put(e.i, { box: drawnBox(e.i), arrow: { ...m.arrow, from: r3(A), to: r3(B), bend: +bend.toFixed(4), set: { from: !!fP, to: !!tP, bend: bv != null }, path: P.filter((q, j) => j % 4 === 0).map(r3) } });
    }
    // 3. the other items' styles: a symbol's size (from its middle; a guy, grounding or arm from where it meets its pole; a loop's symbol from its cable), a label's
    //    texts' size (from its middle; others each from where it is aligned), colour, a messenger arm's weight
    for (const e of items) { const m = Mx[e.i], k = m.kind; if (MVK.has(k)) continue; const ed = m.ed || {};
      if (k === 'cableline' && (e.col || e.lw != null) && !D.byI.has(e.i)) return { i: e.i, why: 'a span\'s cable drawn with its run' }; // (its own part cut from its run's line: the plan cuts it)
      if (e.sc && Math.abs(e.sc - 1) > 1e-9 && k !== 'towerarrow') { // ((beta 7.25) a tower's arrow: its width, above)
        if (k === 'closurelabel' && ed.bub) return { i: e.i, why: 'a closure bubble' }; if (k === 'riserdet' || !SCALEK.has(k)) return { i: e.i, why: `a ${k} sized` };
        const c = ATTK.has(k) ? (ed.about && ed.da != null ? [ed.about[0] + Math.cos(ed.da * Math.PI / 180) * (ed.rp || 0), ed.about[1] + Math.sin(ed.da * Math.PI / 180) * (ed.rp || 0)] : null) : k === 'loopsym' || k === 'refpin' ? ed.on || null : [m.box[0], m.box[1]];
        if (!c) return { i: e.i, why: 'where it is sized from' }; const A = scl(c, e.sc); for (const x of ofI(e.i)) { if (!peXf(x, A, 'sym', 1)) return { i: e.i, why: 'a text not known' }; if (!peWide(x, e.sc)) return { i: e.i, why: 'a wide line made smaller' }; } boxScale(e.i, c, e.sc);
        const K = kidsGo(e.i); if (!K) return { i: e.i, why: 'its part edited too' }; // ((beta 7.22, parts) its parts' places from where it is sized, their sizes kept)
        for (const j of K) { const X = ofI(j), tx = X.filter((x) => x.kind === 3); if (M[j].kind === 'naptext') { for (const x of X) if (!peXf(x, A, 'full', 1)) return { i: e.i, why: 'a part\'s text or line not known' }; boxScale(j, c, e.sc); continue; } /* ((stage 40, item 157) a NAP box's label: sized with its box, as the plan sizes it) */ if (X.some((x) => x.kind <= 2 && !x.lead) || !peOneAl(tx)) return { i: e.i, why: 'a part of more than one text' }; // (its box: its text, moved as far as where it is aligned)
          const a0 = [tx[0].t.al.x, tx[0].t.al.y]; for (const x of X) if (!peXf(x, A, 'sym', 1) || !peWide(x, e.sc)) return { i: e.i, why: 'a part\'s text or line not known' }; const b = Mx[j].box, d = [tx[0].t.al.x - a0[0], tx[0].t.al.y - a0[1]]; put(j, { box: [b[0] + d[0], b[1] + d[1], b[2], b[3], b[4]] }); }
        for (const j of taOf(e.i)) { if (tailSet(j)) continue; xf(j, A, 'sym', 1); taNow(j); } } // ((beta 7.25, tower arrow) as 7.24 sized it with its tower: its arrow stays, its line's tail with it (none placed by hand))
      if (e.h && Math.abs(e.h - 1) > 1e-9) {
        if (k === 'closurelabel' && ed.bub) return { i: e.i, why: 'a closure bubble' };
        if (TXTK.has(m.kit || k)) { const c = [m.box[0], m.box[1]]; xf(e.i, scl(c, e.h), 'full', 1); boxScale(e.i, c, e.h); } // ((beta 7.22, parts) a part sized as the kind it was a text of (kit))
        else { if (hlHas(e.i)) return { i: e.i, why: 'a highlighted text sized' }; /* ((beta 7.30) its fill worked out again from its texts each sized where it stands: the plan) */ for (const x of ofI(e.i)) if (x.kind === 3 && !(x.t.al && x.t.al.k === 'B') && !peXf(x, [e.h, 0, 0, e.h, 0, 0], 'each', 1)) return { i: e.i, why: 'a text not known' }; // (hEach: its own texts, each where it stands; its block's own texts as its block)
          if (m.par != null || k === 'gridname') { const X = ofI(e.i), al = peOneAl(X.filter((x) => x.kind === 3)); // ((beta 7.22, parts) a part of one text (an MTEXT's lines): its box sized from where its text is aligned, as the plan sizes it) ((beta 7.26) a sheet's name too: from its corner)
            if (!al || X.some((x) => x.kind <= 2 && !x.lead)) return { i: e.i, why: 'a part of more than one text' }; const b = Mx[e.i].box, q = [al.x + L.origin[0], al.y + L.origin[1]]; put(e.i, { box: [q[0] + (b[0] - q[0]) * e.h, q[1] + (b[1] - q[1]) * e.h, b[2] * e.h, b[3] * e.h, b[4]] }); } }
      }
      if (e.font) return { i: e.i, why: 'bold or italic' };
      if (e.col) colorOn(e.i, e.col, k === 'note', k === 'refpin'); // (a note's own colour: its text, not its line to its point) ((beta 7.26) a reference pin's: its white dot kept)
      if (e.col && k === 'towerarrow') put(e.i, { arrow: { ...Mx[e.i].arrow, own: true } });
      if (e.col && k === 'site') for (const j of taOf(e.i)) if (!M[j].arrow.own && !(byIx.get(j) || {}).col) colorOn(j, e.col); // ((beta 7.25, tower arrow) its arrow with no colour of its own: its tower's
      if (e.lw != null) { if (k !== 'messenger' && k !== 'cableline' && k !== 'refline' && k !== 'refarea' && k !== 'nap' && !(k === 'towerarrow' && m.arrow && m.arrow.line)) return { i: e.i, why: `a ${k}'s line weight` }; /* ((beta 7.26) a reference line's or area's too) ((stage 40, item 157) a NAP box's lines: all drawn in its INSERT's weight) */ for (const x of ofI(e.i)) if (x.kind === 0) x.st = { ...x.st, w: e.lw }; }
    }
    // 4. the other items' pins: turned about their middle (a guy, grounding or arm about its pole; a loop's symbol where it sits), their lines' far end kept;
    //    then moved, and their thin lines and arrows drawn again from where they are (planMove)
    const mv4 = [];
    for (const e of items) { const m = Mx[e.i], k = m.kind; if (MVK.has(k)) continue; const ed = m.ed || {};
      if (e.rot != null) { const da = norm(e.rot - (m.box[4] || 0)); if (Math.abs(da) > 1e-9) {
        if (k === 'closurelabel' && ed.bub) return { i: e.i, why: 'a closure bubble' }; if (k === 'riserdet' || k === 'riserlbl' || k === 'cableline' || k === 'bubble') return { i: e.i, why: `a ${k} turned` }; // ((beta 7.22, parts) a bubble's circle is not turned)
        const c = ATTK.has(k) ? ed.about : k === 'loopsym' && ed.on ? ed.on : [m.box[0], m.box[1]]; if (!c) return { i: e.i, why: 'where it turns about' };
        xf(e.i, rotA(c, da), 'full', 1); const b = m.box, q = peRotPt([b[0], b[1]], c, da); put(e.i, { box: [q[0], q[1], b[2], b[3], norm((b[4] || 0) + da)] });
        const K = kidsGo(e.i); if (!K) return { i: e.i, why: 'its part edited too' }; // ((beta 7.22, parts) its parts turned with it, whole)
        for (const j of K) if (M[j].kind === 'naptext') { const a1 = norm((Mx[j].box[4] || 0) + da), up = ((a1 % 360) + 360) % 360; if (M[j].ta !== 'along' || (up > 90 + 1e-9 && up <= 270 + 1e-9)) return { i: e.i, why: 'its NAP box label kept upright or level' }; } // ((stage 40, item 157) its label along it, reading upright, else level: the plan
        for (const j of K) { xf(j, rotA(c, da), 'full', 0); const bj = Mx[j].box, qj = peRotPt([bj[0], bj[1]], c, da); put(j, { box: [qj[0], qj[1], bj[2], bj[3], norm((bj[4] || 0) + da)] }); }
        for (const j of taOf(e.i)) { if (tailSet(j)) continue; xf(j, rotA(c, da), 'full', 1); taNow(j); } } } // ((beta 7.25, tower arrow) as 7.24 turned it with its tower: its arrow stays, its line's tail with it
      const moved = e.at && Math.hypot(m.anchor[0] + e.at[0] - Mx[e.i].box[0], m.anchor[1] + e.at[1] - Mx[e.i].box[1]) > 1e-9, again = (e.h && Math.abs(e.h - 1) > 1e-9) || e.rot != null;
      if (k === 'riserlbl') { // ((beta 7.22, automatic) a riser detail's label moved or sized: there, its leader drawn again straight from the edge of its texts nearest its part to its part (dxftpl.js, after the pins))
        if (!moved && !(e.h && Math.abs(e.h - 1) > 1e-9)) continue; if (!ed.rdl) return { i: e.i, why: 'a riser detail\'s label' };
        if (moved) { const b0 = Mx[e.i].box, dd = [m.anchor[0] + e.at[0] - b0[0], m.anchor[1] + e.at[1] - b0[1]]; xf(e.i, [1, 0, 0, 1, dd[0], dd[1]], 'full', 1); put(e.i, { box: [b0[0] + dd[0], b0[1] + dd[1], b0[2], b0[3], b0[4]], how: 'by hand' }); }
        const X = ofI(e.i), ln = X.find((x) => x.lead === 1 && x.kind === 0), hd = X.find((x) => x.lead === 2 && x.kind !== 0); if (!ln || !hd) return { i: e.i, why: 'a riser detail\'s label without its leader' };
        const b = Mx[e.i].box, k1 = ed.rdl.k1 || 1, tip = ed.rdl.tip, q = peToEdge({ cx: b[0], cy: b[1], w: b[2] + 1.2 * k1, h: b[3] + 1.2 * k1, a: b[4] }, tip), ah = 1.7 * k1, aw = 0.45 * k1, O = L.origin, rel = (v) => [v[0] - O[0], v[1] - O[1]];
        const dq = Math.hypot(q[0] - tip[0], q[1] - tip[1]); if (Math.abs(dq - (ah + 0.4 * k1)) < 1e-3) return { i: e.i, why: 'at the edge of a line' };
        if (dq < ah + 0.4 * k1) { ln.gone = true; hd.gone = true; continue; } // (right over its part: none)
        const uu = [(tip[0] - q[0]) / dq, (tip[1] - q[1]) / dq], bb = [tip[0] - uu[0] * ah, tip[1] - uu[1] * ah], Q1 = [bb[0] - uu[1] * aw, bb[1] + uu[0] * aw], Q2 = [bb[0] + uu[1] * aw, bb[1] - uu[0] * aw];
        ln.subs = [{ pts: [rel(bb), rel(q)], cl: 0 }]; hd.subs = [{ pts: [rel(tip), rel(Q1), rel(Q2), rel(Q2)], cl: 1 }]; continue; }
      if ((k === 'note' || k === 'notephoto') && (e.at || (again || (e.sc && Math.abs(e.sc - 1) > 1e-9)) && ed.lead)) { mv4.push({ i: e.i, at: e.at || [0, 0] }); continue; } // (a note: at, how far its place moved; its line drawn again where it now is)
      if (e.at && (moved || (again && (k === 'span' || k === 'loop' || k === 'closurelabel')))) { if (SNAPK.has(k) || ['pole', 'site', 'riserdet', 'riserlbl', 'cableline'].includes(k) || ATTK.has(k)) return { i: e.i, why: `a ${k} moved` }; mv4.push({ i: e.i, at: e.at }); }
      else if (k === 'closurelabel' && !ed.bub && ed.clo && again) mv4.push({ i: e.i, at: [Mx[e.i].box[0] - m.anchor[0], Mx[e.i].box[1] - m.anchor[1]] }); // (its arrow drawn again from its label as it is now)
    }
    L = peEmit(D); D = null;
    if (mv4.length) { const R = planMove(L, Mx, mv4, opts); if (!R || R.why) return { i: R ? R.i : null, why: R ? R.why : 'none' }; L = R.L; for (const [i, x] of Object.entries(R.mv)) put(+i, x); }
    // 5. 7.10's numbers and photos turned about their middle (their open lines and arrowheads stay)
    const t5 = items.filter((e) => e.rot != null && (Mx[e.i].kind === 'number' || Mx[e.i].kind === 'photo') && Math.abs(norm(e.rot - (Mx[e.i].box[4] || 0))) > 1e-9);
    if (t5.length) { D = peDoc(L); for (const e of t5) { const m = Mx[e.i], da = norm(e.rot - (m.box[4] || 0)), c = [m.box[0], m.box[1]], A = rotA(c, da); for (const x of ofI(e.i)) { if (x.lead || (x.kind <= 2 && x.subs.length === 1 && !x.subs[0].cl && x.kind === 0)) continue; peXf(x, A, 'full', 0); } put(e.i, { box: [m.box[0], m.box[1], m.box[2], m.box[3], norm((m.box[4] || 0) + da)] }); } L = peEmit(D); D = null; }
    // 6. the draw order: an item's drawn things moved in the list, as the plan moves its entities (front: last; back: first; forward: just after the next item
    //    drawn after it whose box overlaps its box; backward: just before the one before it)
    if (E && Array.isArray(E.order) && E.order.length) { const R = peOrder(L, Mx, E.order); if (R.why) return R; L = R; }
    return { L, mv };
  }
  /** (beta 7.25, tower arrow) dxftpl.js's arwPts, arwC and arwShape (a tower's arrow: its curve from A to B by C, 81 points; C from how far it bends; its 24 filled
      pieces and its head, ws its width times), the same arithmetic */
  const peArwPts = (A, B, C) => { const P = []; for (let i = 0; i <= 80; i++) { const t = i / 80; P.push([(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]]); } return P; };
  const peArwC = (A, B, bend) => { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; return [(A[0] + B[0]) / 2 - dy / L * L * bend, (A[1] + B[1]) / 2 + dx / L * L * bend]; };
  const peArwShape = (P, K, ws) => {
    const N = 80, cum = [0]; for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const S0 = cum[N], at = (sv) => { let i = 1; while (i < N && cum[i] < sv) i++; const t = (sv - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), tx = P[i][0] - P[i - 1][0], ty = P[i][1] - P[i - 1][1], tl = Math.hypot(tx, ty) || 1; return { x: P[i - 1][0] + tx * t, y: P[i - 1][1] + ty * t, ux: tx / tl, uy: ty / tl }; };
    const hl = Math.min(4, Math.max(2.8, S0 * 0.26)) * Math.max(0.6, Math.min(1, K + 0.25)), hw = hl * 0.6 * ws, w0 = 0.3 * ws, w1 = hl * 0.42 * ws, sTip = S0 - 1.1, sBase = Math.max(0.5, sTip - hl), Lp = [], Rp = [];
    for (let i = 0; i <= 24; i++) { const q = at(sBase * i / 24), w = (w0 + (w1 - w0) * Math.pow(i / 24, 1.4)) / 2; Lp.push([q.x - q.uy * w, q.y + q.ux * w]); Rp.push([q.x + q.uy * w, q.y - q.ux * w]); }
    const b = at(sBase), t = at(sTip), quads = []; for (let i = 0; i < 24; i++) quads.push([Lp[i], Rp[i], Lp[i + 1], Rp[i + 1]]);
    return { quads, head: [[t.x, t.y], [b.x - b.uy * hw, b.y + b.ux * hw], [b.x + b.uy * hw, b.y - b.ux * hw]] };
  };
  /** (beta 7.22, automatic) a list without the drawn things of some items (own: a Set of report.movable indexes): a note deleted, as the plan leaves it out */
  function planDrop(L, own) { const D = peDoc(L), keep = []; for (let k = 0; k < D.n; k++) if (!own.has(L.own[k])) keep.push(k); return keep.length === D.n ? L : peEmit(D, keep); }
  /** (dxftpl.js toEdge) the point of a box's edge nearest q (inside it: its nearest side) */
  const peToEdge = (B, q) => { const A = (B.a || 0) * Math.PI / 180, c = Math.cos(A), sn = Math.sin(A), dx = q[0] - B.cx, dy = q[1] - B.cy, hw = B.w / 2, hh = B.h / 2; let u = dx * c + dy * sn, v = -dx * sn + dy * c;
    if (Math.abs(u) <= hw && Math.abs(v) <= hh) { if (hw - Math.abs(u) < hh - Math.abs(v)) u = (u < 0 ? -1 : 1) * hw; else v = (v < 0 ? -1 : 1) * hh; } else { u = Math.max(-hw, Math.min(hw, u)); v = Math.max(-hh, Math.min(hh, v)); }
    return [B.cx + u * c - v * sn, B.cy + u * sn + v * c]; };
  const peRotPt = (q, c, a) => { const A = a * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; };
  /** a display list's items, each made an object when asked (mat(k)); peEmit makes the list again */
  function peDoc(L) {
    const IT = L.items, SB = L.subs, P = L.pts, n = IT.length / 4, byI = new Map(), ent = new Map();
    for (let k = 0; k < n; k++) { const ow = L.own[k]; if (ow >= 0) (byI.get(ow) || byI.set(ow, []).get(ow)).push(k); }
    const mat = (k) => { let x = ent.get(k); if (x) return x; const kind = IT[4 * k]; x = { k, kind, own: L.own[k], lead: L.lead ? L.lead[k] : 0, et: L.et ? L.et[k] : 0 };
      if (kind <= 2) { x.st = L.styles[IT[4 * k + 1]]; x.subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const f = SB[3 * q], c = SB[3 * q + 1], pts = []; for (let m = 0; m < c; m++) pts.push([P[2 * (f + m)], P[2 * (f + m) + 1]]); x.subs.push({ pts, cl: SB[3 * q + 2] }); } }
      else if (kind === 3) x.t = L.texts[IT[4 * k + 1]]; else x.im = L.images[IT[4 * k + 1]];
      ent.set(k, x); return x; };
    return { L, byI, mat, ent, n };
  }
  /** an item's drawn thing x through A (see planEdit's xf); how 'sym': a symbol sized (its TEXTs and MTEXTs where they are aligned, at their size; its
      attributes and its block's own texts with it); false: a text whose alignment the list does not know */
  /** ((beta 7.22, parts) a symbol sized: a wide polyline's width (its own, or in its block: drawn square-ended and mitred, '0 J 0 j') sized with it, as the plan
      sizes its width (group 43); made smaller, it may draw thinner than its line weight allows: not known here (false) */
  /** ((beta 7.22, parts) the one place a part's texts are aligned at (one TEXT, or an MTEXT's lines), else null */
  const peOneAl = (tx) => (tx.length && tx.every((x) => x.t.al && Math.abs(x.t.al.x - tx[0].t.al.x) < 1e-9 && Math.abs(x.t.al.y - tx[0].t.al.y) < 1e-9) ? tx[0].t.al : null);
  const peWide = (x, s) => { if (x.kind > 2 || !x.st || x.st.cap !== 'butt' || x.st.join !== 'miter' || !(x.st.w > 0) || Math.abs(s - 1) < 1e-9 || (x.lead === 2)) return true; if (s < 1) return false; x.st = { ...x.st, w: x.st.w * s }; return true; };
  function peXf(x, A, how, leadMode) {
    const pt = (q) => [A[0] * q[0] + A[2] * q[1] + A[4], A[1] * q[0] + A[3] * q[1] + A[5]];
    if (x.kind <= 2 && x.et === 1 && x.subs.length === 1 && x.subs[0].pts.length > 12) { if (leadMode && x.lead === 2) return true; // (a circle of the model's own: its middle moved, its size times A's, drawn again from its east as dxfpdf draws one)
      const Q = x.subs[0].pts, N = Q.length - 1; let cx = 0, cy = 0; for (let m = 0; m < N; m++) { cx += Q[m][0]; cy += Q[m][1]; } cx /= N; cy /= N; const r = Math.hypot(Q[0][0] - cx, Q[0][1] - cy) * Math.hypot(A[0], A[1]), c = pt([cx, cy]), out = [];
      for (let m = 0; m <= N; m++) { const a = 2 * Math.PI * m / N; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } x.subs = [{ pts: out, cl: x.subs[0].cl }]; return true; }
    if (x.kind <= 2) { if (leadMode && x.lead === 2) return true; x.subs = x.subs.map((s, j) => ({ pts: s.pts.map((q, m) => (leadMode && x.lead === 1 && j === 0 && m === 0 ? q : pt(q))), cl: s.cl })); return true; }
    if (x.kind === 4) { const m = x.im.m, e = pt([m[4], m[5]]); x.im = { ...x.im, m: [A[0] * m[0] + A[2] * m[1], A[1] * m[0] + A[3] * m[1], A[0] * m[2] + A[2] * m[3], A[1] * m[2] + A[3] * m[3], e[0], e[1]] }; return true; }
    const t = x.t, m = t.m, al = t.al;
    const mode = how === 'sym' ? (al && (al.k === 'A' || al.k === 'B') ? 'full' : 'pos') : how;
    if (mode === 'full') { const e = pt([m[4], m[5]]), q = al ? pt([al.x, al.y]) : null; x.t = { ...t, m: [A[0] * m[0] + A[2] * m[1], A[1] * m[0] + A[3] * m[1], A[0] * m[2] + A[2] * m[3], A[1] * m[2] + A[3] * m[3], e[0], e[1]], ...(q ? { al: { ...al, x: q[0], y: q[1] } } : {}) }; return true; }
    if (!al) return false;
    if (mode === 'pos') { const q = pt([al.x, al.y]); x.t = { ...t, m: [m[0], m[1], m[2], m[3], m[4] + q[0] - al.x, m[5] + q[1] - al.y], al: { ...al, x: q[0], y: q[1] } }; return true; }
    const s = A[0]; x.t = { ...t, m: [m[0] * s, m[1] * s, m[2] * s, m[3] * s, al.x + (m[4] - al.x) * s, al.y + (m[5] - al.y) * s] }; return true; // ('each': its height times s where it stands)
  }
  /** the list again from a peDoc: the items made objects in their places (their looks found or added), the rest as they were; order: the items' order (indexes) */
  function peEmit(D, order) {
    const L = D.L, IT = L.items, SB = L.subs, P = L.pts, BX = L.boxes, n = D.n, texts = L.texts.slice(), images = L.images.slice(), styles = L.styles.slice(), OWN = L.own, LD = L.lead, ET = L.et;
    if (!order && !D.ent.size && !(D.ins && D.ins.size)) return L; // (nothing changed)
    // ((beta 7.30, text highlight) D.ins: new drawn things put just before drawn thing k (k → [{ kind, st, subs, own, lead, et }]): a fill behind a text)
    const SEQ = []; { const cnt0 = order ? order.length : n; for (let j = 0; j < cnt0; j++) { const k = order ? order[j] : j, add = D.ins && D.ins.get(k); if (add) for (const x of add) SEQ.push(x); SEQ.push(k); } }
    const sKey = (st) => `${st.c}|${st.w}|${st.cap}|${st.join}|${JSON.stringify(st.dash)}`, sIx = new Map(); styles.forEach((st, i) => { const k2 = sKey(st); if (!sIx.has(k2)) sIx.set(k2, i); });
    const styleOf = (st) => { const k2 = sKey(st); let i = sIx.get(k2); if (i == null) { i = styles.length; styles.push({ ...st }); sIx.set(k2, i); } return i; };
    const boxOfM = (m, x0, y0, x1, y1) => { let q = null; for (const [u, v] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const x = m[0] * u + m[2] * v + m[4], y = m[1] * u + m[3] * v + m[5]; if (!q) q = [x, y, x, y]; else { q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); } } return q; };
    const cnt = SEQ.length; let ni = 0, ns = 0, np = 0; // (its sizes first: typed arrays filled once)
    for (let j = 0; j < cnt; j++) { const k = typeof SEQ[j] === 'number' ? SEQ[j] : -1, x = k < 0 ? SEQ[j] : D.ent.get(k); if (x && x.gone) continue; ni++; if (x) { if (x.kind <= 2) { ns += x.subs.length; for (const sp of x.subs) np += sp.pts.length; } continue; }
      if (IT[4 * k] <= 2) { const s0 = IT[4 * k + 2], c = IT[4 * k + 3]; ns += c; for (let q = s0; q < s0 + c; q++) np += SB[3 * q + 1]; } }
    const NP = new Float32Array(2 * np), NS = new Int32Array(3 * ns), NI = new Int32Array(4 * ni), NB = new Float32Array(4 * ni), NO = new Int32Array(ni), NL = new Uint8Array(ni), NE = new Uint8Array(ni); let a = 0, b = 0, c2 = 0;
    for (let j = 0; j < cnt; j++) { const k = typeof SEQ[j] === 'number' ? SEQ[j] : -1, x = k < 0 ? SEQ[j] : D.ent.get(k), kind = k < 0 ? x.kind : IT[4 * k];
      if (!x) { const f0 = b; if (kind <= 2) for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const f = SB[3 * q], cc = SB[3 * q + 1]; NS[3 * b] = a; NS[3 * b + 1] = cc; NS[3 * b + 2] = SB[3 * q + 2]; b++; NP.set(P.subarray(2 * f, 2 * (f + cc)), 2 * a); a += cc; }
        NI[4 * c2] = kind; NI[4 * c2 + 1] = IT[4 * k + 1]; NI[4 * c2 + 2] = kind <= 2 ? f0 : 0; NI[4 * c2 + 3] = kind <= 2 ? IT[4 * k + 3] : 0; NB.set(BX.subarray(4 * k, 4 * k + 4), 4 * c2); NO[c2] = OWN[k]; NL[c2] = LD ? LD[k] : 0; NE[c2] = ET ? ET[k] : 0; c2++; continue; }
      if (x.gone) continue; // (taken off: a riser detail's leader over its part)
      let bb = null;
      if (kind <= 2) { const f0 = b; for (const sp of x.subs) { NS[3 * b] = a; NS[3 * b + 1] = sp.pts.length; NS[3 * b + 2] = sp.cl; b++; for (const q of sp.pts) { NP[2 * a] = q[0]; NP[2 * a + 1] = q[1]; a++; if (!bb) bb = [q[0], q[1], q[0], q[1]]; else { bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.min(bb[1], q[1]); bb[2] = Math.max(bb[2], q[0]); bb[3] = Math.max(bb[3], q[1]); } } }
        NI[4 * c2] = kind; NI[4 * c2 + 1] = styleOf(x.st); NI[4 * c2 + 2] = f0; NI[4 * c2 + 3] = x.subs.length; }
      else if (kind === 3) { const ix = IT[4 * k + 1]; texts[ix] = x.t; NI[4 * c2] = 3; NI[4 * c2 + 1] = ix; bb = boxOfM(x.t.m, 0, -0.25, x.t.w, 1); }
      else { const ix = IT[4 * k + 1]; images[ix] = x.im; NI[4 * c2] = 4; NI[4 * c2 + 1] = ix; bb = boxOfM(x.im.m, 0, 0, 1, 1); }
      NB.set(bb || [0, 0, 0, 0], 4 * c2); NO[c2] = x.own; NL[c2] = x.lead || 0; NE[c2] = x.et || 0; c2++; }
    return { ...L, pts: NP, subs: NS, items: NI, boxes: NB, own: NO, lead: NL, et: NE, styles, texts, images };
  }
  /** the draw order steps (ops: [{ i, op }], in order) on a list, as dxftpl.js moves an item's entities: its drawn things together (an item's place: its first) */
  function peOrder(L, M, ops) {
    const IT = L.items, n = IT.length / 4; let ord = Array.from({ length: n }, (_, k) => k);
    const hit = (A, B) => { const ax = (b) => { const a = (+b[4] || 0) * Math.PI / 180; return [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]]; }, ext = (b, u) => { const [e1, e2] = ax(b); return Math.abs(e1[0] * u[0] + e1[1] * u[1]) * b[2] / 2 + Math.abs(e2[0] * u[0] + e2[1] * u[1]) * b[3] / 2; }; // (dxftpl.js boxesHit: their sides the axes that may part them)
      for (const u of [...ax(A), ...ax(B)]) { const d = Math.abs((B[0] - A[0]) * u[0] + (B[1] - A[1]) * u[1]); if (d > ext(A, u) + ext(B, u) + 1e-9) return false; } return true; };
    for (const { i, op } of ops) {
      const isAtt = (k) => IT[4 * k] === 3 && L.texts[IT[4 * k + 1]].al && L.texts[IT[4 * k + 1]].al.k === 'A'; // (an attribute stays with its block's INSERT, as dxftpl.js keeps it)
      const it = M[i]; if (!it) continue; const pos = new Map(ord.map((k, j) => [k, j])), mine0 = ord.filter((k) => L.own[k] === i && !isAtt(k)), mine = []; if (!mine0.length) continue;
      for (const k of mine0) { if (!mine.includes(k)) mine.push(k); if (IT[4 * k] === 3) continue; let j = pos.get(k) + 1; while (j < ord.length && isAtt(ord[j])) { if (!mine.includes(ord[j])) mine.push(ord[j]); j++; } } // (its INSERT's attributes, its own or another item's: with it)
      const fst = new Map(); for (let j = ord.length - 1; j >= 0; j--) { const w = L.own[ord[j]]; if (w >= 0) fst.set(w, j); } const firstOf = (w) => (fst.has(w) ? fst.get(w) : Infinity), me = firstOf(i);
      /* ((beta 7.32, highlight order) dxftpl.js's: the texts highlighted over this element (hl.over) drawn after it go up the order with it when they would end up
         under it (front: all; forward: those before the end of the next item it goes over) */
      const fam = new Set(it.hl && it.hl.over ? M.map((x, w) => [x, w]).filter(([x, w]) => w !== i && x && x.hl && x.hl.over === it.hl.over).map(([, w]) => w) : []); // (dxftpl.js's: texts highlighted over one element moved as one)
      if (fam.size) { for (const k of ord) if (fam.has(L.own[k]) && !mine.includes(k)) mine.push(k); mine.sort((a, b) => pos.get(a) - pos.get(b)); }
      const Yc = op === 'front' || op === 'forward' ? M.map((x, w) => [x, w]).filter(([x, w]) => w !== i && x && x.hl && x.hl.over === it.id && firstOf(w) > me).map(([, w]) => w) : [], car = new Set(fam);
      if (Yc.length) { let cw = Yc;
        if (op === 'forward') { const Ys = new Set([...Yc, ...fam]), mset0 = new Set(mine), nx = M.map((x, w) => [x, w]).filter(([x, w]) => w !== i && !Ys.has(w) && x && !(x.hl && x.hl.over === it.id) && x.box && it.box && hit(x.box, it.box) && ord.some((k) => L.own[k] === w && !mset0.has(k))).map(([, w]) => ({ w, f: firstOf(w) })).filter((q) => Number.isFinite(q.f) && q.f > me).sort((a, b) => a.f - b.f)[0];
          let ln = -1; if (nx) ord.forEach((k, j) => { if (L.own[k] === nx.w) ln = j; }); cw = nx ? Yc.filter((w) => firstOf(w) < ln) : []; }
        for (const w of cw) car.add(w); for (const k of ord) if (car.has(L.own[k]) && !mine.includes(k)) mine.push(k); mine.sort((a, b) => pos.get(a) - pos.get(b)); }
      const mset = new Set(mine), rest = ord.filter((k) => !mset.has(k));
      let at = null;
      if (op === 'front') at = rest.length; else if (op === 'back') at = 0;
      else { const C = M.map((x, w) => [x, w]).filter(([x, w]) => w !== i && !car.has(w) && x && !(x.hl && x.hl.over === it.id) && x.box && it.box && hit(x.box, it.box)).map(([, w]) => ({ w, f: firstOf(w) })).filter((q) => Number.isFinite(q.f));
        if (op === 'forward') { const nx = C.filter((q) => q.f > me).sort((a, b) => a.f - b.f)[0]; if (!nx) continue; let last = -1; rest.forEach((k, j) => { if (L.own[k] === nx.w) last = j; }); at = last + 1; }
        else if (op === 'backward') { const pv = C.filter((q) => q.f < me).sort((a, b) => b.f - a.f)[0]; if (!pv) continue; at = rest.findIndex((k) => L.own[k] === pv.w); if (at < 0) continue; }
        else continue; }
      ord = [...rest.slice(0, at), ...mine, ...rest.slice(at)];
    }
    /* ((beta 7.32, highlight order) as dxftpl.js: the texts highlighted over one element back to back: their fills first, then what is drawn over them */
    { const FAM = new Map(); M.forEach((x, w) => { if (x && x.hl && x.hl.over) (FAM.get(x.hl.over) || FAM.set(x.hl.over, []).get(x.hl.over)).push(w); });
      for (const F of FAM.values()) { if (F.length < 2) continue; const fs = new Set(F), ET = L.et;
        for (let i = 0; i < ord.length;) { if (!fs.has(L.own[ord[i]])) { i++; continue; } let j = i; while (j < ord.length && fs.has(L.own[ord[j]])) j++;
          const R = ord.slice(i, j), fil = new Map(); R.forEach((k, q) => { const w = L.own[k]; if (ET && ET[k] === 2 && !fil.has(w)) fil.set(w, q); });
          const above = (k, q) => fil.has(L.own[k]) && fil.get(L.own[k]) < q, t = new Set(R.map((k) => L.own[k])).size > 1 ? R.findIndex(above) : -1, late = t >= 0 ? R.filter((k, q) => q > t && fil.get(L.own[k]) === q) : [];
          if (late.length) { const L2 = new Set(late), R2 = [...R.slice(0, t), ...late, ...R.slice(t).filter((k) => !L2.has(k))]; ord.splice(i, R.length, ...R2); }
          i = j; } } }
    if (ord.every((k, j) => k === j)) return L;
    return peEmit(peDoc(L), ord);
  }

  /** (beta 7.57, the template's fonts) Every text style of a DXF (a template, a plan) and the font it is printed with: { styles: [{ name, file (its font
   *  file), big (its big font), family (its TrueType family: the ACAD xdata), wf (width factor), obl (oblique angle), h (fixed height, 0 none), b, i (bold,
   *  italic), x (an SHX font), as (the bundled font it prints with), miss (true: not bundled, a stand-in), used (a text is in it) }], miss: [{ font, as }],
   *  note: F.note's line ('' when every font is bundled) }. o.used: miss and note name only the fonts its texts are in (a TEXT, an MTEXT, an attribute in
   *  the drawing or in a block, by its style or an MTEXT's own font code), as the PDF names them: a template's table often holds styles nothing uses
   *  (Administration's template check). Never throws: { styles: [], miss: [], note: '' } for what is not a DXF. */
  function fontsOf(text, o) {
    try {
      const d = new T.Doc(text), S = T.structure(d), styles = [], miss = new Map(), add = (font, as, fam) => { if (font) miss.set(String(font).toLowerCase(), { font, as, ...(fam ? { fam } : {}) }); };
      const used = new Set(), only = !!(o && o.used);
      for (const r of [...S.E, ...S.B]) { const t = typ(r); if (t !== 'TEXT' && t !== 'MTEXT' && t !== 'ATTRIB' && t !== 'ATTDEF') continue; used.add(String(get(r, 7, 'Standard')).toUpperCase());
        if (t === 'MTEXT' && only) { const raw = uni(all(r, 3).join('') + get(r, 1, '')).replace(/\\\\/g, ''); for (const m of raw.matchAll(/\\([fF])([^;]*);/g)) { const k = mtFont(m[1], m[2]); if (k.miss) add(k.font, k.as); } } }
      for (const r of S.T) { if (typ(r) !== 'STYLE') continue; const k = styleLook(r); if (!k.file && !k.family) continue; const nm = String(get(r, 2, '')), u = used.has(nm.toUpperCase());
        styles.push({ name: nm, file: k.file, big: k.big, family: k.family, wf: k.wf, obl: k.obl, h: k.h, b: !!k.f.b, i: !!k.f.i, x: !!k.f.x, as: k.as, miss: !!k.miss, used: u });
        if (only && !u) continue; if (k.miss) add(k.font, k.as, k.family); if (k.big) add(/\.\w+$/.test(k.big) ? k.big : `${k.big}.shx`, k.as); }
      const list = oneEach([...miss.values()]); return { styles, miss: list, note: F.note(list) };
    } catch (e) { return { styles: [], miss: [], note: '' }; }
  }
  return { ptrGeo, toPdf, layoutPages, writePdf, modelList, planList, planMove, planNudge, planEdit, planDrop, peColor, peLw, ACI, plain, fontsOf, fonts: F };
}));
