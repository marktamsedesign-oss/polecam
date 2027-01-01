/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E1; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the CEF plan's PDF printed a letter that is not English as a code: "PARAÑAQUE" came out as "PARA\U+00D1AQUE"; dashes, curly quotes and
     the euro sign too. The CEF export (modules/cef/50_export.js dxfStr) writes such a character in a DXF TEXT as \U+XXXX, as AutoCAD does, and the PDF's
     printer (dxfpdf.js) read that code back only in an MTEXT.
   Now: \U+XXXX is read in a TEXT and an attribute too, and Ñ ñ é … • € ™ ’ — · print as themselves with the fonts of the template's text styles (the
     bundled fonts, embedded; an SHX font: strokes): no "\U+", no "?".
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E1; with part 6's fonts).
   Run: node --test tests/regression/plan-pdf-non-english-letters.test.cjs */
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
/* the CEF export's own way of writing a text's characters in a DXF (its one-line function, read from its file) */
const dxfStr = new Function(`${/^function dxfStr\(s\) \{.*\}$/m.exec(fs.readFileSync(path.join(root, 'modules', 'cef', '50_export.js'), 'utf8'))[0]}; return dxfStr;`)();
const CHARS = 'Ñ ñ é … • € ™ ’ — ·', PLACE = 'PARAÑAQUE', LINE = `DEMO ${PLACE} ${CHARS}`;
/* Windows-1252, as a PDF's text is written: each character's code */
const W = { 'Ñ': 0xD1, 'ñ': 0xF1, 'é': 0xE9, '…': 0x85, '•': 0x95, '€': 0x80, '™': 0x99, '’': 0x92, '—': 0x97, '·': 0xB7 };
const win = (s) => [...s].map((ch) => String.fromCharCode(W[ch] || ch.charCodeAt(0))).join('');

test('a TEXT\'s \\U+XXXX is read: PARAÑAQUE prints as PARAÑAQUE, and Ñ ñ é … • € ™ ’ — · as themselves, in a TrueType font and in an SHX font', async () => {
  const written = dxfStr(LINE); assert.ok(written.includes('PARA\\U+00D1AQUE') && written.includes('\\U+20AC'), 'the CEF export writes them as \\U+XXXX');
  const r = T.build(SEED, FX.madeUpJob({})), styles = ['DEMO ARIAL', 'DEMO TIMES', 'DEMO COURIER', 'DEMO ROMANS'];
  const text = FX.withTexts(r.text, [...styles.map((style, i) => ({ type: 'TEXT', at: [E0, N0 + 150 - 8 * i], h: 3, text: written, style })), { type: 'MTEXT', at: [E0, N0 + 100], h: 3, width: 0, text: written, style: 'DEMO ARIAL' }]);
  const pdf = await PDF.toPdf(text, { title: 'MADE-UP', deflate }), R = FX.readPdf(pdf), geo = R.pages[R.pages.length - 1], tx = FX.pdfTexts(geo.ops).filter((t) => t.s.startsWith('DEMO PARA'));
  assert.ok(!geo.ops.includes('U+00D1') && !/\\\\U\+[0-9A-F]{4}/.test(geo.ops), 'no "\\U+" printed');
  assert.equal(tx.length, 5, 'the four TEXTs and the MTEXT'); for (const t of tx) { assert.equal(t.s, win(LINE), 'each character as itself (its Windows-1252 code), none a "?"'); assert.ok(!t.s.includes('?')); }
  // the fonts they print with have these characters: a TrueType font's outlines are in the PDF, its codes mapped to Unicode; an SHX font: strokes of their own
  const F = PDF.fonts; assert.ok(F, 'the font map');
  for (const t of tx.filter((x) => !x.hidden)) { const f = geo.fonts[t.font], I = F.ttInfo(f.file); assert.ok(I, `${f.base}: embedded`);
    for (const ch of CHARS.replace(/ /g, '')) { const g = I.cmap.get(ch.codePointAt(0)); assert.ok(g && I.outline(g) > 0, `${f.base}: the outline of ${ch}`); assert.ok(f.widths[W[ch] - 32] > 0, `${f.base}: the width of ${ch}`); }
    assert.match(f.unicode, /<80> <20AC>/); assert.match(f.unicode, /<85> <2026>/); assert.match(f.unicode, /<A0> <FF> <00A0>/, 'found and copied as themselves'); }
  assert.equal(tx.filter((x) => x.hidden).length, 1, 'the SHX text: strokes'); for (const ch of CHARS.replace(/ /g, '')) assert.notDeepEqual(F.hGlyph(0, ch).P, F.hGlyph(0, '?').P, `${ch}: strokes of its own, not a "?"`);
  // the Drawing's display list reads them the same
  const L = PDF.planList(text, r.report), X = L.texts.filter((t) => t.s.startsWith('DEMO PARA')); assert.equal(X.length, 5); for (const t of X) assert.equal(t.s, LINE, 'on the Drawing too');
  // an underlined TEXT and an attribute's value go the same way
  const u = FX.readPdf(await PDF.toPdf(FX.withTexts(r.text, [{ type: 'TEXT', at: [E0, N0 + 150], h: 3, text: `%%u${dxfStr('DEMO PARAÑAQUE')}%%u`, style: 'DEMO ARIAL' }]), { deflate })); assert.ok(FX.pdfTexts(u.pages[u.pages.length - 1].ops).some((t) => t.s === win('DEMO PARAÑAQUE')));
});
