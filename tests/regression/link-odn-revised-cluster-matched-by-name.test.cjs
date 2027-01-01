/* Regression test (data link 23; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: the planner sent a revised reference KMZ. A cluster whose line count changed on the
   same outline was "in the project already" (the old count stayed); one with a corner moved was added a second time, and its lines were counted twice.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule (GeOdn.areasFrom): a cluster is matched by its name before the line count (capitals and spaces do not matter), one to one; two in the project with that name: the one it lies over, else it
   is left, with why. What changed (name, count or outline) comes back as changed, with the old one's id: never as new, never left out silently. NAP boundaries are matched as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/link-odn-revised-cluster-matched-by-name.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs');
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => W.ll(a, b)), g = (n, c, f) => ({ n, f: f || 'AREAS', c: c.concat([c[0]]) });
let k = 0; const from = (polys, have, naps) => O.areasFrom(polys, naps || [], have, () => `n${++k}`), first = (polys) => from(polys, []).take, A = box(100, 30, 100, 280), MOVED = [A[0], A[1], W.ll(230, 330), A[3]];
const say = (R) => ({ take: R.take.map((a) => a.name), changed: R.changed.map((c) => [c.was.name, c.now.name, c.now.id === c.was.id, c.outline]), left: R.left.map((l) => l.name) });

test('the same name and corners: nothing; another line count on the same outline, or a corner moved: one changed; a new name: one new', () => {
  const have = first([g('cluster1 - 40L', A)]); assert.equal(have.length, 1); assert.deepEqual(say(from([g('cluster1 - 40L', A)], have)), { take: [], changed: [], left: ['cluster1 - 40L'] }); assert.match(from([g('cluster1 - 40L', A)], have).left[0].why, /in the project already/);
  assert.deepEqual(say(from([g('cluster1 - 60L', A)], have)), { take: [], changed: [['cluster1 - 40L', 'cluster1 - 60L', true, false]], left: [] });
  assert.deepEqual(say(from([g('cluster1 - 40L', MOVED)], have)), { take: [], changed: [['cluster1 - 40L', 'cluster1 - 40L', true, true]], left: [] }); assert.equal(from([g('cluster1 - 40L', MOVED)], have).changed[0].now.pts.length, 4);
  assert.deepEqual(say(from([g('Cluster 1 - 60L', MOVED)], have)).changed, [['cluster1 - 40L', 'Cluster 1 - 60L', true, true]], 'capitals and spaces do not matter');
  assert.deepEqual(say(from([g('cluster1 - 40L', A), g('cluster2 - 24L', box(300, 30, 80, 80))], have)), { take: ['cluster2 - 24L'], changed: [], left: ['cluster1 - 40L'] });
  assert.deepEqual(say(from([g('north side - 40L', A)], have)).changed, [['cluster1 - 40L', 'north side - 40L', true, false]], 'renamed on the same outline'); assert.deepEqual(say(from([g('cluster1 - 40L', A.slice(2).concat(A.slice(0, 2)).reverse())], have)).changed, [], 'the same corners from another one, the other way round');
});
test('two in the project with the name: the one it lies over; over neither: left, with why; each is matched once', () => {
  const B = box(400, 30, 100, 280), two = first([g('cluster1 - 40L', A), g('cluster1 - 32L', B)]); assert.equal(two.length, 2, 'a first take: both, as before');
  let R = from([g('cluster1 - 48L', box(410, 40, 100, 280))], two); assert.deepEqual(say(R).changed, [['cluster1 - 32L', 'cluster1 - 48L', true, true]]); assert.equal(R.changed[0].was.id, two[1].id);
  R = from([g('cluster1 - 48L', box(800, 30, 60, 60))], two); assert.deepEqual(say(R), { take: [], changed: [], left: ['cluster1 - 48L'] }); assert.match(R.left[0].why, /more than one cluster has this name/);
  R = from([g('cluster1 - 41L', box(105, 30, 100, 280)), g('cluster1 - 33L', box(405, 30, 100, 280))], two); assert.deepEqual(say(R).changed.map((c) => c[0]), ['cluster1 - 40L', 'cluster1 - 32L'], 'both, each its own');
  R = from([g('cluster1 - 40L', A), g('cluster1 - 32L', B), g('cluster1 - 10L', box(800, 30, 60, 60))], two); assert.deepEqual(say(R), { take: ['cluster1 - 10L'], changed: [], left: ['cluster1 - 40L', 'cluster1 - 32L'] }, 'a third of that name: new');
});
test('a shape that can not be a cluster is left; the NAP boundaries as before', () => {
  const have = first([g('cluster1 - 40L', A)]), R = from([g('cluster1 - 60L', [A[0], A[2], A[1], A[3]])], have); assert.deepEqual(say(R), { take: [], changed: [], left: ['cluster1 - 60L'] }); assert.match(R.left[0].why, /cross each other/);
  const naps = [{ key: 'a:1', id: 'L901_N01' }], nb = from([g('L901N1', box(120, 30, 60, 50))], [], naps).take; assert.equal(nb[0].nap, 'a:1'); assert.match(from([g('L901N1', box(120, 30, 60, 55))], nb, naps).left[0].why, /has a boundary already/); assert.equal(from([g('L901N1', box(120, 30, 60, 55))], nb, naps).changed.length, 0);
});
