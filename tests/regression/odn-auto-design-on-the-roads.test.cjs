/* What the owner saw (27 Dec 2026): "auto design traverse on a non road part of the map, it should use the road network including the road that only walking can pass thru. Road will be an important part of this auto design.
   if no poles, then put propose new poles on the path". A design whose cable went over the houses, from pole to pole, where a road went round. And what the owner chose (27 Dec 2026): existing poles first: new ones only
   where there is no other way, or the way round is more than twice as long. A made-up town.
   Found: 2026-12-27. Fixed in: Beta 7.82 / 2.45.84.
   The rule: each span follows a road or a walking path of the map (its middle no farther from it than its two poles stand, 10 m more); where the road has no poles, new ones are proposed on it, 50 m apart at the most, beside the road;
   none are put where poles stand. A motorway's or a building's inside way is not followed. With no roads known (no signal): as before, from pole to pole.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs'), N = require('./_odn.cjs');
const c0 = N.at(0, 0), KX = Math.cos(c0.lat * Math.PI / 180) * 111320, xy = (la, lo) => [(lo - c0.lng || lo - c0.lon) * KX, (la - c0.lat) * 110574];
const seg = (p, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0; return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); };
/** The metres each metre of the cables stands from the nearest road: the farthest of each span (the way in from the OLT apart). */
function off(D, I) {
  const by = new Map(D.P.records.map((r) => [r.id, r])), R = I.roads.flatMap((r) => r.coords.slice(1).map((c, i) => [xy(...r.coords[i]), xy(...c)])), at = (p) => Math.min(...R.map(([a, b]) => seg(p, a, b))), out = [];
  D.runs.forEach((r) => r.path.slice(1).forEach((id, i) => { const a = by.get(r.path[i]), b = by.get(id); if (a.id === 'olt') return; const p = xy(+a.lat, +a.lon), q = xy(+b.lat, +b.lon); let m = 0; for (let t = 0; t <= 1.001; t += 0.05) m = Math.max(m, at([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])); out.push([`${a.id}-${b.id}`, m]); })); return out;
}
const far = (D, I) => off(D, I).filter(([, m]) => m > 20).map(([k, m]) => `${k} ${Math.round(m)} m`), fresh = (D) => D.poles || [];

