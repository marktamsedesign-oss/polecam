/* ODN session 10 (D19), scenario 1: the user puts the NAPs, Auto design groups them (up to 4 per LCP, no more than 500 m and 100 m allowed along the cable), puts the LCPs and the legs,
   and what the design makes numbers and splices with nothing to fix. What was put by hand stays. A made-up town.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../../vendor/odn/link.js'), O = require('../../vendor/odn/odn.js'), X = require('../../vendor/odn/spl.js'), W = require('./_odntown.cjs');
/* the promises every design keeps */
function check(D, o) {
  o = o || {}; const T = D.T, by = new Map(D.P.records.map((r) => [r.id, r])), cab = new Map(T.cables.map((c) => [c.fid, c])), nap = new Map(T.naps.map((z) => [z.key, z]));
  assert.deepEqual(T.notes.map((x) => x.t), o.notes || [], 'nothing to look at in the network'); assert.ok(D.n.long <= (o.span || 200));
  T.lcps.forEach((l) => { const c = cab.get(l.fid), at = (z) => { let s = 0, k = cab.get(z.fid), i = k.ids.indexOf(z.pole); for (;;) { for (; i > 0 && !(k.fid === c.fid && k.ids[i] === l.pole); i--) s += O.dist(by.get(k.ids[i - 1]), by.get(k.ids[i])); if (k.fid === c.fid) return s; i = cab.get(k.up).ids.indexOf(k.ids[0]); k = cab.get(k.up); } };
    assert.ok(l.naps.length >= 1 && l.naps.length <= 4, `${l.id}: ${l.naps.length} NAPs`); const m = l.naps.map((k) => at(nap.get(k))); assert.ok(m.every((v) => v <= 601), `${l.id}: ${m.map(Math.round)}`); assert.ok(l.f >= 2 && l.f <= 6, `${l.id} on F${l.f}`); });
  T.legs.forEach((g) => assert.ok(g.lcps.length <= 5)); assert.equal(T.naps.filter((z) => !z.lcp).length, 0, 'every NAP has its LCP before it');
  const B = X.plan(D.P, { odn: { ver: 2 } }, {}); assert.deepEqual(B.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), [], 'and splices by the rules'); return T;
}
test('one street, four NAPs: one LCP in its N01\'s box, one sub-feeder, one closure on the feeder', () => {
  const I = W.nap(W.town({ nx: 2, ny: 2 }), ['s1_1', 's1_3', 's1_5', 's1_7']), was = JSON.stringify(I), D = L.design(I, {}), T = check(D); assert.equal(JSON.stringify(I), was, 'a proposal: nothing written');
  assert.deepEqual(T.lcps.map((l) => [l.id, l.pole, l.hold, l.naps.length]), [['L901', 's1_1', 'nap', 4]]); assert.deepEqual(D.boxes.map((b) => [b.id, b.nap, b.lcp, b.clo]).sort(), [['m4', 0, 0, 1], ['s1_1', 0, 1, 0]].sort());
  assert.deepEqual(D.runs.map((r) => [r.role, r.cores]), [['feeder', 72], ['leg', 12]]);
});
test('eight NAPs on one long street: two LCPs on one sub-feeder; the first one\'s N03 and N04 on a second cable, F3 has the next LCP\'s light', () => {
  const D = L.design(W.nap(W.town({ nx: 1, ny: 6 }), [1, 3, 5, 7, 9, 11, 13, 15].map((n) => `s1_${n}`)), {}), T = check(D); assert.deepEqual(T.lcps.map((l) => [l.id, l.f, l.naps.length]), [['L901', 2, 4], ['L902', 3, 4]]); assert.equal(T.legs.length, 1); assert.ok(T.lcps[0].second, 'its second cable');
  const second = T.lcps[0].second, on = T.naps.filter((z) => z.fid === second); assert.deepEqual(on.map((z) => [z.lcp === T.lcps[0].key, z.n]), [[true, 3], [true, 4]]);
});
test('a branch with two NAPs right after a leg\'s first LCP is its second cable (N03 and N04)', () => {
  /* a street with three poles off it at its second pole */
  const I = W.town({ nx: 1, ny: 5 }); [[195, 82], [235, 82], [275, 82]].forEach(([x, y], i) => I.records.push(W.rec(`b${i + 1}`, x, y))); I.roads.push(W.road([[160, 75], [290, 75]], 'Demo Lane')); W.nap(I, ['s1_1', 's1_4', 'b1', 'b3', 's1_8', 's1_10', 's1_12', 's1_14']);
  const T = check(L.design(I, {})), l = T.lcps[0], N = T.naps.filter((z) => z.lcp === l.key).sort((a, b) => a.n - b.n); assert.deepEqual(N.map((z) => z.pole), ['s1_1', 's1_4', 'b1', 'b3']); assert.equal(N[2].fid, l.second); assert.equal(N[3].fid, l.second);
});
test('500 m within one LCP, and up to 100 m more rather than an LCP for one NAP; past that another LCP', () => {
  const far = (n) => L.design(W.nap(W.town({ nx: 1, ny: 6 }), ['s1_1', 's1_8', `s1_${n}`]), {}); // (the poles stand 40 m apart)
  assert.equal(check(far(13)).lcps.length, 1, '480 m'); assert.equal(check(far(15)).lcps.length, 1, '560 m: one is not left alone'); assert.equal(check(far(17)).lcps.length, 2, '640 m');
  const two = check(L.design(W.nap(W.town({ nx: 1, ny: 6 }), ['s1_1', 's1_8', 's1_15', 's1_18']), {})); assert.deepEqual(two.lcps.map((l) => l.naps.length), [2, 2], 'two past 500 m: an LCP of their own');
});
test('six streets: each its own sub-feeder from one feeder, no more than five LCPs on one, numbered down the feeder', () => {
  const I = W.town({ nx: 6, ny: 3 }), T = check(L.design(W.nap(I, I.records.filter((r) => /^s\d_(2|4|6|8|10)$/.test(r.id)).map((r) => r.id)), {})); assert.equal(T.cables.filter((c) => c.role === 'feeder').length, 1); assert.equal(T.naps.length, 30); assert.equal(T.legs.length, 6); assert.deepEqual(T.legs.map((g) => T.lcps.find((l) => l.key === g.lcps[0]).id), ['L901', 'L906', 'L911', 'L916', 'L921', 'L926']);
});
test('more legs than a 72C carries: a bigger feeder; more than a 144C: said', () => { /* (beta 7.81: four NAPs to a street, where it was two or one: with the fewest LCPs the streets that had less share one) */
  const I = W.town({ nx: 9, ny: 2 }), D = L.design(W.nap(I, I.records.filter((r) => /^s\d_[1357]$/.test(r.id)).map((r) => r.id)), {}); check(D); assert.equal(D.runs[0].cores, 144);
  const J = W.town({ nx: 14, ny: 1 }), G = L.design(W.nap(J, J.records.filter((r) => /^s\d+_[1-4]$/.test(r.id)).map((r) => r.id)), {}); assert.ok(G.notes.some((t) => /legs need \d+ fibers: more than one 144C/.test(t)), JSON.stringify(G.notes));
});
test('hand changes kept: an LCP put by hand stays where it is and starts its group; a pole with two boxes gets its LCP in a closure before it', () => {
  const I = W.nap(W.town({ nx: 1, ny: 4 }), ['s1_1', 's1_3', 's1_5', 's1_7', 's1_9']), h = W.pole(I, 's1_5'); h.nap2 = true; h.boq.nap2Type = 'LCP 1x4'; const T = check(L.design(I, {}), { notes: [] }); assert.deepEqual(T.lcps.map((l) => [l.pole, l.naps.length]), [['s1_1', 2], ['s1_5', 3]]);
  const J = W.nap(W.town({ nx: 1, ny: 3 }), ['s1_3', 's1_5']), d = W.pole(J, 's1_3'); d.nap2 = true; d.boq.nap2Type = 'NAP 1x16'; const E = L.design(J, {}), l = check(E).lcps[0]; assert.equal(l.hold, 'closure'); assert.equal(l.pole, 's1_2'); assert.deepEqual(E.boxes.find((b) => b.id === 's1_2'), { id: 's1_2', nap: 0, lcp: 1, clo: 1 }); assert.equal(l.naps.length, 3);
});
test('designed again after more NAPs: what was there stays as it was, a new street gets its own sub-feeder off the feeder', () => {
  const I = W.nap(W.town({ nx: 3, ny: 2 }), ['s1_1', 's1_3', 's1_5']), A = L.design(I, {}), J = { ...I, records: A.P.records, runs: A.P.runs }; W.nap(J, ['s2_2', 's2_4']); const was = JSON.stringify([J.records, J.runs]), D = L.design(J, {}), T = check(D);
  assert.equal(JSON.stringify([J.records, J.runs]), was); assert.deepEqual(D.P.runs.slice(0, J.runs.length), J.runs, 'its cables'); assert.deepEqual(T.lcps.map((l) => l.pole).sort(), ['s1_1', 's2_2']); assert.equal(T.legs.length, 2);
  /* a branch off a 12C sub-feeder that is there: the new one comes from the feeder all the way, a 12C carries one leg */
  T.legs.forEach((g) => { const c = T.cables.find((x) => x.fid === g.fid), u = T.cables.find((x) => x.fid === c.up); assert.ok(u && u.cores >= 24, `${g.name} from ${u && u.name}`); });
});
