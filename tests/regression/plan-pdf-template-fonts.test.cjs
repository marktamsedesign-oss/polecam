/* Regression test (found 2026-12-14 in the 7.57 prompt, part 6, the template's fonts; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the plan PDF did not print the template's fonts. Every TrueType font of the template's text styles came out as one of the PDF's own
     three (Helvetica, Times, Courier), named but not put in the PDF, and a text in an SHX font (romans, txt …) as Helvetica stretched and thickened, not as
     strokes. The owner: "The template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles
     define it."
   Now: the PDF embeds the open fonts bundled with the app that its pages use (Liberation Serif for Times New Roman …), cut to the characters used, with their
     own widths and a map to Unicode; an SHX text is drawn as the strokes of a Hershey stroke font at its line weight; the Drawing's display list has the
     same widths; a font that is not bundled is printed with its nearest and named; a font file that cannot be read never stops the export.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part 6, the template's text styles: the PDF).
   Run: node --test tests/regression/plan-pdf-template-fonts.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..', '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js')), FX = require('../plan-fonts-fixture.cjs');
const SEED = FX.withStyles(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'));
const deflate = async (b) => new Uint8Array(zlib.deflateSync(Buffer.from(b)));
const E0 = 787300, N0 = 786100;
/** a made-up plan on the made-up template, with a made-up text in each of its styles (Arial, Times New Roman, Courier New, Arial Narrow, a font that is not
 *  bundled, romans.shx, txt.shx; each with a width factor and an oblique angle) */
function plan() { const r = T.build(SEED, FX.madeUpJob({})); return { r, text: FX.withTexts(r.text, FX.demoTexts([E0 - 30, N0 + 190])) }; }

test('the plan PDF prints the template\'s fonts: each one embedded, cut down; an SHX text as strokes; a missing font named; never a failure', async () => {
  const { r, text } = plan(), pdf = await PDF.toPdf(text, { title: 'MADE-UP', deflate }), R = FX.readPdf(pdf), geo = R.pages[R.pages.length - 1], tx = FX.pdfTexts(geo.ops);
  // every font of the page is in the PDF (a TrueType font's file, a subset), none only named
  assert.ok(!/\/BaseFont \/(Helvetica|Times|Courier)/.test(R.text), 'no font that is only named (Helvetica, Times, Courier)');
  const fonts = Object.values(geo.fonts); assert.ok(fonts.length >= 3, 'the page\'s fonts');
  for (const f of fonts) { assert.equal(f.sub, 'TrueType', f.base); assert.match(f.base, /^[A-Z]{6}\+GeSAA(Sans|Serif|Mono)-/, `${f.base}: a subset of a bundled font`); assert.ok(f.file && f.file.length > 500 && f.file.length < 14000, `${f.base}: its file in the PDF, cut down (${f.file && f.file.length} bytes)`); assert.equal(f.widths.length, 224, `${f.base}: its widths`); assert.match(f.unicode, /beginbfrange/, `${f.base}: its map to Unicode`); }
  const fontOf = (s) => { const t = tx.find((x) => x.s === s); assert.ok(t, s); return (geo.fonts[t.font] || {}).base || ''; };
  assert.match(fontOf('ZqARIAL ZqText Zq123'), /\+GeSAASans-Regular$/, 'Arial: Liberation Sans'); assert.match(fontOf('ZqTIMES ZqText Zq123'), /\+GeSAASerif-Regular$/, 'Times New Roman: Liberation Serif');
  assert.match(fontOf('ZqCOURIER ZqText Zq123'), /\+GeSAAMono-Bold$/, 'Courier New (bold): Liberation Mono Bold'); assert.match(fontOf('ZqMISSING ZqText Zq123'), /\+GeSAASans-Regular$/, 'a font that is not bundled: Liberation Sans');
  // an SHX text: strokes at the line weight, its words under them in no ink
  for (const s of ['ZqROMANS ZqText Zq123', 'ZqTXT ZqText Zq123']) { const t = tx.find((x) => x.s === s); assert.ok(t && t.hidden, `${s}: not a font's text`);
    assert.ok(new RegExp(`w 1 J 1 j (?:[-\\d.]+ [-\\d.]+ [ml] ){100,}S BT 3 Tr /F1 1 Tf [^(]*\\(${s}\\) Tj`).test(geo.ops), `${s}: drawn as strokes`); }
  // the Drawing's display list: the same lines, as wide
  const L = PDF.planList(text, r.report), X = L.texts.filter((t) => /^Zq/.test(t.s)), P = tx.filter((t) => /^Zq/.test(t.s));
  assert.deepEqual(P.map((t) => t.s), X.map((t) => t.s), 'the same lines (line breaks) in the PDF and on the Drawing');
  X.forEach((t, i) => { const f = geo.fonts[P[i].font]; let w = 0; for (const ch of P[i].s) w += f.widths[ch.charCodeAt(0) - 32]; w = w / 1000 * Math.hypot(P[i].m[0], P[i].m[1]); const d = t.w * Math.hypot(t.m[0], t.m[1]) * L.K;
    assert.ok(Math.abs(w - d) <= 0.02 + d * 2e-4, `${t.s}: as wide in the PDF (${w.toFixed(3)} pt) as on the Drawing (${d.toFixed(3)} pt)`); });
  // the font that is not bundled: named, in both
  for (const list of [pdf.report.fonts, L.fonts]) assert.ok(Array.isArray(list) && list.some((x) => x.font === 'DemoGrotesk.ttf' && x.as === 'Liberation Sans'), 'DemoGrotesk.ttf, printed as Liberation Sans');
  // a font file that cannot be read: the export still made, that font by name as before, and said
  const pdf2 = await PDF.toPdf(text, { title: 'MADE-UP', deflate, font: () => { throw new Error('made-up failure'); } }), R2 = FX.readPdf(pdf2);
  assert.equal(R2.pages.length, R.pages.length); assert.ok(R2.text.includes('/BaseFont /Helvetica ') && R2.text.includes('/BaseFont /Times-Roman '), 'named as before'); assert.ok(pdf2.report.fontFail.some((x) => /made-up failure/.test(x)), 'and said');
});
