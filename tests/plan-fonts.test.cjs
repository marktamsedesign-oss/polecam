/* (beta 7.57, the template's fonts) The plan PDF and the Drawing's display list (dxfpdf.js) follow the template's text styles, through ONE font map
   (modules/fonts/gefonts.js) and the open fonts bundled with the app (modules/fonts/f1). The owner: "The template is the reference: the on-screen Drawing and
   the exported plan PDF must show text the way the template DXF's text styles define it."
   Run: node --test tests/plan-fonts.test.cjs (the Drawing on the screen: tests/plan-fonts.spec.cjs).
   - the map: every STYLE read (font file, big font, width factor, oblique angle, fixed height, bold, italic, the ACAD xdata's family) and what it prints with;
   - the bundled fonts: each file is there, renamed, with its licence in it; the widths the app lays a text out with are the file's own advance widths;
   - the Drawing's display list and the PDF: the same lines (line breaks), the same widths, the same places, each from the font's own widths;
   - the PDF embeds the fonts it uses, and only those, each cut to the characters used, with a map to Unicode; an SHX text is strokes;
   - a font that is not bundled: its nearest, named in the PDF's report and in the Drawing's list; an export never fails for a font.
   Every name, number and place is made up; tests/plan-fonts-fixture.cjs makes the made-up template (tests/fixtures/plan-seed-made-up-blocks.dxf with
   made-up text styles: "DemoGrotesk.ttf" is no font). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js')), F = require(path.join(root, 'modules/fonts/gefonts.js')), D = require(path.join(root, 'modules/fonts/fontdata.js'));
const FX = require('./plan-fonts-fixture.cjs');
const SEED = FX.withStyles(fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'));
const deflate = async (b) => new Uint8Array(zlib.deflateSync(Buffer.from(b)));
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);
const E0 = 787300, N0 = 786100;

/** the made-up plan on the made-up template: labels in the template's styles, and the made-up texts in each style */
let MADE = null;
function made() {
  if (MADE) return MADE;
  const style = { 'lbl:s2': { font: 'DEMO TIMES' }, 'lbl:s3': { font: 'DEMO COURIER' }, 'lbl:s4': { font: 'DEMO NARROW' }, 'lbl:s5': { font: 'DEMO MISSING' }, 'lbl:s7': { font: 'DEMO ROMANS' }, 'lbl:s8': { font: 'DEMO TXT' }, 'lbl:s9': { font: 'DEMO ARIAL' } };
  const r = T.build(SEED, FX.madeUpJob({ style })), text = FX.withTexts(r.text, FX.demoTexts([E0 - 30, N0 + 190]));
  return (MADE = { r, text, L: PDF.planList(text, r.report) });
}
const isDemo = (s) => /^Zq/.test(s);
/** a font file's own advance width of a character (1000ths of an em), read from its tables (cmap, hhea, hmtx) */
function advance(bytes, uni) {
  const I = F.ttInfo(bytes), g = I.cmap.get(uni); if (!g) return 0;
  const u16 = (o) => (bytes[o] << 8) | bytes[o + 1], nH = u16(I.T.hhea.off + 34), a = u16(I.T.hmtx.off + 4 * Math.min(g, nH - 1));
  return Math.round(a * 1000 / I.unitsPerEm);
}