test('a road round a block of houses: the cable follows it, though two poles across the block are nearer', () => {
  /* the main road, then a road up, across and down: the poles across the block stand 90 m apart, the way by the road is 230 m */
  const R = [W.olt(-20, 7), ...[20, 60, 100, 140].map((x, i) => W.rec(`m${i + 1}`, x, 7)), ...[40, 80, 120].map((y, i) => W.rec(`u${i + 1}`, 155, y)), W.rec('t1', 120, 127), W.rec('t2', 80, 127), W.rec('t3', 45, 127), W.rec('t4', 45, 95)];
  const I = { records: R, runs: [], spans: [], lines: [], areas: [], roads: [W.road([[-20, 0], [160, 0], [160, 134], [38, 134], [38, 88]], 'Demo Loop')] }; W.nap(I, ['t4']);
  const D = L.design(I, {}); assert.equal(D.T.naps.length, 1); assert.deepEqual(D.away, []); assert.deepEqual(far(D, I), [], 'nothing over the houses'); const P = D.runs.flatMap((r) => r.path); ['u2', 't1', 't3'].forEach((k) => assert.ok(P.includes(k), `by ${k}`)); assert.equal(fresh(D).length, 2, 'the poles there, and one at each of the two bends that a span would cut'); /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026, photo 4: "the plan crosses ... within a property, it should not do it") */
  const none = L.design({ ...I, roads: [] }, {}); assert.ok(none.runs.length, 'no roads known: still a design'); assert.deepEqual(fresh(none), [], 'and no pole of its own');
});
test('a path only walkers use is a way like another; a motorway, a corridor and what is not built are not', () => {
  const make = (hw) => { const R = [W.olt(-20, 7), ...[20, 60, 100].map((x, i) => W.rec(`m${i + 1}`, x, 7)), W.rec('p1', 104, 45), W.rec('p2', 104, 85), W.rec('p3', 104, 125)], I = { records: R, runs: [], spans: [], lines: [], areas: [], roads: [W.road([[-20, 0], [100, 0], [220, 0]], 'Demo Road'), W.road([[100, 0], [100, 130]], 'Demo Path', hw)] }; return W.nap(I, ['p3']); };
  for (const hw of ['footway', 'path', 'steps', 'pedestrian', 'track', 'service']) { const I = make(hw), D = L.design(I, {}); assert.deepEqual([D.away, far(D, I), fresh(D)], [[], [], []], hw); assert.ok(['p1', 'p2', 'p3'].every((k) => D.runs.some((r) => r.path.includes(k))), hw); }
  for (const hw of ['corridor', 'construction', 'proposed']) { const I = make(hw), D = L.design(I, {}); assert.ok(!D.runs.some((r) => r.path.includes('p1')) || D.notes.length, `${hw}: not taken for a road`); }
});
test('a road with no poles: new ones on it, 50 m apart at the most, beside the road; none where poles stand', () => {
  /* the street up from the main road has poles only from 170 m on */
  const R = [W.olt(-20, 7), ...[20, 60, 100].map((x, i) => W.rec(`m${i + 1}`, x, 7)), ...[175, 215].map((y, i) => W.rec(`s${i + 1}`, 114, y))], I = { records: R, runs: [], spans: [], lines: [], areas: [], roads: [W.road([[-20, 0], [120, 0], [240, 0]], 'Demo Road'), W.road([[120, 0], [120, 230]], 'Demo Street')] }; W.nap(I, ['s2']); const was = JSON.stringify(I);
  const D = L.design(I, {}), F = fresh(D); assert.equal(JSON.stringify(I), was, 'a proposal: nothing written'); assert.deepEqual(D.away, []); assert.ok(F.length >= 2 && F.length <= 4, `${F.length} new poles`); assert.ok(D.n.long <= 60, `the longest span ${D.n.long} m`); assert.deepEqual(far(D, I), []);
  const by = new Map(D.P.records.map((r) => [r.id, r])); F.forEach((p) => { const r = by.get(p.id), m = Math.min(...I.roads.flatMap((q) => q.coords.slice(1).map((c, i) => seg(xy(+p.lat, +p.lon), xy(...q.coords[i]), xy(...c))))); assert.ok(r && r.status === 'Proposed', 'a proposed pole'); assert.ok(m >= 2 && m <= 8, `beside the road, not on it: ${m.toFixed(1)} m`); R.forEach((q) => assert.ok(O.dist(p, q) > 10, `${p.id} beside ${q.id}`)); });
  assert.ok(D.runs.every((r) => r.path.every((id) => by.has(id))), 'every place of a cable is there');
  /* not wanted: said what cannot be reached */
  const no = L.design(I, { poles: false }); assert.deepEqual(fresh(no), []); assert.equal(no.away.length, 1); assert.match(no.away[0].why, /no pole within 120 m of it on a road or path from the OLT/);
});
test('the poles that are there first: a way round them up to twice as long is taken; one more than twice as long is not', () => {
  /* the short way (a street with no poles) and the way round, with poles */
  const make = (w, corners = true) => { const R = [W.olt(-20, 7), W.rec('m1', 20, 7)]; let n = 0; const put = (x, y) => R.push(W.rec(`r${++n}`, x, y)); for (let x = 60; x <= 40 + w; x += 40) put(x, 7); for (let y = 45; y <= 160; y += 40) put(40 + w + 6, y); for (let x = 40 + w; x > 60; x -= 40) put(x, 166); R.push(W.rec('z', 46, 175)); if (corners) R.push(W.rec('k1', 46 + w, 7), W.rec('k2', 46 + w, 166), W.rec('k3', 46, 166)); /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026, photo 4: "the plan crosses ... within a property, it should not do it"): the way round has poles at its bends */
    const I = { records: R, runs: [], spans: [], lines: [], areas: [], roads: [W.road([[-20, 0], [40, 0], [40 + w, 0], [40 + w, 160], [40, 160]], 'Demo Round'), W.road([[40, 0], [40, 160], [40, 180]], 'Demo Short')] }; return W.nap(I, ['z']); };
  const near = make(80), A = L.design(near, {}); assert.deepEqual(fresh(A), [], '320 m round for 160 m: by the poles that are there'); assert.ok(A.runs.some((r) => r.path.includes('r4'))); const wide = make(240), B = L.design(wide, {}); assert.ok(fresh(B).length >= 2, '640 m round for 160 m: new poles on the short street'); assert.deepEqual([far(A, near), far(B, wide)], [[], []]);
});
test('20 made-up towns: not a span over the houses; every NAP reached; new poles only beside the roads', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 20; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 4), ny: 1 + Math.floor(rnd() * 3) }), K = I.records.filter((r) => r.element === 'Pole' && rnd() < 0.35).map((r) => r.id); if (!K.length) continue; W.nap(I, K); I.records = I.records.filter((r) => r.nap || r.element === 'Site' || rnd() > 0.2); const D = L.design(I, {}); assert.deepEqual([D.away, far(D, I)], [[], []], `town ${i}`); assert.equal(D.T.naps.length, K.length); assert.ok(D.n.long <= 120); }
});
