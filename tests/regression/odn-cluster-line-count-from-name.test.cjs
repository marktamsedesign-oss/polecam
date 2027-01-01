/* Regression: a cluster's lines come from its name's ending ("cluster1 - 40L"); areas: what overlaps, what a reference KMZ's polygons are.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D15): "From the cluster polygon's name, for example cluster1 - 40L. No warning when a NAP has more
   lines than allowed"; (D14): "boundaries must not overlap. Also taken from the reference KMZ".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on modules/odn/odn.js: names with and without a count; the lines added up; what two areas share, also of shapes with a dent, one inside the other, side by
   side; a shape crossing itself refused; the polygons taken and left, each with its reason. Every name and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const O = require('../../app/modules/odn/odn.js');
const m = 1 / 110574, k = 1 / (111320 * Math.cos(7 * Math.PI / 180)), at = (L) => L.map(([x, y]) => [7 + y * m, 125 + x * k]), sq = (x, y, w, h) => at([[x, y], [x + w, y], [x + w, y + (h || w)], [x, y + (h || w)]]), near = (a, b, t) => assert.ok(Math.abs(a - b) < (t || 0.01), `${a} is not ${b}`);

test('the line count: the name\'s ending, however it is typed; none: none', () => {
  for (const [n, v] of [['cluster1 - 40L', 40], ['cluster1-40L', 40], ['Cluster 12 - 120 l', 120], ['C3 \u2013 8L ', 8], ['cluster1', null], ['cluster 40L', null], ['cluster1 - 40', null], ['40L - cluster1', null], ['L901_N01', null], ['', null], [null, null]]) assert.equal(O.lineCount(n), v, String(n));
  assert.deepEqual(O.clusterLines([{ k: 'cluster', name: 'a - 40L' }, { k: 'cluster', name: 'b - 24L' }, { k: 'cluster', name: 'c' }, { k: 'nap', name: 'x - 9L' }]), { lines: 64, n: 2, none: 1 });
});
test('what two areas share, in square metres, and where', () => {
  near(O.shared(sq(0, 0, 10), sq(5, 5, 10)).m2, 25); const w = O.shared(sq(0, 0, 10), sq(5, 5, 10)).at; near(w[0], 7 + 7.5 * m, 1e-7); near(w[1], 125 + 7.5 * k, 1e-7);
  assert.equal(O.shared(sq(0, 0, 10), sq(10, 0, 10)).m2, 0, 'side by side'); assert.equal(O.shared(sq(0, 0, 10), sq(50, 0, 10)).m2, 0); near(O.shared(sq(0, 0, 30), sq(10, 10, 5)).m2, 25, 0.02); near(O.shared(sq(10, 10, 5), sq(0, 0, 30)).m2, 25, 0.02);
  const dent = at([[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]]); near(O.areaM2(dent), 500); assert.equal(O.shared(dent, sq(15, 15, 10)).m2, 0, 'in its dent: not in it'); near(O.shared(dent, sq(5, 5, 10)).m2, 75); near(O.shared(dent.slice().reverse(), sq(5, 5, 10)).m2, 75, 0.02);
  assert.equal(O.crossed(at([[0, 0], [10, 10], [10, 0], [0, 10]])), true); assert.equal(O.crossed(dent), false); assert.equal(O.within([7 + 5 * m, 125 + 5 * k], dent), true); assert.equal(O.within([7 + 20 * m, 125 + 20 * k], dent), false);
});
test('what is refused: an overlap of two boundaries (the largest named), a shape that crosses itself, two corners; a cluster may lie over anything', () => {
  const all = [{ id: 'a', k: 'nap', name: 'N1', pts: sq(0, 0, 10) }, { id: 'b', k: 'nap', name: 'N2', pts: sq(20, 0, 10) }, { id: 'c', k: 'cluster', name: 'c - 5L', pts: sq(0, 0, 40) }];
  const b = O.areaBad({ id: 'n', k: 'nap', pts: sq(8, 0, 20, 10) }, all); assert.equal(b.why, 'overlap'); assert.equal(b.other.id, 'b'); near(b.m2, 80, 0.05);
  assert.equal(O.areaBad({ id: 'n', k: 'nap', pts: sq(10, 0, 10) }, all), null, 'between them'); assert.equal(O.areaBad({ id: 'n', k: 'nap', pts: sq(9.95, 0, 10) }, all), null, 'a finger\'s width along the line they share'); assert.equal(O.areaBad({ id: 'a', k: 'nap', pts: sq(0, 0, 12) }, all), null, 'itself, changed');
  assert.equal(O.areaBad({ id: 'n', k: 'cluster', pts: sq(0, 0, 10) }, all), null); assert.equal(O.areaBad({ id: 'n', k: 'nap', pts: at([[50, 0], [60, 10], [60, 0], [50, 10]]) }, all).why, 'crossed'); assert.equal(O.areaBad({ id: 'n', k: 'cluster', pts: at([[0, 0], [5, 5]]) }, all).why, 'few');
});
test('from a reference KMZ: clusters, boundaries matched to their NAP however its ID is written, the rest left with its reason', () => {
  let i = 0; const g = (n, x, f) => ({ n, f: f || '', c: sq(x, 0, 10) }), R = O.areasFrom([g('cluster1 - 40L', 0), g('L901N1', 0), g('l901-n02', 20), g('NAP L977 N01', 40), g('corner lot', 60), g('area 7', 80, 'NAP BOUNDARY'), g('L901_N03', 24), g('L901_N01', 100)], [{ key: 'r1:2', id: 'L901_N01' }, { key: 'r2:1', id: 'L901_N02' }, { key: 'r3:1', id: 'L901_N03' }], [], () => `id${i++}`);
  assert.deepEqual(R.take.map((a) => [a.k, a.name, a.nap]), [['cluster', 'cluster1 - 40L', ''], ['nap', 'L901N1', 'r1:2'], ['nap', 'l901-n02', 'r2:1'], ['nap', 'NAP L977 N01', ''], ['nap', 'area 7', '']]); assert.equal(R.noNap, 2);
  assert.deepEqual(R.left.map((x) => x.name), ['corner lot', 'L901_N03', 'L901_N01']); assert.match(R.left[0].why, /not a cluster/); assert.match(R.left[1].why, /^overlaps the boundary l901-n02 by 60 m\u00b2$/); assert.match(R.left[2].why, /has a boundary already/);
  const again = O.areasFrom([g('cluster1 - 40L', 0)], [], R.take, () => 'x'); assert.deepEqual([again.take.length, again.left[0].why], [0, 'in the project already']);
});