test('the one font map: every text style of the template, and what it prints with', () => {
  assert.equal(PDF.fonts, F, 'dxfpdf.js reads the same map the Drawing does (GeDxfPdf.fonts)');
  const S = PDF.fontsOf(SEED), by = new Map(S.styles.map((s) => [s.name, s]));
  for (const w of FX.STYLES) { const s = by.get(w.name); assert.ok(s, w.name);
    assert.deepEqual([s.file, s.wf, s.obl, s.h, s.family, s.big], [w.file, w.wf, w.obl, w.h || 0, w.family || '', w.big || ''], `${w.name}: its font file, width factor, oblique angle, fixed height, family, big font`);
    assert.deepEqual([s.as, s.miss, s.x], [w.as, !!w.miss, !!w.shx], `${w.name}: printed with ${w.as}`); }
  assert.equal(by.get('DEMO COURIER').b, true, 'bold by its font flags (the ACAD xdata) and its file name');
  assert.match(S.note, /^Fonts not bundled: /); assert.match(S.note, /DemoGrotesk\.ttf[^;]*, printed as Liberation Sans(;|$)/, 'the missing font: its nearest, named');
  assert.match(S.note, /ARIALN\.TTF[^;]*, printed as Liberation Sans narrowed/, 'Arial Narrow: Liberation Sans narrowed (Liberation Sans Narrow is not bundled), and said');
  assert.match(S.note, /demobig\.shx, printed as Hershey simplex/, 'a big font is not printed: said');
  assert.ok(!/arial\.ttf|times\.ttf|courbd\.ttf|romans\.shx|txt\.shx/.test(S.note), 'the bundled ones are not named');
  // one map for a style, an MTEXT's font code and a font picked in Text format
  const look = (file, fam, fl) => { const k = F.look(file, fam, fl); return [k.as, k.miss, F.faceIx(k.f)]; };
  assert.deepEqual(look('arial.ttf', '', 0), ['Liberation Sans', false, 0]); assert.deepEqual(look('', 'Arial', 0x3000000), ['Liberation Sans', false, 3]);
  assert.deepEqual(look('timesbd.ttf', '', 0), ['Liberation Serif', false, 5]); assert.deepEqual(look('', 'Times New Roman', 0x1000000), ['Liberation Serif', false, 6]);
  assert.deepEqual(look('cour.ttf', '', 0), ['Liberation Mono', false, 8]); assert.deepEqual(look('', 'Calibri', 0), ['Carlito', false, 12]); assert.deepEqual(look('cambriab.ttf', '', 0), ['Caladea', false, 17]);
  assert.deepEqual(look('verdana.ttf', '', 0), ['DejaVu Sans', false, 20]); assert.deepEqual(look('', 'Tahoma', 0), ['DejaVu Sans narrowed', false, 20]);
  assert.deepEqual(look('LiberationSerif-BoldItalic.ttf', '', 0), ['Liberation Serif', false, 7], 'the open fonts by their own names');
  assert.deepEqual(look('', 'Demo Grotesk Mono', 0), ['Liberation Mono', true, 8], 'not bundled: the nearest family, as before'); assert.deepEqual(look('', 'Demo Serif', 0), ['Liberation Serif', true, 4]);
  for (const [f, hx] of [['simplex.shx', 0], ['romans.shx', 0], ['txt', 0], ['isocp.shx', 0], ['monotxt.shx', 0], ['romand.shx', 1], ['romanc.shx', 2], ['italic.shx', 4], ['gothice.shx', 8]]) { const k = F.look(f, '', 0); assert.deepEqual([k.f.x, k.f.hx, k.miss], [true, hx, false], f); }
  assert.equal(F.look('monotxt.shx', '', 0).f.mo, 1, 'monotxt: every letter as wide'); assert.deepEqual([F.look('demo.shx', '', 0).as, F.look('demo.shx', '', 0).miss], ['Hershey simplex', true]);
  assert.deepEqual(PDF.fontsOf('not a DXF'), { styles: [], miss: [], note: '' }, 'never throws');
});

