/* Regression: an ODN's single line diagram (Version 2): the OLT with its LCPs and the counts on top, the ODF, a row per sub-feeder (SUB-FEEDER 1_12F / L901-L902), each NAP as the
   plan's box with its ID and the fiber it arrives on, the second cable under its N01; a long row goes on under itself, its cable drawn (since beta 7.74; before: at the same letter); no words over words, nothing off the sheet.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's ODN drawings (session 8).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs');

test('the made-up network: the OLT and its LCPs, the counts, a row per sub-feeder, each NAP with its fiber', () => {
  const D = H.draw(null, ['sld']), s = D.sheets[0], T = H.texts(s); assert.equal(D.sheets.length, 1); assert.equal(s.head, 'SINGLE LINE DIAGRAM');
  for (const w of ['DEMO OLT', 'LCP: L901-L902, L906 (3)', 'ODF-01', '144 PORTS · APC', 'SUB-FEEDER 1_12F / L901-L902', 'SUB-FEEDER 2_12F / L906', 'SUB-FEEDER 3_12F', 'FEEDER 1_72C', 'CL-01', 'CL-02', 'F14 ONTO F2']) assert.ok(T.includes(w), w);
  assert.deepEqual(['LCP 1:4', 'NAP 1:16', 'LINES'].map((w) => T[T.indexOf(w) + 1]), ['3', '9', '144'], 'the counts');
  const at = (w) => H.near(s, w)[0], fibers = s.prims.filter((p) => p.k === 'tx' && p.lay === 'FIBER_USED' && /^F\d+$/.test(p.s) && p.al === 'r').map((p) => ({ s: p.s, p: p.p })), arrives = (id) => { const q = at(id); return fibers.filter((f) => Math.abs(f.p[1] - q[1]) < 3 && f.p[0] < q[0]).sort((a, b) => b.p[0] - a.p[0])[0].s; };
  assert.deepEqual(['L901_N01', 'L901_N02', 'L902_N01', 'L902_N02', 'L902_N03', 'L901_N03', 'L901_N04', 'L906_N01', 'L906_N02'].map((id) => id.slice(2) + ' ' + arrives(id)), ['01_N01 F2', '01_N02 F1', '02_N01 F3', '02_N02 F1', '02_N03 F2', '01_N03 F2', '01_N04 F3', '06_N01 F2', '06_N02 F1']);
  assert.ok(at('L901_N03')[1] < at('L901_N01')[1] - 15 && at('L901_N03')[0] > at('L901_N01')[0], 'the second cable: under its N01, to the right'); assert.equal(T.filter((w) => w === '1:4 + 1:16').length, 3); assert.equal(T.filter((w) => /^40m$/.test(w)).length >= 5, true, 'the stretches\' metres');
  assert.deepEqual(C.problems(D), []);
});
test('a larger network: legs of 18 NAPs go on under themselves, their cable drawn; the feeder from sheet to sheet; every NAP once; red new, blue existing', () => {
  const D = H.draw({ G: require('./_odnbig.cjs').net() }, ['sld']), all = D.sheets.flatMap(H.texts), ids = D.B.naps.map((z) => z.id); assert.ok(D.sheets.length > 1 && D.sheets.length <= 6, String(D.sheets.length)); ids.forEach((id) => assert.equal(all.filter((w) => w === id).length, 1, id));
  assert.equal(all.filter((w) => /^[A-Z]$/.test(w)).length, 0, 'no letter: every line whole on its sheet (beta 7.74)'); assert.ok(all.includes('FEEDER 1_144C TO SHEET 2') && all.includes('FEEDER 1_144C FROM SHEET 1')); assert.ok(all.includes('SUB-FEEDER 9_48F FROM CL-09')); assert.ok(all.includes('LCP L917 1:4'), 'an LCP alone in its closure');
  const lay = (w) => D.sheets.flatMap((s) => s.prims).find((p) => p.k === 'tx' && p.s === w).lay; assert.equal(lay('SUB-FEEDER 1_12F / L901-L905'), 'SITE_NEW'); assert.equal(lay('SUB-FEEDER 2_12F / L906-L910'), 'SITE_EXIST'); assert.deepEqual(C.problems(D), []);
});
