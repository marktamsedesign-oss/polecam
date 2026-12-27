/* What the owner asked (27 Dec 2026): "Feeder will always be the main trunk of the desing and the subfeeder is the branches while the fruits will be the LCP and its NAP. main trunk will be single as much as possible and only
   offer a secondary main feeder if needed. Subfeeder will be maximize as long as NAPs are along its way. make the plan more cleanly." And the owner's choice: the second main feeder is offered when the fibers run out, and
   also for the other side of the OLT; it is never put by itself. Before: a second cable beside a sub-feeder, and sub-feeders side by side along one road. Made-up towns.
   Found: 2026-12-27. Fixed in: Beta 7.82 / 2.45.84.
   The rule: one feeder from the OLT; every other cable is a sub-feeder that leaves it, or a branch of one; no second cable; where a sub-feeder's NAPs lie along its way they are on it; no LCP or NAP on the feeder; the
   network's reader and the splicing read it the same way, with nothing to fix. A second main feeder: said, and put only when asked for.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../../vendor/odn/link.js'), X = require('../../vendor/odn/spl.js'), O = require('../../vendor/odn/odn.js'), W = require('./_odntown.cjs');
/** What every design keeps; gives the metres laid, and of them those beside another cable. */
function check(D, ver, say) {
  const T = D.T, by = new Map(D.P.records.map((r) => [r.id, r])), C = new Map(T.cables.map((c) => [c.fid, c])), nF = D.runs.filter((r) => r.role === 'feeder').length;
  assert.deepEqual(T.notes.map((n) => n.t), [], `${say}: nothing to look at`); assert.ok(D.runs.every((r) => ['feeder', 'leg', 'branch'].includes(r.role)), `${say}: ${D.runs.map((r) => r.role)}`); assert.equal(T.cables.filter((c) => c.second).length, 0, `${say}: no second cable`);
  T.cables.forEach((c) => { if (c.role === 'feeder') return; const u = C.get(c.up); assert.ok(u, `${say}: ${c.name} leaves a cable`); assert.ok(u.ids.includes(c.ids[0]), `${say}: ${c.name} from ${u.name}`); assert.match(c.name, u.role === 'feeder' ? /^SUB-FEEDER \d+$/ : /^SUB-FEEDER \d+ BRANCH \d+$/); }); T.naps.forEach((z) => { assert.ok(z.lcp, `${say}: ${z.id}`); assert.notEqual(C.get(z.fid).role, 'feeder', `${say}: ${z.id} on the feeder`); }); T.lcps.forEach((l) => assert.notEqual(C.get(l.fid).role, 'feeder', `${say}: ${l.id}`));
  const B = X.plan(D.P, { odn: { ver, nap: 16 } }, {}); assert.deepEqual(B.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), [], `${say}: splices by the rules`); const on = {}; let m = 0, two = 0; D.runs.forEach((r) => r.path.slice(1).forEach((id, i) => { const k = [r.path[i], id].sort().join(), d = O.dist(by.get(r.path[i]), by.get(id)); m += d; if (on[k]) two += d; on[k] = 1; })); return { feeders: nF, m, two };
}
test('one street of twelve NAPs off the main road: the feeder to the corner, one sub-feeder with all of them', () => {
  const I = W.nap(W.town({ nx: 2, ny: 4 }), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `s1_${n}`)), D = L.design(I, {}), T = D.T, r = check(D, 2, 'one street'); assert.equal(r.feeders, 1); assert.equal(r.two, 0, 'one cable along the street'); assert.deepEqual(T.cables.map((c) => c.name), ['FEEDER 1', 'SUB-FEEDER 1']); assert.deepEqual(T.lcps.map((l) => [l.id, l.naps.length]), [['L901', 4], ['L902', 4], ['L903', 4]]); assert.equal(D.two, null);
});
test('NAPs along the main road too: the sub-feeder takes those along its way, the side streets are its branches', () => {
  const D = L.design(W.nap(W.town({ nx: 3, ny: 1 }), ['m2', 'm6', 'm9', 's1_1', 's2_1', 's3_2']), {}), r = check(D, 2, 'along the road'); assert.equal(r.feeders, 1); assert.equal(r.two, 0); assert.equal(D.T.legs.length, 1, 'one sub-feeder'); assert.deepEqual(D.T.cables.map((c) => c.name), ['FEEDER 1', 'SUB-FEEDER 1', 'SUB-FEEDER 1 BRANCH 1', 'SUB-FEEDER 1 BRANCH 2']);
});
/** A town on both sides of its OLT: two streets each way, each with three LCPs' worth of NAPs. */
const both = () => { const I = W.town({ nx: 2, ny: 3 }); I.records.push(...I.records.filter((r) => r.element === 'Pole').map((r) => W.rec(`w${r.id}`, -60 - r.x, r.y))); const col = (x) => W.road(Array.from({ length: 13 }, (_, i) => [x, i * 40]), `Demo West ${x}`); I.roads.push(W.road([[0, 0], [-20, 0], [-60, 0], [-220, 0], [-380, 0]], 'Demo Main Street', 'secondary'), col(-220), col(-380)); return W.nap(I, I.records.filter((r) => /^w?s\d_\d+$/.test(r.id)).map((r) => r.id)); };
test('NAPs on both sides of the OLT: one main feeder, and a second one offered; asked for, each side has its own', () => {
  const D = L.design(both(), {}), r = check(D, 2, 'both sides'); assert.equal(r.feeders, 1, 'never by itself'); assert.equal(D.two && D.two.why, 'side'); assert.ok(D.two.legs >= 1); assert.deepEqual(D.away, []);
  const E = L.design(both(), { feeders: 2 }), q = check(E, 2, 'both sides, two feeders'); assert.equal(q.feeders, 2); assert.equal(E.two, null, 'nothing more to offer'); const F = E.runs.filter((x) => x.role === 'feeder').map((x) => new Set(x.path.slice(2))); assert.equal([...F[0]].filter((id) => F[1].has(id)).length, 0, 'one on each side'); assert.ok(q.two <= r.two, `less beside another cable: ${Math.round(q.two)} m, ${Math.round(r.two)} m`);
});
test('40 made-up towns, both versions: one feeder, no second cable, little cable beside another, nothing to fix', () => {
  for (const ver of [2, 1]) { let s = 5, m = 0, two = 0, naps = 0, lcps = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 5), ny: 1 + Math.floor(rnd() * 4) }), K = I.records.filter((r) => r.element === 'Pole' && rnd() < 0.3).map((r) => r.id); if (!K.length) continue; const D = L.design(W.nap(I, K), { meta: { odn: { ver, nap: 16 } } }), r = check(D, ver, `Version ${ver} town ${i}`); assert.equal(r.feeders, 1); m += r.m; two += r.two; naps += K.length; lcps += D.T.lcps.length; } assert.ok(two / m < (ver === 1 ? 0.16 : 0.08), `Version ${ver}: ${Math.round(two)} of ${Math.round(m)} m beside another`); assert.ok(lcps < naps * (ver === 1 ? 0.62 : 0.4), `Version ${ver}: ${lcps} LCPs for ${naps} NAPs`); }
});