test('the bundled fonts: each file there, renamed, its licence in it; the widths a text is laid out with are the file\'s own', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), readme = fs.readFileSync(path.join(root, 'modules/fonts/README.md'), 'utf8'); let total = 0;
  assert.equal(D.faces.length, 4 * D.fams.length); assert.deepEqual(D.fams.map((f) => f.name), ['Liberation Sans', 'Liberation Serif', 'Liberation Mono', 'Carlito', 'Caladea', 'DejaVu Sans']);
  for (const file of F.files) {
    const b = new Uint8Array(fs.readFileSync(path.join(root, 'modules/fonts', D.dir, file))), I = F.ttInfo(b); total += b.length; assert.ok(I && I.glyphs > 200, `${file}: a TrueType font`);
    assert.ok(sw.includes(`'modules/fonts/${D.dir}/${file}'`), `${file}: in sw.js's SHELL (offline)`); assert.ok(readme.includes(file), `${file}: in modules/fonts/README.md`);
    const nm = Buffer.from(b.subarray(I.T.name.off, I.T.name.off + I.T.name.len)).toString('latin1').replace(/\0/g, '');
    assert.match(nm, /GeSAA (Sans|Serif|Mono)/, `${file}: renamed (a changed font does not keep its first name)`); assert.ok(!/Liberation Sans\b(?! ,)|^Carlito$|^Caladea$/m.test(nm.replace(/from [A-Za-z ]+, Version/g, '')), `${file}: no reserved name as its own`);
    assert.match(nm, /Open Font License|Bitstream Vera Fonts Copyright/, `${file}: its licence named in it`); assert.match(nm, /Copyright/i, `${file}: its copyright kept`);
  }
  assert.ok(total < 520000, `the fonts add ${total} bytes to the app (under 520 kB)`);
  for (const f of ['modules/fonts/fontdata.js', 'modules/fonts/gefonts.js']) assert.ok(sw.includes(`'${f}'`), `${f}: in SHELL`);
  // the widths: fontdata.js's (what dxfpdf.js lays a text out with, and writes in the PDF) are each file's own advance widths
  D.faces.forEach((fc, ix) => { const b = F.bytes(ix); assert.ok(b && b.length, fc.file);
    for (let c = 32; c < 256; c++) { const u = F.uniOf(c); if (!u || c === 0xA0 || c === 0xAD) continue; assert.equal(fc.w[c - 32], advance(b, u), `${fc.file}: the width of U+${u.toString(16)}`); } });
  // a text's width through the map: its characters' own widths, at the height of its capitals
  const k = F.look('times.ttf', 'Times New Roman', 0), s = 'Made-up Ñ 123', b = F.bytes(4); let w = 0; for (const ch of s) w += advance(b, ch.codePointAt(0));
  near(F.widthEm(s, k.f), w / 1000, 1e-9, 'widthEm: the font\'s own widths'); near(F.capOf(k.f), 0.662, 1e-9, 'Times New Roman\'s capitals: the text height');
  near(F.widthEm('MMM', F.look('', 'Arial Narrow', 0).f), 0.82 * F.widthEm('MMM', F.look('', 'Arial', 0).f), 1e-9, 'Arial Narrow: Liberation Sans at 0.82 of its width');
  near(F.widthEm('AB', F.look('romans.shx', '', 0).f), (18 + 21) * 0.718 / 21, 1e-9, 'an SHX font: the Hershey simplex\'s widths, its capitals the text height');
  near(F.widthEm('il', F.look('monotxt.shx', '', 0).f), 2 * 0.718, 1e-9, 'monotxt: each letter as wide as the text is high');
});

