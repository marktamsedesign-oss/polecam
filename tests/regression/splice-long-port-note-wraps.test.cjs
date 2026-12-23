/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a long reserve-port note (a long site name and project) printed under PORT NOTES as one line, far past its ODF's box
     and off the sheet, on the detailed drawing and in its PDF.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E22).
   Run: node --test tests/regression/splice-long-port-note-wraps.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { SP } = H;

const LONG = { site: 'Demo Site With A Long Made-up Name Of Many Words', siteId: 'PLA-0000', project: 'Demo Project Of The Demo Contractor For The Made-up Town', date: '2026-12-08' };
const pst = { 13: 'reserve', 14: 'reserve', 15: 'reserve', 16: 'reserve', 20: 'broken' };
const work = () => H.open(H.saved({ A: { to: ['d7site01', 'd7site02'], count: 3, term: { d7site01: { pst, pn: { 13: LONG, 14: LONG, 15: LONG, 16: LONG, 20: { m: 1250, rem: 'Cut near pole 12' } } } } }, set: { ek: 2 } }));
const W = (q) => SP.textW(q.s, q.h, !!q.bold);

test('a long reserve-port note: on as many lines as it needs, none wider than its ODF\'s box; its words all there, in order', () => {
  const r = work(), P = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['detailed']).sheets[0].prims;
  const box = H.boxOf(P.filter((q) => q.part === 'sym:d7site01')), bw = box[2] - box[0];
  const L = P.filter((q) => q.k === 'tx' && q.part === 'lbl:d7site01:pn');
  assert.equal(L[0].s, 'PORT NOTES');
  L.forEach((q) => assert.ok(W(q) <= bw + 0.01, 'no wider than its box (' + bw.toFixed(1) + '): "' + q.s + '" ' + W(q).toFixed(1)));
  assert.ok(L.length >= 5, 'the long note on several lines: ' + L.map((q) => q.s).join(' | '));
  assert.equal(L.slice(1).map((q) => q.s).join(' '), 'P13-16 RESERVED 2026-12-08: DEMO SITE WITH A LONG MADE-UP NAME OF MANY WORDS (PLA-0000) / DEMO PROJECT OF THE DEMO CONTRACTOR FOR THE MADE-UP TOWN P20 BROKEN AT 1,250 m: CUT NEAR POLE 12', 'every word, in order');
  for (let i = 1; i < L.length; i++) assert.ok(L[i].p[1] < L[i - 1].p[1], 'each line under the one before');
});

test('the PDF and the DXF: the same lines (none of them the whole long note)', () => {
  const r = work(), sh = SP.build(r.model, ['detailed']).sheets;
  const pdf = Buffer.from(SP.toPDF(sh)).toString('latin1'), dxf = SP.toDXF(sh);
  assert.ok(!/MADE-UP NAME OF MANY WORDS \(PLA-0000\) \/ DEMO PROJECT/.test(pdf), 'the PDF: not on one line');
  const L = sh.flatMap((x) => x.prims).filter((q) => q.k === 'tx' && q.part === 'lbl:d7site01:pn').map((q) => q.s);
  assert.ok(L.length >= 5); L.forEach((t) => assert.ok(pdf.includes('(' + t.replace(/[\\()]/g, (m) => '\\' + m) + ') Tj'), 'the PDF: the line "' + t + '"'));
  assert.ok(!/MADE-UP NAME OF MANY WORDS \(PLA-0000\) \/ DEMO PROJECT/.test(dxf), 'the DXF: not on one line');
});
