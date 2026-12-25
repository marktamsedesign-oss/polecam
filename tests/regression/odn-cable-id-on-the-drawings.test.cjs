/* Regression: a cable's own ID, where one is typed, is printed on the ODN single line and on the detailed splicing (as ACCESS prints it), for every cable of both versions, clear of the other
   words and lines; with none typed the drawings are as before. And two NAPs on one pole: the second one's fiber goes under the first one's splitter, not through it.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78. The owner (photo 5): "also allow the cable ID to be put as needed." (a typed ID was on the plan, the KMZ and the BOQ, on no splicing sheet)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with made-up networks. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), V = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs');
const NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, N2 = { ...NP, nap2: true, boq: { ...NP.boq, nap2Type: 'NAP 1x16', nap2St: 'New' } }, L4 = { nap: true, boq: { napType: 'LCP 1x4', napSt: 'New' } };
const TWO = { no: ['r2'], pts: [['y1', 0, 420, L4], ['y2', 60, 420, N2], ['y3', 120, 420, NP]], runs: [{ fid: 'q3', n: 3, size: 12, ex: false, cid: '', path: ['f4', 'y1', 'y2', 'y3'] }] };
const texts = (s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s));
/** The network with an ID on every cable (id(i)), drawn: { B, sheets }. */
function drawn(h, o, id, meta) { const D0 = h.draw(o, ['sld', 'detailed'], meta), P = JSON.parse(JSON.stringify(D0.B.P)); P.runs.forEach((r, i) => { r.cid = id ? id(i) : ''; }); const r = h.X.recompute(P, D0.B.m, { A: {} }); return { SP: D0.SP, r, B: r.plan, sheets: D0.SP.build(r.model, ['sld', 'detailed']).sheets, D0 }; }

for (const [nm, h, o] of [['Version 2, small', H, null], ['Version 2, large', H, { G: require('./_odnbig.cjs').net() }], ['Version 2, two NAPs on a pole', H, TWO], ['Version 1', V, null]]) test(`${nm}: every cable's ID on the single line and on the detailed drawing, short or long; none typed, none printed`, () => {
  for (const id of [(i) => `DEMO-${10 + i}`, (i) => `72D7Y25-${10001 + i}`]) { const D = drawn(h, o, id); assert.deepEqual(C.problems(D), []); assert.ok(D.B.cables.length >= 2); for (const [vw, L] of [['single line', D.sheets.filter((s) => s.head === 'SINGLE LINE DIAGRAM')], ['detailed', D.sheets.filter((s) => s.head !== 'SINGLE LINE DIAGRAM')]]) { assert.ok(L.length); D.B.cables.forEach((c) => assert.ok(L.some((s) => texts(s).some((t) => t.includes(c.cid))), `${c.name} on the ${vw}`)); } assert.equal(D.sheets.length, D.D0.sheets.length, 'as many sheets'); }
  const D = drawn(h, o, null); assert.deepEqual(D.sheets.map((s) => s.prims.length), D.D0.sheets.map((s) => s.prims.length)); assert.ok(!D.sheets.some((s) => texts(s).some((t) => / · $|^\s*$|undefined|null/.test(t))));
});
test('two NAPs on one pole, on a 1:16 or on two 1:8s: no fiber through a splitter, no two on one line', () => {
  const B = H.plan(TWO), K = B.naps.filter((z) => z.at === 'DP-Y2').map((z) => z.key); assert.equal(K.length, 2); for (const s of [{}, { [K[0]]: 2 }, { [K[1]]: 2 }, { [K[0]]: 2, [K[1]]: 2 }]) { const D = H.draw(TWO, ['sld', 'detailed'], { split: s }); assert.deepEqual(C.problems(D), [], JSON.stringify(s));
    D.sheets.filter((q) => q.head !== 'SINGLE LINE DIAGRAM').forEach((q) => { const up = q.prims.filter((p) => p.k === 'pl' && p.lay === 'FIBER_USED').flatMap((p) => p.pts.slice(1).map((b, i) => [p.pts[i], b])).filter(([a, b]) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) > 0.5); up.forEach(([a, b], i) => up.slice(i + 1).forEach(([c, d]) => assert.ok(Math.abs(a[0] - c[0]) > 0.3 || Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) - Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) < 0.3, `${JSON.stringify(s)}: two fibers on one line at ${a[0].toFixed(1)}`))); }); }
});