test('the Drawing\'s display list and the PDF: the same lines, widths and places, each font\'s own', async () => {
  const { r, text, L } = made(), pdf = await PDF.toPdf(text, { title: 'MADE-UP', deflate }), R = FX.readPdf(pdf), geo = R.pages[R.pages.length - 1];
  const P = FX.pdfTexts(geo.ops).filter((t) => isDemo(t.s)), X = L.texts.filter((t) => isDemo(t.s));
  assert.ok(X.length >= 30, `the made-up texts on the Drawing: ${X.length}`);
  assert.deepEqual(P.map((t) => t.s), X.map((t) => t.s), 'the same lines in the same order: every line breaks at the same word');
  // each style's wrapped text: more than one line; the styles do not all break alike (their fonts' widths differ)
  const first = (w) => X.findIndex((t) => t.s.startsWith(`Zq${w} Zqwrapped`)), linesOf = (w) => { const i = first(w), out = [X[i].s]; for (let k = i + 1; k < X.length && !/^Zq[A-Z]+ /.test(X[k].s); k++) out.push(X[k].s); return out; };
  const breaks = FX.STYLES.map((s) => linesOf(s.name.split(' ')[1])); for (const b of breaks) assert.ok(b.length >= 2, `wrapped: ${b.join(' | ')}`);
  assert.ok(new Set(breaks.map((b) => b.map((x) => x.split(' ').length).join(','))).size >= 3, 'the fonts break the line at different words');
  let dx = null, dy = null;
  X.forEach((t, i) => { const p = P[i], shx = !!t.hx, face = 4 * (t.ff || 0) + t.f, fn = geo.fonts[p.font];
    assert.equal(p.font, shx ? 'F1' : `F${face + 1}`, `${t.s}: the same font`); assert.equal(p.hidden, shx, `${t.s}: ${shx ? 'an SHX text: strokes, its words in no ink' : 'a text'}`);
    // its width: the PDF's (the embedded font's /Widths through its matrix), the Drawing's (the list's w through its matrix), in pt
    let wPdf = 0; for (const ch of p.s) wPdf += fn.widths[ch.charCodeAt(0) - fn.first]; wPdf = wPdf / 1000 * Math.hypot(p.m[0], p.m[1]);
    const wDrw = t.w * Math.hypot(t.m[0], t.m[1]) * L.K; near(wPdf, wDrw, 0.02 + wDrw * 2e-4, `${t.s}: as wide in the PDF as on the Drawing (pt)`);
    near(t.w, shx ? F.hWidth(t.s, t.hx - 1, t.mo) : F.widthEm(t.s, { b: t.f === 1 || t.f === 3, i: t.f >= 2, fam: t.ff || 0 }), 1e-9, `${t.s}: the list's width is the font's own`);
    // where it sits, its height and its slant: the PDF's matrix is the list's, at the sheet's scale
    near(Math.hypot(p.m[2], p.m[3]), Math.hypot(t.m[2], t.m[3]) * L.K, 0.01, `${t.s}: as high`); near(p.m[2] / p.m[3], t.m[2] / t.m[3], 2e-3, `${t.s}: as slanted`);
    const ex = p.m[4] - t.m[4] * L.K, ey = p.m[5] - t.m[5] * L.K; if (dx == null) { dx = ex; dy = ey; } near(ex, dx, 0.03, `${t.s}: at the same place (x)`); near(ey, dy, 0.03, `${t.s}: at the same place (y)`); });
  // a TEXT in each style: as wide as its font's own widths make it (the text height its capitals', its width factor), and slanted by its oblique angle
  for (const s of FX.STYLES) { const t = X.find((x) => x.s === `Zq${s.name.split(' ')[1]} ZqText Zq123`), k = F.look(s.file, s.family || '', s.flags || 0); assert.ok(t, s.name);
    near(t.w * Math.hypot(t.m[0], t.m[1]), F.widthEm(t.s, k.f) * 3 / F.capOf(k.f) * s.wf, 1e-3, `${s.name}: its width (model units; a narrow font's narrowed)`);
    near(t.m[2] / t.m[3], Math.tan(s.obl * Math.PI / 180), 1e-3, `${s.name}: its oblique angle`); assert.equal(!!t.hx, !!s.shx, `${s.name}: ${s.shx ? 'strokes' : 'a TrueType font'}`); }
  // an MTEXT in a style takes the style's width factor and slant; a TEXT with no height: the style's fixed height
  { const t = X[first('TIMES')]; near(t.m[0] / t.m[3], 1.1, 0.01, 'the style\'s width factor'); near(t.m[2] / t.m[3], Math.tan(15 * Math.PI / 180), 1e-3, 'the style\'s oblique angle'); }
  near(X.find((t) => t.s === 'ZqFIXED ZqHEIGHT').m[3], 3.5 / 0.718, 1e-3, 'the style\'s fixed height');
  // an MTEXT's codes: each part in its font, width and slant (as before), the SHX one in its own Hershey font
  const part = (s) => X.find((t) => t.s.trim() === s);
  assert.deepEqual([part('ZqBoldItalic').ff, part('ZqBoldItalic').f], [2, 3], '\\fCourier New|b1|i1: Liberation Mono, bold italic'); near(Math.hypot(part('ZqWide').m[0], part('ZqWide').m[1]) / Math.hypot(part('ZqPlain').m[0], part('ZqPlain').m[1]), 1.4 / 0.9, 0.01, '\\W1.4');
  near(part('ZqSlanted').m[2] / part('ZqSlanted').m[3], Math.tan(20 * Math.PI / 180), 1e-3, '\\Q20'); assert.equal(part('ZqDuplex').hx, 2, '\\Fromand.shx: the Hershey duplex');
  // underlines as before: a line under the underlined part
  const own = (pl, kind) => { let n = 0; for (let k = 0; k < pl.items.length / 4; k++) if (pl.items[4 * k] === kind) n++; return n; }, plain = PDF.planList(FX.withTexts(r.text, FX.demoTexts([E0 - 30, N0 + 190]).map((t) => ({ ...t, text: t.text.replace(/%%u|\\L|\\l/g, '') }))), r.report);
  assert.equal(own(L, 0), own(plain, 0) + 2, 'the two underlines (%%u, \\L … \\l): a line each');
  // a right-aligned SHX text ends at its point, by the strokes' own width
  { const t = part('ZqRIGHT ZqEND'); near(t.m[4] + t.w * t.m[0], E0 - 30 + 80 - L.origin[0], 0.01, 'its right end at its alignment point'); }
});

