/* ODN session 10 (D18): Link like a planner proposes the cables by the owner's nine rules, not by the capture order. One made-up street (or two) and its poles for each rule.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
const L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs'), { rec, olt, road } = W;
const net = (recs, roads, more) => ({ records: recs, runs: [], spans: [], roads: roads || [], lines: [], areas: [], ...(more || {}) });
const spans = (R) => R.spans.map((s) => s.slice().sort().join('-')).sort(), has = (R, a, b) => spans(R).includes([a, b].sort().join('-'));
const NAP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };

test('1: the poles are joined in the order they stand on their road, not the order they were surveyed in', () => {
  /* a street with a bend; surveyed out and back: every other pole first */
  const at = [[20, 6], [60, 6], [100, 6], [140, 6], [154, 30], [154, 70], [154, 110]], ord = [0, 2, 4, 6, 5, 3, 1];
  const recs = [olt(-10, 8)].concat(ord.map((i) => rec(`p${i + 1}`, ...at[i]))), R = L.link(net(recs, [road([[-20, 0], [160, 0], [160, 130]], 'Demo Street')]), {});
  assert.deepEqual(R.runs.map((r) => [r.role, r.cores, r.path.map((id) => (/^np/.test(id) ? 'NEW' : id)).join(' ')]), [['feeder', 72, 'olt p1 p2 p3 p4 NEW p5 p6 p7']], 'a new pole at the bend'); /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026, photo 4: "the plan crosses ... within a property, it should not do it") */ assert.equal(R.away.length, 0); assert.ok(R.n.long <= 45, 'no jump over a pole');
  assert.equal(recs.every((r) => !r.closure), true, 'a proposal: the records are not touched');
});
test('1b: a pole at a street corner is on both streets: the cable goes over it, not past it', () => {
  /* p3 stands on the corner with a cross street, as near to it as to its own */
  const recs = [olt(-6, -10), ...[20, 60, 100, 140, 180].map((y, i) => rec(`p${i + 1}`, -5, y))], roads = [road([[0, -20], [0, 105], [0, 220]], 'Demo Street'), road([[-90, 105], [0, 105], [90, 105]], 'Demo Cross')], R = L.link(net(recs, roads), {});
  assert.deepEqual(R.runs.map((r) => r.path.join(' ')), ['olt p1 p2 p3 p4 p5']); assert.equal(R.n.long <= 41, true);
});
test('1c: round a corner by the poles of its streets, not over the lots', () => {
  /* the NAP's street leaves the first one at x = 100; the straight way from p2 to it is over the lot, p3 stands at the corner */
  const recs = [olt(-10, 6), rec('p1', 0, -5), rec('p2', 43, -5), rec('p3', 88, -5), rec('q1', 95, 57), rec('q2', 95, 97, NAP)], roads = [road([[-20, 0], [100, 0], [180, 0]], 'Demo Street'), road([[100, 0], [100, 60], [100, 160]], 'Demo Side')], R = L.link(net(recs, roads), {});
  const F = R.runs.flatMap((r) => r.path); assert.ok(F.includes('p3') && F.includes('q1'), F.join(' ')); assert.equal(R.away.length, 0);
});
test('2: a road is crossed only where needed, by the shortest crossing', () => {
  /* poles on the south side of a wide road; one NAP on the north side, across from p3 (18 m), p2 and p4 farther */
  const recs = [olt(-10, -9)].concat([1, 2, 3, 4, 5].map((i) => rec(`p${i}`, i * 40 - 20, -9)), [rec('n3', 102, 9, NAP), rec('p6', 220, -9, NAP)]), R = L.link(net(recs, [road([[-20, 0], [120, 0], [260, 0]], 'Demo Highway', 'primary')]), {});
  assert.equal(R.n.cross, 1, 'one crossing'); assert.ok(has(R, 'p3', 'n3'), 'at the pole across from it'); assert.ok(has(R, 'p4', 'p5') && has(R, 'p5', 'p6'), 'and the rest stays on its side');
  /* two NAPs on the north side: crossed once, then along that side */
  const two = L.link(net(recs.concat([rec('n4', 140, 9, NAP)]), [road([[-20, 0], [120, 0], [260, 0]], 'Demo Highway', 'primary')]), {}); assert.equal(two.n.cross, 1); assert.ok(has(two, 'n3', 'n4'));
  /* a side street's mouth on the way is no crossing */
  const mouth = L.link(net([olt(-10, 6)].concat([20, 60, 100].map((x, i) => rec(`p${i + 1}`, x, 6))), [road([[-20, 0], [40, 0], [140, 0]], 'Demo Street'), road([[40, 0], [40, 90]], 'Demo Lane')]), {}); assert.equal(mouth.n.cross, 0); assert.deepEqual(mouth.runs[0].path, ['olt', 'p1', 'p2', 'p3']);
});
test('3: no span over the longest span; another setting reaches farther', () => {
  const recs = [olt(-10, 6), rec('p1', 20, 6), rec('p2', 60, 6), rec('p3', 290, 6), rec('p4', 330, 6)], I = net(recs, [road([[-20, 0], [400, 0]], 'Demo Street')]);
  /* (changed on purpose in beta 7.82, the owner: "if no poles, then put propose new poles on the path": where the road goes on, new poles are proposed on it; poles: false, none are, as before) */
  const N = L.link(I, { maxSpan: 200 }); assert.deepEqual(N.away, []); assert.ok(N.n.long <= 200); assert.ok(N.poles.length >= 1 && N.poles.length <= 5, `${N.poles.length} new poles over 230 m`); const R = L.link(I, { maxSpan: 200, poles: false }); assert.deepEqual(R.runs.map((r) => r.path.join(' ')), ['olt p1 p2']); assert.deepEqual(R.away.map((x) => x.id), ['p3', 'p4']); assert.match(R.away[0].why, /200 m/);
  const far = L.link(I, { maxSpan: 240, poles: false }); assert.equal(far.away.length, 0); assert.equal(far.n.long, 230);
  const lone = L.link(net(recs.slice(0, 3).concat([rec('p9', 900, 900)]), I.roads), {}); assert.deepEqual(lone.away, [{ id: 'p9', why: 'no road or path of the map leads to it from the OLT' }]);
});
test('3b: a long span only where no pole stands on the way', () => {
  /* the straight way over an empty lot is one 150 m span; along the street it is 4 of 40 m */
  const recs = [olt(-10, 6), rec('p1', 20, 6), rec('p2', 60, 6), rec('p3', 100, 6), rec('p4', 134, 40), rec('p5', 134, 80), rec('p6', 60, 100, NAP), rec('p7', 100, 100)], roads = [road([[-20, 0], [140, 0], [140, 106], [40, 106]], 'Demo Loop')];
  const R = L.link(net(recs, roads), {}); assert.ok(R.n.long <= 80, `the longest is ${R.n.long} m`); assert.equal(R.away.length, 0);
});
test('4: existing pole lines and cables first', () => {
  /* two ways round a block to the NAP: the south one 20 m shorter; the north one has its spans already */
  const S = [1, 2, 3].map((i) => rec(`s${i}`, i * 40, -30)), T = [1, 2, 3].map((i) => rec(`t${i}`, i * 40, 45)), recs = [olt(0, 0), rec('a', 10, 5), ...S, ...T, rec('z', 160, 5, NAP)];
  const free = L.link(net(recs), {}), old = L.link(net(recs, [], { spans: [['a', 't1'], ['t1', 't2'], ['t2', 't3'], ['t3', 'z']] }), {});
  assert.ok(free.runs[0].path.concat(free.runs.flatMap((r) => r.path)).includes('s2'), 'the shorter way when nothing is there'); const P = old.runs.flatMap((r) => r.path); assert.ok(P.includes('t2') && !P.includes('s2'), 'the pole line that is there');
  /* a cable that is there: the new one starts on it, nothing is laid twice */
  const run = L.link(net(recs, [], { runs: [{ fid: 'r1', n: 1, size: 72, ex: false, cid: '', path: ['olt', 'a', 's1', 's2', 's3'] }] }), {}); assert.deepEqual(run.runs.map((r) => r.path.join(' ')), ['s3 z']);
});
test('5 and 6: one shared feeder as far as the NAPs lie beyond it, and each NAP to it by the shortest way along the poles', () => {
  const I = W.nap(W.town({ nx: 4, ny: 2 }), ['s1_3', 's1_5', 's2_3', 's2_5', 's3_3']), R = L.link(I, {}), F = R.runs.filter((r) => r.role === 'feeder'), G = R.runs.filter((r) => r.role === 'leg');
  assert.equal(F.length, 1, 'one feeder'); assert.equal(F[0].path[0], 'olt'); assert.ok(F[0].path.every((id) => id === 'olt' || /^m/.test(id)), 'along the main street'); const X = (id) => W.pole(I, id).x;
  assert.ok(X(F[0].path[F[0].path.length - 1]) < 3 * 160, 'no farther than the last street with a NAP'); assert.equal(G.length, 3, 'a sub-feeder for each street'); G.forEach((g) => { assert.ok(F[0].path.includes(g.path[0]), 'each from the feeder'); assert.equal(g.cores, 12); });
  assert.equal(R.away.length, 0); assert.ok(R.loose > 0, 'the poles on no way to a NAP are left'); assert.equal(R.n.cross <= 3, true);
});
test('7: an LCP\'s N01 to N04 are on one cable, in order', () => {
  const D = L.design(W.nap(W.town({ nx: 2, ny: 2 }), ['s1_1', 's1_3', 's1_5', 's1_7']), {}), l = D.T.lcps[0]; assert.equal(D.T.lcps.length, 1); const c = D.T.cables.find((x) => x.fid === l.fid);
  const at = l.naps.map((k) => D.T.naps.find((z) => z.key === k)).map((z) => [z.n, c.ids.indexOf(z.pole)]); assert.deepEqual(at.map((x) => x[0]), [1, 2, 3, 4]); assert.ok(at.every((x, i) => x[1] >= 0 && (!i || x[1] > at[i - 1][1])), JSON.stringify(at));
});
test('8: the reference\'s survey path where it has one', () => {
  /* the road goes round; the survey walked the lane behind (no road there) */
  const lane = [[30, 60], [70, 60], [110, 60], [150, 60]].map(([x, y], i) => rec(`l${i + 1}`, x, y)), st = [[20, 6], [60, 6], [100, 6], [140, 6], [174, 30]].map(([x, y], i) => rec(`r${i + 1}`, x, y)), recs = [olt(-10, 20), ...st, ...lane, rec('z', 174, 70, NAP)], roads = [road([[-20, 0], [180, 0], [180, 120]], 'Demo Street')];
  const by = L.link(net(recs, roads), {}).runs.flatMap((r) => r.path), sv = L.link(net(recs, roads, { lines: [[[-10, 20], [30, 61], [90, 59], [150, 61], [174, 70]].map(([x, y]) => W.ll(x, y))] }), {});
  assert.ok(by.includes('r3') && !by.includes('l2'), 'by the road without it'); const P = sv.runs.flatMap((r) => r.path); assert.ok(P.includes('l2') && P.includes('l3') && !P.includes('r3'), 'along the survey path with it'); assert.ok(sv.n.survey >= 4);
});
test('9: a proposal: what it cannot reach is listed, a pole left out is not used, and no road pack is said', () => {
  const recs = [olt(-10, 6), rec('p1', 20, 6), rec('p2', 60, 6), rec('p3', 100, 6), rec('p4', 140, 6)], I = net(recs, [road([[-20, 0], [200, 0]], 'Demo Street')]), was = JSON.stringify(I);
  const R = L.link(I, { out: { p2: 1 } }); assert.equal(R.runs.flatMap((r) => r.path).includes('p2'), false); /* (beta 7.86, the owner, 30 Dec 2026: a new pole in a span over 75 m; these two stand 80 m apart) */ const q = R.runs.flatMap((r) => r.path), i = q.indexOf('p1'); assert.equal(q[i + 2], 'p3'); assert.ok(R.poles.some((p) => p.id === q[i + 1]), 'a new pole between them'); assert.equal(JSON.stringify(I), was, 'nothing written');
  assert.match(L.link(net(recs), {}).notes.join(), /No roads found for this place .*nearest poles/); assert.match(L.link(net(recs.slice(1)), {}).why, /Put the OLT site first/);
});
test('CORE and ACCESS keep the capture order: core.js autoLinks as it was, and no word of the planner there', () => {
  const src = require('fs').readFileSync(path.join(__dirname, '../../app/core.js'), 'utf8'), i = src.indexOf('autoLinks'); assert.ok(i > 0); assert.equal(/GeOdnLink/.test(src), false);
  const app = require('fs').readFileSync(path.join(__dirname, '../../app/app.js'), 'utf8'); assert.match(app, /function captureCables\(sp\)[\s\S]{0,200}C\.autoLinks\(/); assert.match(app, /async function odlStart\(how\) \{\s*if \(!S\.project \|\| !isOdn\(\)/); assert.ok(O.SAY);
});
