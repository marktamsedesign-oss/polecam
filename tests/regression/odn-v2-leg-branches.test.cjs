/* Regression: on ODN Version 2 a 12F that leaves a leg's own 12F and leads to an LCP is a branch of that leg: SUB-FEEDER 1 BRANCH 1, on the leg's own fibers, its LCPs numbered in
   the leg's five. Before, each such cable was taken as a leg of its own: "carries 3 legs: 36 fibers", LCPs with no feed.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74. The owner's Version 2 reference: "using this samples, can you create a sample that this app compatible?"
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Also: a NAP drawn beside its cable (up to 20 m; 30 m at the cable's end) joins it, and a cable that starts on another one beside a NAP joins it at that NAP; a second cable
   (NAPs only) and a cable from the feeder stay as they were. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const O = require('../../app/modules/odn/odn.js'), K = require('../../app/modules/odn/kmz.js'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs'), N = require('./_odn.cjs'), { net } = require('./_odnnet.cjs');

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
  const D = H.draw(O1, ['sld']), T = D.sheets.flatMap(H.texts); /* (changed on purpose in Beta 7.76: one size for each kind of words, so a long name is on two lines) */ for (const w of ['SUB-FEEDER 1_12F', 'L901-L904', 'L903_N01', 'L903_N02', 'L904_N01']) assert.ok(T.includes(w), w); const J = T.join(' '); assert.ok(/SUB-FEEDER 1 BRANCH 1_12F/.test(J), J); assert.ok(/SUB-FEEDER 1 BRANCH 2_12F/.test(J), 'the branch of the branch');
  D.B.naps.forEach((z) => assert.equal(T.filter((w) => w === z.id).length, 1, z.id)); assert.deepEqual(C.problems(D), []);
  const E = H.draw(O1, ['detailed']), X = E.sheets.map((s) => H.texts(s).join(' ')); /* (its name may stand on two lines) */ assert.ok(X.some((w) => /SUB-FEEDER 1 BRANCH 1/.test(w)), 'in the detailed splicing'); assert.deepEqual(C.problems(E), []);
});
/* the polylines of a lit fiber that join a fiber's name on one level to a fiber's name on another: [from, to] */
const joins = (D) => D.sheets.flatMap((s) => { const F = s.prims.filter((p) => p.k === 'tx' && /^F\d+$/.test(p.s)), at = (q) => (F.map((t) => [t.s, Math.hypot(t.p[0] - q[0], (t.p[1] - q[1]) * 3)]).sort((a, b) => a[1] - b[1])[0] || [])[0]; return s.prims.filter((p) => p.k === 'pl' && p.lay === 'FIBER_USED' && p.pts.length === 4 && Math.abs(p.pts[0][1] - p.pts[3][1]) > 12).map((p) => `${at(p.pts[0])}-${at(p.pts[3])}`); });
test('the detailed splicing: a branch\u2019s feeds are cut in the box it leaves and spliced onto the branch, not drawn straight through', () => {
  const J = joins(H.draw(O1, ['detailed'])); assert.ok(J.includes('F4-F4') && J.includes('F5-F5'), J.join(' '));
});
test('NAPs named for the LCP of a branch, past the place it leaves (as a reference names them): that LCP feeds them, back over the branch on spare fibers; an export keeps it', () => {
  /* L903 on E1 (a branch from A5); its N03 and N04 on A6 and A7, on the leg past A5 */
  const G = { pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP]], runs: [run('r5', 5, ['a5', 'e1', 'e2'])] }, naps = { 'e1:2': ['e1:1', 1], 'e2:1': ['e1:1', 2], 'a6:1': ['e1:1', 3, 1], 'a7:1': ['e1:1', 4, 1] }, m = { lock: { naps } };
  const B = H.plan(G, m); assert.deepEqual(H.bad(B), []); assert.deepEqual(['a6:1', 'a7:1'].map((k) => B.nap[k].id), ['L903_N03', 'L903_N04']); assert.deepEqual([2, 3].map((n) => B.lcp['e1:1'].outs[n].path.map((w) => `${w.fid} F${w.f}${w.back ? ' back' : ''}`).join(', ')), ['r5 F7 back, r2 F7', 'r5 F8 back, r2 F8']);
  assert.equal(H.plan(G).nap['a6:1'].id, 'L902_N02', 'with no name from a reference: by place, as before'); const K = H.X.lock(B).odn.naps; assert.deepEqual([K['a6:1'], K['e2:1']], [['e1:1', 3, 1], ['e1:1', 2]]);
  assert.equal(H.plan(G, { lock: { naps: { ...naps, 'a3:1': ['e1:1', 4, 1] } } }).nap['a3:1'].id, 'L901_N02', 'before the place the branch leaves: not that LCP\u2019s');
  const D = H.draw(G, ['sld', 'detailed'], m); assert.deepEqual(C.problems(D), []); const J = joins(D); assert.ok(J.includes('F7-F7') && J.includes('F8-F8'), J.join(' ')); assert.equal(B.splices.find((x) => x.id === 'a5').w.branch, 2, 'two splices where the branch leaves');
});
test('a branch with two cables of its own under its boxes: one row, its name once, clear of the boxes', () => {
  /* two of its boxes have a cable of their own under them (since beta 7.74 the row is not cut between them, so no letter) */
  const G = { pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP], ['e3', 240, 360, LN], ['e4', 300, 300, NP], ['e5', 180, 360, NP]], runs: [run('r5', 5, ['a5', 'e1', 'e2', 'e4']), run('r6', 6, ['e1', 'e5']), run('r7', 7, ['e2', 'e3'])] };
  const D = H.draw(G, ['sld']); assert.deepEqual(C.problems(D), []); assert.equal(D.sheets.flatMap(H.texts).join(' ').split('SUB-FEEDER 1 BRANCH 1_12F').length - 1, 1, 'its name once'); assert.equal(D.sheets.flatMap(H.texts).filter((w) => /^[A-Z]$/.test(w)).length, 0, 'no letter');
});
test('many feeds onto a branch, and an output onto a cable drawn elsewhere: no line through a splitter, every cable drawn and named', () => {
  /* a branch from A2 (L901) that leads to four LCPs, drawn on a row of its own; then a branch drawn over its leg, with a NAP on a cable of its own from its LCP */
  const G = { no: ['r2', 'r4'], pts: [['e1', 180, 120, LN], ['e2', 240, 120, LN], ['e3', 300, 120, LN], ['e4', 360, 120, LN], ['e5', 180, 60, NP], ['e6', 120, 30, NP]], runs: [run('r2b', 2, ['f2', 'a1', 'a2', 'a3']), run('r5', 5, ['a2', 'e1', 'e2', 'e3', 'e4']), run('r6', 6, ['e1', 'e5', 'e6'])], box: (id) => (id === 'a5' ? { nap: false, nap2: false, boq: {} } : ['a6', 'a7', 'd1', 'd2'].includes(id) ? { nap: false, boq: {} } : null) };
  const D = H.draw(G, ['detailed']); assert.deepEqual(H.bad(D.B), []); assert.deepEqual(C.problems(D), []); assert.deepEqual(D.B.lcps.map((l) => l.id).slice(0, 5), ['L901', 'L902', 'L903', 'L904', 'L905']);
  /* left of its name: the fibers with light on the branch's first span, no other (F1, F2 of L902's own NAPs start farther on) */
  /* (its name on two lines since Beta 7.76) */ const s1 = D.sheets.find((s) => H.near(s, 'BRANCH 1_12F').length), m = H.near(s1, 'BRANCH 1_12F')[0], by = s1.prims.filter((p) => p.k === 'tx' && /^F[0-9-]+$/.test(p.s) && p.p[0] < m[0] && p.p[0] > m[0] - 14 && p.p[1] < m[1] && p.p[1] > m[1] - 25); assert.deepEqual(by.map((p) => p.s + (p.lay === 'FIBER_USED' ? '*' : '')), ['F1-2', 'F3*', 'F4*', 'F5*', 'F6*', 'F7-12']);
  /* every splitter (three corners) with every lit line: none goes through it */
  D.sheets.forEach((s, i) => { const W = s.prims.filter((p) => p.k === 'pl' && p.pts.length === 3 && p.lay === 'SPLITTER').map((p) => p.pts), V = s.prims.filter((p) => p.k === 'pl' && p.lay === 'FIBER_USED').flatMap((p) => p.pts.slice(1).map((q, n) => [p.pts[n], q])).filter(([a, b]) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) > 1); assert.ok(!W.length || V.length);
    W.forEach((t) => { const x = t.map((q) => q[0]), y = t.map((q) => q[1]), x0 = Math.min(...x) + 0.2, x1 = Math.max(...x) - 0.05, ym = (Math.min(...y) + Math.max(...y)) / 2; V.forEach(([a, b]) => assert.ok(!(a[0] > x0 && a[0] < x1 && Math.min(a[1], b[1]) < ym && Math.max(a[1], b[1]) > ym), `sheet ${i + 1}: a line through a splitter at ${t}`)); }); });
  assert.ok(D.sheets.some((s) => s.prims.some((p) => p.k === 'pl' && p.pts.length === 3 && p.lay === 'SPLITTER')), 'splitters found'); const E = H.draw({ pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP], ['e5', 180, 360, NP]], runs: [run('r5', 5, ['a5', 'e1', 'e2']), run('r6', 6, ['e1', 'e5'])] }, ['detailed']); assert.deepEqual(C.problems(E), []);
  /* a cable from a box on the branch: the branch on a row of its own, that cable over it, its name and its NAP drawn */
  const se = E.sheets.find((s) => H.near(s, 'SUB-FEEDER 4_12F').length); assert.ok(se, 'the cable from the branch’s LCP is drawn'); const id = E.B.naps.find((z) => z.pole === 'e5').id; assert.ok(H.texts(se).includes(id), `${id} is drawn`);
  /* two branches from one box: the second one's name under the box with its fibers and its letter, its lines down to it */
  const F2 = H.draw({ no: ['r4'], pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP], ['e5', 180, 360, LN]], runs: [run('r5', 5, ['a5', 'e1', 'e2']), run('r6', 6, ['a5', 'e5'])] }, ['detailed']), Y = F2.sheets.flatMap(H.texts); assert.deepEqual(C.problems(F2), []); assert.ok(Y.some((w) => /^SUB-FEEDER 1 BRANCH 2_12F: F[0-9, -]+$/.test(w)), Y.filter((w) => /BRANCH 2/.test(w)).join('|')); /* (beta 7.77: its letter at its own fibers, not in words: odn-letters-and-leg-numbers-at-their-cable.test.cjs) */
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