test('the PDF embeds the fonts it uses, and only those, each cut to the characters used, with a map to Unicode', async () => {
  const { text } = made(), ff = [], pdf = await PDF.toPdf(text, { title: 'MADE-UP', deflate }), R = FX.readPdf(pdf);
  assert.deepEqual(pdf.report.fontFail, ff, 'nothing that could not be embedded');
  const used = new Map(); for (const pg of R.pages) for (const t of FX.pdfTexts(pg.ops)) { if (!used.has(t.font)) used.set(t.font, new Set()); for (const ch of t.s) used.get(t.font).add(ch.charCodeAt(0)); }
  for (const pg of R.pages) {
    assert.deepEqual(Object.keys(pg.fonts).sort(), [...used.keys()].sort(), 'a page\'s fonts: the ones its texts are written with, no other');
    for (const [nm, f] of Object.entries(pg.fonts)) { const fc = D.faces[+nm.slice(1) - 1];
      assert.equal(f.sub, 'TrueType', `${nm}: a TrueType font`); assert.match(f.base, new RegExp(`^[A-Z]{6}\\+${fc.ps}$`), `${nm}: ${fc.ps}, a subset`); assert.ok(f.file && f.file.length > 500, `${nm}: its file is in the PDF`);
      assert.deepEqual(f.widths, fc.w, `${nm}: its own widths`); assert.equal(f.first, 32); assert.match(f.desc, /\/FontFile2 \d+ 0 R/);
      assert.match(f.unicode, /<A0> <FF> <00A0>/); assert.match(f.unicode, /<80> <20AC>/, `${nm}: its codes mapped to Unicode (the text can be found and copied)`);
      const whole = F.bytes(+nm.slice(1) - 1), I = F.ttInfo(f.file), W = F.ttInfo(whole); assert.ok(I, `${nm}: the embedded file is a font`); assert.ok(f.file.length < whole.length * 0.75, `${nm}: cut down (${f.file.length} of ${whole.length} bytes)`);
      let kept = 0, all = 0; for (let g = 0; g < I.glyphs; g++) { if (I.outline(g) > 0) kept++; if (W.outline(g) > 0) all++; }
      const chars = [...used.get(nm)].map((c) => F.uniOf(c)); assert.ok(kept <= chars.length + 12 && kept < all / 2, `${nm}: only the outlines of the ${chars.length} characters used (${kept} of ${all})`);
      for (const u of chars) { const g = I.cmap.get(u); if (u !== 32 && u !== 0xA0) assert.ok(g && I.outline(g) > 0, `${nm}: the outline of U+${u.toString(16)} is kept`); } }
  }
  assert.ok(!/\/BaseFont \/(Helvetica|Times|Courier)/.test(R.text), 'no font that is only named'); assert.ok(!/\/Subtype \/Type1/.test(R.text));
  assert.ok(['F1', 'F5', 'F10'].every((k) => used.has(k)), 'Liberation Sans, Liberation Serif, Liberation Mono Bold: used here'); assert.ok(!/GeSAASansC|GeSAASerifC|GeSAASansV/.test(R.text), 'Carlito, Caladea, DejaVu Sans: not used, not in the PDF');
  // a font is in a PDF only when a page uses it: Calibri, Cambria and Verdana in one that has them
  const more = FX.withTexts(text, [{ type: 'MTEXT', at: [E0, N0 + 60], h: 3, width: 0, text: '{\\fCalibri|b0|i0;ZqCalibri} {\\fCambria|b1|i0;ZqCambria} {\\fVerdana|b0|i1;ZqVerdana}', style: 'DEMO ARIAL' }]);
  const R2 = FX.readPdf(await PDF.toPdf(more, { deflate })); for (const ps of ['GeSAASansC-Regular', 'GeSAASerifC-Bold', 'GeSAASansV-Regular']) assert.ok(R2.text.includes(`+${ps} `), `${ps}: embedded when used`);
  const v = FX.pdfTexts(R2.pages[R2.pages.length - 1].ops).find((t) => t.s.trim() === 'ZqVerdana'); assert.equal(v.font, 'F23'); assert.ok(v.m[2] / v.m[3] > 0.19, 'DejaVu Sans has no italic here: its upright font, slanted');
  // without deflate: the same PDF, its streams as they are
  const raw = FX.readPdf(await PDF.toPdf(text, { title: 'MADE-UP' })); assert.deepEqual(raw.pages.map((p) => p.ops), R.pages.map((p) => p.ops));
});

