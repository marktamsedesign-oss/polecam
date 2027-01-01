/* What the owner asked (24 Dec 2026, with Version 1 references): "using this samples, can you create a sample that this app compatible?" and "i do not see any "Projects → ODN network →
   Auto design"". Auto design on a Version 1 project: sub-feeders (12C) of up to five LCPs, each LCP with its N01 and one N02, a branch off its sub-feeder where a street leaves it (never
   a leg of its own when the leg has a fiber free), and no second cable. A made-up town.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Changed on purpose in beta 7.75: the owner: "there is no 6C fiber right now. 12C light cable is the smallest as of now". A leg's cable is 12C; its ODF ports stay six.
   Changed on purpose in beta 7.82, the owner (27 Dec 2026): "it should use the road network", "if no poles, then put propose new poles on the path", one trunk with branches, "make the plan more cleanly": the corner with no
   pole gets a new one; no cable crosses from street to street where no road has poles (four LCPs where a cross street gave three).
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8 ... it should be 1:16 only": one 1:16 in Version 1 too (odn-v1-nap-is-one-1x16.test.cjs);
   this test's network is one set on two 1:8s, as they all were before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../../app/modules/odn/link.js'), X = require('../../app/modules/odn/spl.js'), W = require('./_odntown.cjs'), meta = { odn: { ver: 1, nap: 16, sp: 2 } }; /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too): this town on two 1:8s, as it was made; one 1:16 each: odn-v1-nap-is-one-1x16.test.cjs */
/** The promises every Version 1 design keeps. */
function check(D) {
  const T = D.T, cab = new Map(T.cables.map((c) => [c.fid, c])), nap = new Map(T.naps.map((z) => [z.key, z])); assert.equal(D.why || '', ''); assert.deepEqual(T.notes.map((n) => n.t), []); assert.ok(D.runs.every((r) => r.role === 'feeder' || r.cores === 12), 'every other cable 12C'); assert.equal(D.runs.some((r) => r.role === 'second'), false, 'no second cable on Version 1');
  T.legs.forEach((g) => assert.ok(g.lcps.length <= 5, `leg ${g.no}: ${g.lcps.length} LCPs`)); T.lcps.forEach((l) => { assert.ok(l.f >= 2 && l.f <= 6, `${l.id} F${l.f}`); assert.ok(l.naps.length >= 1 && l.naps.length <= 2, `${l.id}: ${l.naps.length} NAPs`); assert.equal(nap.get(l.naps[0]).pole, l.pole, `${l.id} in its N01's box`); }); assert.equal(T.naps.filter((z) => !z.lcp).length, 0);
  const B = X.plan(D.P, meta, {}); assert.deepEqual(B.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), [], 'and splices by the rules'); return { T, B, cab };
}
const go = (o, ids) => { const I = W.nap(W.town(o), ids), was = JSON.stringify(I), D = L.design(I, { meta }); assert.equal(JSON.stringify(I), was, 'a proposal: nothing written'); return { D, ...check(D) }; };

test('one street, four NAPs: two LCPs on one 12C sub-feeder, one closure on the feeder', () => {
  const { D, T } = go({ nx: 1, ny: 2 }, ['s1_1', 's1_3', 's1_5', 's1_7']); assert.deepEqual(D.runs.map((r) => [r.role, r.cores]), [['feeder', 72], ['leg', 12]]); assert.deepEqual(T.lcps.map((l) => [l.id, l.f, l.pole, l.naps.length]), [['L901', 2, 's1_1', 2], ['L902', 3, 's1_5', 2]]); assert.deepEqual(D.boxes.filter((b) => b.clo).map((b) => b.id), D.poles.map((p) => p.id), 'the closure on the new pole at the corner'); assert.equal(D.poles.length, 1);
});
test('NAPs on the main road and on its side streets: the streets are branches of the one sub-feeder, on its own fibers', () => {
  const { D, T } = go({ nx: 3, ny: 1 }, ['m2', 'm6', 'm9', 's1_1', 's2_1', 's3_2']); assert.equal(T.legs.length, 1); assert.deepEqual(D.runs.map((r) => r.role), ['feeder', 'leg', 'branch', 'branch']); assert.deepEqual(T.cables.map((c) => c.name), ['MAIN FEEDER 1', 'SUB-FEEDER 1', 'SUB-FEEDER 1 BRANCH 1', 'SUB-FEEDER 1 BRANCH 2']); assert.deepEqual(T.lcps.map((l) => l.f), [2, 3, 4, 5]);
});
test('three streets, ten NAPs: a leg each; an LCP left with its N01 alone is said', () => {
  const { T, B } = go({ nx: 3, ny: 2 }, ['s1_1', 's1_4', 's1_7', 's2_1', 's2_3', 's2_5', 's2_7', 's3_2', 's3_4', 's3_6']); assert.deepEqual(T.legs.map((g) => g.lcps.length), [2, 2, 2]); assert.deepEqual(T.lcps.map((l) => l.id.slice(1) - 900), [1, 2, 6, 7, 11, 12], 'five numbers a leg'); assert.equal(B.issues.filter((x) => x.k === 'cap').length, 2);
});
test('more than five LCPs on a road: another leg; no leg has more than five', () => {
  const { T } = go({ nx: 4, ny: 2 }, ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 's2_1', 's2_2', 's2_3']); assert.deepEqual(T.legs.map((g) => g.lcps.length), [3, 5]); assert.equal(T.naps.length, 15);
});
test('the same NAPs on Version 2: 12C sub-feeders and four NAPs an LCP, as before', () => {
  const D = L.design(W.nap(W.town({ nx: 1, ny: 2 }), ['s1_1', 's1_3', 's1_5', 's1_7']), {}); assert.deepEqual(D.runs.map((r) => [r.role, r.cores]), [['feeder', 72], ['leg', 12]]); assert.deepEqual(D.T.lcps.map((l) => l.naps.length), [4]);
});
