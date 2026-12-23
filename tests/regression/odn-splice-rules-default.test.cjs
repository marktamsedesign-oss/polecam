/* Regression: an ODN's fibers are given by the company's Version 2 rules (D7, D8): the ODF's fibers in twelves per leg, F2 to F6 to its LCPs, the 1:4's outputs 1, 2, 3 to N02,
   N03, N04 on F1, F2, F3, output 4 to the N01's own 1:16; a leg's first LCP feeds its N03 and N04 on F2 and F3 of its second cable.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's Version 2 fiber rules (ODN splicing, session 7).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs');

test('L901 on F2 (port 2), L902 on F3 (port 3), L906 on its leg\'s F2: the feeder\'s F14, port 14', () => {
  const B = H.plan(); assert.deepEqual(B.legs.map((g) => [g.no, g.name, g.f0, g.lcps.map((l) => l.id)]), [[1, 'SUB-FEEDER 1', 0, ['L901', 'L902']], [2, 'SUB-FEEDER 2', 12, ['L906']]]);
  assert.deepEqual(B.lcps.map((l) => [l.id, l.f, l.feed.port, l.feed.path.map((p) => p.fid + ' F' + p.f).join(' > ')]), [['L901', 2, 2, 'r1 F2 > r2 F2'], ['L902', 3, 3, 'r1 F3 > r2 F3'], ['L906', 2, 14, 'r1 F14 > r3 F2']]);
  assert.deepEqual(B.joints.map((j) => [j.name, j.pairs]), [['CL-01', [[2, 2], [3, 3]]], ['CL-02', [[14, 2]]]], 'only what feeds an LCP is spliced');
});
test('outputs 1, 2, 3 on F1, F2, F3; output 4 its own 1:16; the first LCP\'s N03 and N04 on its second cable; no NAP: capped', () => {
  const B = H.plan(); assert.equal(H.outs(B, 'a2:1'), 'N02 F1 r2, N03 F2 r4, N04 F3 r4, N01'); assert.equal(H.outs(B, 'a5:1'), 'N02 F1 r2, N03 F2 r2, cap, N01'); assert.equal(H.outs(B, 'b2:1'), 'N02 F1 r3, cap, cap, N01'); assert.deepEqual(H.bad(B), [], 'F1 used again after L902: no two lights');
  assert.ok(B.naps.every((z) => z.from.length === 1)); assert.deepEqual(B.counts, { lcps: 3, nap16: 9, nap8: 0, lines: 144 });
});
test('five LCPs on a leg: F2 to F6, L901 to L905, F7 to F12 spare; the ninth leg starts at port 97', () => {
  const g = require('./_odnbig.cjs').net(), B = H.X.plan({ records: g.records, runs: g.runs }, g.meta, {}), G = B.legs[0]; assert.deepEqual(G.lcps.map((l) => [l.id, l.f]), [['L901', 2], ['L902', 3], ['L903', 4], ['L904', 5], ['L905', 6]]);
  assert.ok([7, 8, 9, 10, 11, 12].every((f) => !(B.cab[G.fid].used[f] || []).length)); assert.equal(B.legs[8].f0, 96); assert.deepEqual(B.legs[8].lcps[0].feed.port, 98); assert.deepEqual(H.bad(B), []);
  const l = B.lcps.find((x) => x.id === 'L917'); assert.equal(l.hold, 'closure'); assert.deepEqual([1, 2, 3, 4].map((n) => B.nap[l.outs[n].to].id + ' F' + l.outs[n].f), ['L917_N02 F1', 'L917_N03 F2', 'L917_N04 F3', 'L917_N01 F7'], 'an LCP in a closure before its N01: the N01 on the first spare fiber');
});
test('what it counts: a splice at each closure pair, feed, output and NAP; twelve terminations per leg; the FTP\'s rows', () => {
  const r = H.run(), n = Object.fromEntries(r.boq.splices.map((x) => [x.enc, x.n])); assert.deepEqual(n, { f2: 2, f4: 1, a2: 5, a3: 1, d1: 1, d2: 1, a5: 4, a6: 1, a7: 1, b2: 3, b3: 1 }); assert.deepEqual(r.boq.terminations, [{ at: 'odf', n: 24 }]);
  assert.equal(r.ftp.length, 24); assert.deepEqual([2, 3, 4, 14].map((p) => { const q = r.ftp[p - 1]; return [q.port, q.fiber, q.far, q.state]; }), [[2, 2, 'L901 (1:4) · DP-A2 · SUB-FEEDER 1 F2', 'PLANNED'], [3, 3, 'L902 (1:4) · DP-A5 · SUB-FEEDER 1 F3', 'PLANNED'], [4, 4, '', 'SPARE'], [14, 14, 'L906 (1:4) · DP-B2 · SUB-FEEDER 2 F2', 'PLANNED']]);
});