test('an SHX font\'s text is drawn as strokes at the line weight (a Hershey stroke font)', async () => {
  const { text, L } = made(), R = FX.readPdf(await PDF.toPdf(text, { deflate })), geo = R.pages[R.pages.length - 1];
  assert.ok(!/\/H\d+m? /.test(geo.ops), 'no SHX text left as a font\'s text');
  const m = /q ([\d.]+ [\d.]+ [\d.]+) RG ([\d.]+) w 1 J 1 j ((?:[-\d.]+ [-\d.]+ [ml] )+)S BT 3 Tr \/F1 1 Tf (\S+) (\S+) (\S+) (\S+) (\S+) (\S+) Tm \(ZqROMANS ZqText Zq123\) Tj ET Q/.exec(geo.ops); assert.ok(m, 'its strokes (round ends and corners), then its words in no ink');
  const pts = m[3].trim().split(/ (?=[-\d.]+ [-\d.]+ [ml])/).map((x) => x.split(' ')), moves = pts.filter((p) => p[2] === 'm').length; assert.ok(moves >= 17 && pts.length > 120, `${moves} strokes, ${pts.length} points`);
  const t = L.texts.find((x) => x.s === 'ZqROMANS ZqText Zq123'), wPt = t.w * Math.hypot(t.m[0], t.m[1]) * L.K, xs = pts.map((p) => +p[0]), x0 = +m[8];
  assert.ok(Math.min(...xs) >= x0 - 0.5 && Math.max(...xs) <= x0 + wPt + 3 && Math.max(...xs) > x0 + wPt * 0.9, 'the strokes fill the width the Drawing gives the text');
  assert.deepEqual([t.hx, t.sc, t.c], [1, t.c, t.c], 'the Drawing\'s list: its Hershey font, its strokes\' colour'); near(t.lw * L.K, +m[2], 0.01, 'its line weight, the same on the Drawing');
  // the strokes are the Hershey simplex's: "L" is two lines, "O" a closed curve; the app's own strokes for the signs and accents
  assert.deepEqual(F.hText('L', 0).P.map((p) => p.length / 2), [2, 2]); assert.ok(F.hText('O', 0).P[0].length / 2 > 15); assert.equal(F.hText('LO', 0).P.length, 3);
  for (const ch of 'Ññé…•€™’—·°Ø±') assert.notDeepEqual(F.hGlyph(0, ch).P, F.hGlyph(0, '?').P, `${ch} has strokes of its own`);
  near(F.hText('AB', 0).w, F.hWidth('AB', 0), 1e-12, 'its width: its letters\' own');
});

