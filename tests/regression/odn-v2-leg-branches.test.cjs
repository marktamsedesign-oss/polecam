/* Regression: on ODN Version 2 a 12F that leaves a leg's own 12F and leads to an LCP is a branch of that leg: SUB-FEEDER 1 BRANCH 1, on the leg's own fibers, its LCPs numbered in
   the leg's five. Before, each such cable was taken as a leg of its own: "carries 3 legs: 36 fibers", LCPs with no feed.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74. The owner's Version 2 reference: "using this samples, can you create a sample that this app compatible?"
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Also: a NAP drawn beside its cable (up to 20 m; 30 m at the cable's end) joins it, and a cable that starts on another one beside a NAP joins it at that NAP; a second cable
   (NAPs only) and a cable from the feeder stay as they were. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const O = require('../../vendor/odn/odn.js'), K = require('../../vendor/odn/kmz.js'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs'), N = require('./_odn.cjs'), { net } = require('./_odnnet.cjs');

const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, run = (fid, n, path) => ({ fid, n, size: 12, ex: false, cid: '', path });
/* A5 (L902's N01) - E1 (an LCP with its N01) - E2 (N02), and from E1: E3 (another LCP with its N01) */
const O1 = { pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP], ['e3', 180, 360, LN]], runs: [run('r5', 5, ['a5', 'e1', 'e2']), run('r6', 6, ['e1', 'e3'])] };

test('the branch and the branch of the branch: the leg’s names, numbers and fibers; no leg of their own', () => {
  const T = O.tree(net(O1), {}), c = (f) => T.cables.find((x) => x.fid === f); assert.deepEqual(['r2', 'r5', 'r6', 'r3', 'r4'].map((f) => c(f).name), ['SUB-FEEDER 1', 'SUB-FEEDER 1 BRANCH 1', 'SUB-FEEDER 1 BRANCH 2', 'SUB-FEEDER 2', 'SUB-FEEDER 3']);
  assert.deepEqual(T.lcps.map((l) => [l.id, l.pole, l.leg, l.f]), [['L901', 'a2', 1, 2], ['L902', 'a5', 1, 3], ['L903', 'e1', 1, 4], ['L904', 'e3', 1, 5], ['L906', 'b2', 2, 2]]); assert.equal(T.legs.length, 2);
});
test('the splicing: each LCP of a branch is fed on its own fiber through the leg, straight; outputs 2 on F1; no fiber twice', () => {
  const B = H.plan(O1); assert.deepEqual(H.bad(B), []); assert.deepEqual(B.lcps.map((l) => [l.id, l.feed.ok, l.feed.port, l.feed.path.map((p) => `${p.fid} F${p.f}`).join(' ')]), [['L901', true, 2, 'r1 F2 r2 F2'], ['L902', true, 3, 'r1 F3 r2 F3'], ['L903', true, 4, 'r1 F4 r2 F4 r5 F4'], ['L904', true, 5, 'r1 F5 r2 F5 r5 F5 r6 F5'], ['L906', true, 14, 'r1 F14 r3 F2']].map((x) => [x[0], x[1], x[2], x[3]]));
  assert.equal(H.outs(B, 'e1:1'), 'N02 F1 r5, cap, cap, N01');
});
test('the drawings: the branch by its name, its boxes with the fiber they arrive on; no words over words', () => {
  const D = H.draw(O1, ['sld']), T = D.sheets.flatMap(H.texts); for (const w of ['SUB-FEEDER 1_12F / L901-L904', 'L903_N01', 'L903_N02', 'L904_N01']) assert.ok(T.includes(w), w); assert.ok(T.some((w) => /^SUB-FEEDER 1 BRANCH 1_12F/.test(w)), T.join(' | ')); assert.ok(T.some((w) => /^SUB-FEEDER 1 BRANCH 2_12F/.test(w)), 'the branch of the branch');
  D.B.naps.forEach((z) => assert.equal(T.filter((w) => w === z.id).length, 1, z.id)); assert.deepEqual(C.problems(D), []);
  const E = H.draw(O1, ['detail']), X = E.sheets.flatMap(H.texts); assert.ok(X.some((w) => /SUB-FEEDER 1 BRANCH 1/.test(w)), 'in the detailed splicing'); assert.deepEqual(C.problems(E), []);
});
test('as before: a cable with NAPs only is no branch, the first LCP’s second cable is still it; a cable that leaves a 24C is a leg of its own', () => {
  const T = O.tree(net({ pts: [['e1', 180, 300, NP]], runs: [run('r5', 5, ['a5', 'e1'])] }), {}); assert.equal(T.cables.find((c) => c.fid === 'r5').br || '', ''); assert.equal(T.cables.find((c) => c.fid === 'r4').second, 'a2:1'); assert.ok(!T.cables.some((c) => /BRANCH/.test(c.name)));
  const U = O.tree(net({ no: ['r2'], pts: [['e1', 180, 300, LN]], runs: [{ ...run('r2b', 2, ['f2', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']), size: 24 }, run('r5', 5, ['a5', 'e1'])] }), {}); assert.equal(U.cables.find((c) => c.fid === 'r5').br || '', ''); assert.equal(U.legs.length, 3, 'a leg of its own, as in 7.72');
});
test('a reference KMZ: the NAPs beside a cable are on it, a branch starts at the NAP beside its start; one farther off stays off', () => {
  const at = (x, y) => { const p = N.at(x, y); return [p.lat, p.lon]; }, pt = (n, x, y, f) => ({ n, f: f || 'NAP', c: at(x, y) });
  const g = { points: [pt('DEMO OLT', 0, 0, 'OLT'), pt('L901', 100, 0, 'LCP'), pt('L901_N01', 100, 0), pt('L901_N02', 200, 14), pt('L902', 300, 9, 'LCP'), pt('L902_N01', 300, 9), pt('L902_N02', 300, 100), pt('L902_N03', 424, 0), pt('L902_N04', 200, 60)], lines: [{ n: '12C', f: 'LEG1', c: [at(0, 0), at(400, 0)] }, { n: '12C', f: 'LEG1', c: [at(300, 0), at(300, 100)] }], polys: [] };
  const R = K.take(g, { records: [], runs: [], corners: true, legs: 12 }), id = (x) => (/^nap:/.test(x) ? R.naps[+x.slice(4)].id : /^olt/.test(x) ? 'OLT' : ''), P = R.runs.map((r) => r.path.map(id).filter(Boolean)); assert.deepEqual(P, [['OLT', 'L901_N01', 'L901_N02', 'L902_N01', 'L902_N03'], ['L902_N01', 'L902_N02']]);
});
