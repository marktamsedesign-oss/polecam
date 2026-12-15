/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the splicing PDF (the page's export and the One PDF) printed some characters as "?" or "-": an ellipsis, a bullet,
     the euro and trade mark signs (…, •, €, ™) as "?", the middle dot · as "-" (only ASCII and Latin-1 were kept).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E12; part D, "Characters", the splicing PDF).
   Run: node --test tests/regression/splice-pdf-prints-every-character.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { SP } = H;

/* Windows-1252 (the PDF's WinAnsiEncoding): each character the owner named and its byte (the splicing sheets print their words in capitals:
   ñ and é as Ñ and É there; written as they are, below, by the PDF writer itself) */
const BYTES = { 'Ñ': 0xd1, 'ñ': 0xf1, 'é': 0xe9, 'É': 0xc9, '…': 0x85, '•': 0x95, '€': 0x80, '™': 0x99, '’': 0x92, '—': 0x97, '·': 0xb7 };
const ALL = 'Ñ ñ é … • € ™ ’ — ·';
const cp = (s) => Buffer.from(s.split('').map((ch) => (BYTES[ch] != null ? String.fromCharCode(BYTES[ch]) : ch)).join(''), 'latin1');
/** A PDF's text strings (each Tj's), as bytes */
const tjs = (b) => { const t = Buffer.from(b).toString('latin1'), out = []; t.replace(/\(((?:\\.|[^\\()])*)\) Tj/g, (m, s) => { out.push(Buffer.from(s.replace(/\\([\\()])/g, '$1'), 'latin1')); return m; }); return out; };
const has = (buf, s) => buf.toString('latin1').indexOf(s) >= 0;

test('the made-up project with Ñ ñ é … • € ™ ’ — · in a text box, a closure\'s ID and the title block: the One PDF\'s splicing sheets print each as its own byte, no "?", no "-" for ·, no "\\U+"', () => {
  const words = 'DEMO Parañaque — café … • € 5 ™ O’NEIL · F1';
  const sv = H.saved({ A: { texts: [{ id: 't1', s: words }] }, set: { ek: 2 }, title: { project: 'DEMO PARAÑAQUE · ' + ALL } });
  sv.D = { rec: { d7tp20: { closureId: 'CL-PARAÑAQUE…' } } };
  const r = H.open(sv), sheets = SP.build(r.model, ['sld', 'detailed']).sheets, pdf = SP.toPDF(sheets, { title: 'DEMO_SPLICING', creator: 'G-eSAA' }); // (as the One PDF: recompute, build, toPDF)
  const T = tjs(pdf);
  assert.ok(T.some((b) => b.equals(cp(words.toUpperCase()))), 'the text box (in capitals): every character its own byte: ' + T.filter((b) => has(b, 'CAF')).map((b) => b.toString('hex')).join(' | '));
  assert.ok(T.some((b) => b.equals(cp('CL-PARAÑAQUE…'))), 'the closure\'s ID, as typed (Ñ, …)');
  assert.ok(T.some((b) => has(b, cp('DEMO PARAÑAQUE · Ñ Ñ É … • € ™ ’ — ·').toString('latin1'))), 'the title block\'s project: ' + T.filter((b) => has(b, 'DEMO PARA')).map((b) => b.toString('latin1')).join(' | '));
  for (const ch of ['Ñ', 'É', '…', '•', '€', '™', '’', '—', '·']) assert.ok(T.some((b) => b.includes(BYTES[ch])), ch + ' printed as 0x' + BYTES[ch].toString(16));
  const mine = T.filter((b) => has(b, 'PARA') || has(b, 'CAF'));
  assert.ok(mine.length >= 3, 'the text box, the closure and the title block: ' + mine.length);
  mine.forEach((b) => { assert.ok(!has(b, '?'), 'no "?": ' + b.toString('latin1')); assert.ok(!has(b, '\\U+'), 'no \\U+'); });
  assert.ok(!T.some((b) => has(b, 'PARA\xd1AQUE - ')), 'the middle dot is not a dash');
});

test('the PDF\'s words as written: Ñ ñ é … • € ™ ’ — · each its byte; an emoji (with its joiners) one "?" at most; → ↔ › as before; an accent typed apart joined; the PDF\'s title as before', () => {
  const one = (s) => tjs(SP.toPDF([{ prims: [{ k: 'tx', p: [10, 10], s, h: 2, lay: 'TEXT', al: 'l', rot: 0, bold: false, col: null }] }]))[0];
  assert.ok(one(ALL).equals(cp(ALL)), 'each its byte: ' + one(ALL).toString('hex'));
  assert.equal(one('A \u{1F468}\u200D\u{1F469}\u200D\u{1F467} B \u2714\uFE0F C').toString('latin1'), 'A ? B ? C');
  assert.equal(one('P1 → P2 ↔ P3 › P4').toString('latin1'), 'P1 -> P2 <-> P3 > P4');
  assert.equal(one('Cafe\u0301').toString('latin1'), 'Caf\xe9');
  const t = Buffer.from(SP.toPDF([{ prims: [] }], { title: 'DEMO · €' })).toString('latin1');
  assert.ok(t.indexOf('/Title (DEMO - ?)') >= 0, 'the title (PDFDocEncoding, not Windows-1252): as before');
});