test('a font that is not bundled: its nearest family, named in the PDF\'s report and in the Drawing\'s list', async () => {
  const { text, L } = made(), pdf = await PDF.toPdf(text, { deflate }), has = (list, font, as) => list.some((x) => x.font === font && x.as === as);
  for (const [nm, list] of [['the PDF\'s report', pdf.report.fonts], ['the Drawing\'s list', L.fonts]]) { assert.ok(has(list, 'DemoGrotesk.ttf', 'Liberation Sans'), `${nm}: DemoGrotesk.ttf, printed as Liberation Sans`); assert.ok(has(list, 'ARIALN.TTF', 'Liberation Sans narrowed'), `${nm}: Arial Narrow`); assert.ok(!list.some((x) => /^(arial|times|courbd)\.ttf$|^(romans|txt)\.shx$/.test(x.font)), `${nm}: no bundled font named`); }
  assert.match(F.note(L.fonts), /DemoGrotesk\.ttf/); assert.equal(F.note(pdf.report.fonts), F.note(L.fonts), 'said the same in both places');
  // ((beta 7.57, job c) only the fonts a text is in: the template's styles no text uses (the made-up seed's thirteen OpenSans files) are not named; a big font with its style)
  // (a family an MTEXT names by its own code, \fArial Narrow|… or \fDemo Grotesk|…, is not said again beside its style's file)
  for (const list of [pdf.report.fonts, L.fonts]) assert.deepEqual(list.map((x) => x.font).sort(), ['ARIALN.TTF', 'DemoGrotesk.ttf', 'demobig.shx'], 'only the fonts that print, each once');
  assert.equal(F.note(L.fonts), 'Fonts not bundled: ARIALN.TTF, printed as Liberation Sans narrowed; DemoGrotesk.ttf, printed as Liberation Sans; demobig.shx, printed as Hershey simplex');
  assert.equal(F.note(['A', 'B', 'C', 'D', 'E'].map((x) => ({ font: `Demo${x}.ttf`, as: 'Liberation Sans' })), 3), 'Fonts not bundled: DemoA.ttf, DemoB.ttf, DemoC.ttf and 2 more, printed as Liberation Sans', 'the Drawing\'s small note: three named, then how many more');
  assert.equal(F.note([{ font: 'XYZ.ttf', as: 'Liberation Sans' }]), 'Fonts not bundled: XYZ.ttf, printed as Liberation Sans'); assert.equal(F.note([]), '');
  const t = L.texts.find((x) => x.s === 'ZqMISSING ZqText Zq123'); assert.deepEqual([t.ff || 0, t.f, !!t.hx], [0, 0, false], 'drawn with Liberation Sans');
  const n = L.texts.find((x) => x.s === 'ZqNARROW ZqText Zq123'), a = L.texts.find((x) => x.s === 'ZqARIAL ZqText Zq123'); near(Math.hypot(n.m[0], n.m[1]) / 1.2, 0.82 * Math.hypot(a.m[0], a.m[1]) / 0.9, 1e-3, 'Arial Narrow: narrowed to 0.82');
  // an MTEXT's font code that is not bundled: named too
  const L2 = PDF.planList(FX.withTexts(text, [{ type: 'MTEXT', at: [E0, N0 + 60], h: 3, width: 0, text: '{\\fDemo Slab Serif|b0|i0;ZqSlab}', style: 'DEMO ARIAL' }]), made().r.report);
  assert.ok(has(L2.fonts, 'Demo Slab Serif', 'Liberation Serif')); assert.equal(L2.texts.find((x) => x.s === 'ZqSlab').ff, 1);
  // (beta 7.57, job c) Administration's template check (fontsOf with used): the fonts the template's texts or the plan's are in, by style or by an MTEXT's own code
  const U = PDF.fontsOf(FX.withTexts(text, [{ type: 'MTEXT', at: [E0, N0 + 60], h: 3, width: 0, text: '{\\fDemo Slab Serif|b0|i0;ZqSlab}', style: 'DEMO ARIAL' }]), { used: true });
  assert.deepEqual(U.miss.map((x) => x.font).sort(), ['ARIALN.TTF', 'Demo Slab Serif', 'DemoGrotesk.ttf', 'demobig.shx'], 'the fonts its texts are in'); assert.ok(U.styles.find((x) => x.name === 'DEMO TIMES').used && !U.styles.find((x) => x.name === 'OpenSans').used, 'each style: used or not');
  assert.deepEqual(U.note.replace(/^Fonts not bundled: /, '').split('; ').sort(), ['ARIALN.TTF, printed as Liberation Sans narrowed', 'Demo Slab Serif, printed as Liberation Serif', 'DemoGrotesk.ttf, printed as Liberation Sans', 'demobig.shx, printed as Hershey simplex'], 'one line, each font once (in the order met)');
  assert.equal(PDF.fontsOf(SEED, { used: true }).note, '', 'the template alone: its own texts are in fonts that are bundled (its made-up styles: no text in them yet)'); assert.match(PDF.fontsOf(SEED).note, /OpenSans-Light\.ttf/, 'without used: every style\'s font');
});

test('an export never fails for a font: the font named as before, and what happened said', async () => {
  const { text } = made(), ok = await PDF.toPdf(text, { deflate }), R0 = FX.readPdf(ok);
  const vis = (R, skip) => R.pages.map((p) => FX.pdfTexts(p.ops).filter((t) => !t.hidden && !(skip && skip.has(`${t.s}|${t.m.slice(4).join(' ')}`))).map((t) => [t.s, t.font, t.m.join(' ')]));
  const shxAt = new Set(R0.pages.flatMap((p) => FX.pdfTexts(p.ops).filter((t) => t.hidden).map((t) => `${t.s}|${t.m.slice(4).join(' ')}`))); // (the SHX texts: where each starts)
  const check = (pdf, what, shxAsText) => { const R = FX.readPdf(pdf); assert.equal(Buffer.from(pdf.subarray(0, 5)).toString(), '%PDF-', what); assert.equal(R.pages.length, R0.pages.length, `${what}: every sheet`);
    assert.deepEqual(vis(R, shxAsText ? shxAt : null), vis(R0), `${what}: every text where it was`); return R; };
  // the font files not there (not loaded, an error reading them, not a font)
  for (const [what, font] of [['no file', () => null], ['an error', () => { throw new Error('made-up failure'); }], ['not a font', () => new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])]]) {
    const pdf = await PDF.toPdf(text, { deflate, font }), R = check(pdf, what);
    assert.ok(R.text.includes('/BaseFont /Helvetica ') && R.text.includes('/BaseFont /Times-Roman ') && R.text.includes('/BaseFont /Courier-Bold '), `${what}: Helvetica, Times and Courier by name, as before`); assert.ok(!/FontFile2/.test(R.text));
    assert.ok(pdf.report.fontFail.some((x) => /GeSans-Regular\.ttf: /.test(x)) && pdf.report.fontFail.some((x) => /GeSerif-Regular\.ttf: /.test(x)), `${what}: said (${pdf.report.fontFail[0]})`); if (what === 'an error') assert.ok(pdf.report.fontFail.some((x) => /made-up failure/.test(x)));
  }
  // one file missing only: the others embedded
  { const pdf = await PDF.toPdf(text, { deflate, font: (ix) => (ix === 4 ? null : F.bytes(ix)) }), R = check(pdf, 'one file missing'); assert.ok(R.text.includes('/BaseFont /Times-Roman ') && /\+GeSAASans-Regular /.test(R.text)); assert.deepEqual(pdf.report.fontFail, ['GeSerif-Regular.ttf: not loaded']); }
  // the font code itself failing: cutting a font, an SHX font's strokes, the map to Unicode, the compression
  const keep = { cut: F.cut, hText: F.hText, toUnicode: F.toUnicode };
  try {
    F.cut = () => { throw new Error('made-up cut failure'); }; { const pdf = await PDF.toPdf(text, { deflate }); check(pdf, 'cut fails'); assert.ok(pdf.report.fontFail.some((x) => /made-up cut failure/.test(x))); } F.cut = keep.cut;
    F.cut = () => null; { const pdf = await PDF.toPdf(text, { deflate }), R = check(pdf, 'a font that cannot be cut'); assert.ok(/FontFile2/.test(R.text), 'embedded whole'); assert.ok(pdf.report.fontFail.some((x) => /embedded whole/.test(x))); } F.cut = keep.cut;
    F.hText = () => { throw new Error('made-up stroke failure'); }; { const pdf = await PDF.toPdf(text, { deflate }), R = check(pdf, 'strokes fail', true); assert.ok(pdf.report.fontFail.some((x) => /an SHX font: made-up stroke failure/.test(x)));
      const g = R.pages[R.pages.length - 1]; assert.ok(!/\/H\d/.test(g.ops) && FX.pdfTexts(g.ops).some((t) => t.s === 'ZqROMANS ZqText Zq123' && t.font === 'F1' && !t.hidden), 'the SHX text printed in the first font'); } F.hText = keep.hText;
    F.toUnicode = () => { throw new Error('made-up map failure'); }; { const pdf = await PDF.toPdf(text, { deflate }); check(pdf, 'the map to Unicode fails'); assert.ok(pdf.report.fontFail.some((x) => /made-up map failure/.test(x))); } F.toUnicode = keep.toUnicode;
  } finally { Object.assign(F, keep); }
  { const pdf = await PDF.toPdf(text, { deflate: async () => { throw new Error('no compression'); } }), R = check(pdf, 'no compression'); assert.ok(/FontFile2/.test(R.text)); assert.deepEqual(pdf.report.fontFail, []); }
});
