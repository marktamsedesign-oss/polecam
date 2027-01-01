/* ODN session 10 (D19, D15), scenario 2: no NAPs yet. From each cluster's line count (its name's ending, "cluster1 - 40L") the NAPs it needs, on poles inside it, spread along the cable; then as
   scenario 1. A made-up town.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), X = require('../../app/modules/odn/spl.js'), W = require('./_odntown.cjs');
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => W.ll(x, y)), cluster = (id, name, b) => ({ id, k: 'cluster', name, pts: box(...b) });
const inside = (D, a) => D.P.records.filter((r) => r.element === 'Pole' && O.within([r.lat, r.lon], a.pts)), naps = (R) => R.filter((r) => /^NAP/.test(r.boq.napType || '')).length;
test('lines ÷ NAP size, rounded up, inside each cluster; then the LCPs, the legs and splices with nothing to fix', () => {
  const I = W.town({ nx: 3, ny: 3 }); I.areas = [cluster('c1', 'cluster1 - 40L', [100, 30, 200, 490]), cluster('c2', 'cluster2 - 65L', [420, 30, 520, 490])]; const was = JSON.stringify(I), D = L.design(I, {}); assert.equal(D.why, undefined); assert.equal(JSON.stringify(I), was, 'nothing written');
  assert.equal(naps(inside(D, I.areas[0])), 3, '40 lines: 3 of 1:16'); assert.equal(naps(inside(D, I.areas[1])), 5, '65 lines: 5'); assert.equal(D.n.naps, 8); assert.equal(naps(D.P.records), 8, 'none outside'); assert.deepEqual(D.T.notes.map((x) => x.t), []); assert.deepEqual(D.T.naps.filter((z) => !z.lcp), []);
  assert.deepEqual(X.plan(D.P, { odn: { ver: 2 } }, {}).issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), []);
  /* spread along the street: no two next to each other while there is room */
  const ys = inside(D, I.areas[0]).filter((r) => r.nap).map((r) => r.y).sort((a, b) => a - b); assert.ok(ys.every((y, i) => !i || y - ys[i - 1] >= 80), JSON.stringify(ys));
});
test('with 1:8 NAPs twice as many, of that size', () => {
  const I = W.town({ nx: 1, ny: 3 }); I.areas = [cluster('c1', 'cluster1 - 40L', [100, 30, 200, 490])]; const D = L.design(I, { meta: { odn: { nap: 8 } } }); assert.equal(D.n.naps, 5); assert.ok(D.P.records.filter((r) => r.nap && !/^LCP/.test(r.boq.napType)).every((r) => r.boq.napType === 'NAP 1x8'));
});
test('a cluster with no line count, or too few poles, is said; a pole is used once', () => {
  const I = W.town({ nx: 2, ny: 1 }); I.areas = [cluster('c1', 'the north side', [100, 30, 200, 200]), cluster('c2', 'cluster2 - 200L', [280, 30, 340, 200])]; const D = L.design(I, {}); assert.ok(D.notes.some((t) => /the north side has no line count/.test(t)), JSON.stringify(D.notes)); assert.ok(D.notes.some((t) => /cluster2 - 200L needs 13 more NAPs \(1:16\) and has \d+ free poles/.test(t)), JSON.stringify(D.notes));
  assert.equal(new Set(D.boxes.filter((b) => b.nap).map((b) => b.id)).size, D.n.naps); assert.ok(D.boxes.every((b) => b.nap <= 1));
});
test('a cluster that has some NAPs by hand is left as it is, and said; the missing ones only when asked for', () => {
  const I = W.nap(W.town({ nx: 1, ny: 3 }), ['s1_2', 's1_6']); I.areas = [cluster('c1', 'cluster1 - 60L', [100, 30, 200, 490])]; const D = L.design(I, {}); assert.equal(D.n.naps, 0); assert.equal(D.more, 2); assert.ok(D.notes.some((t) => /has 2 of the 4 NAPs its 60 lines need/.test(t))); assert.equal(D.T.lcps.length >= 1, true);
  const E = L.design(I, { clusters: 'all' }); assert.equal(E.n.naps, 2); assert.equal(naps(inside(E, I.areas[0])), 4); assert.ok(W.pole({ records: E.P.records }, 's1_2').nap && W.pole({ records: E.P.records }, 's1_6').nap);
});
test('a pole alone up a short side road is left out while the poles of the street are enough; used when they are not', () => {
  const make = (n) => { const I = W.town({ nx: 1, ny: 2 }); I.records.push(W.rec('up', 215, 125)); I.roads.push(W.road([[160, 120], [180, 120], [235, 120]], 'Demo Alley')); I.areas = [cluster('c1', `cluster1 - ${n}L`, [140, 30, 230, 340])]; return I; };
  const few = L.design(make(80), {}), all = L.design(make(128), {}), has = (D) => !!D.P.records.find((r) => r.id === 'up').nap; assert.equal(few.n.naps, 5); assert.equal(has(few), false); assert.equal(all.n.naps, 8); assert.equal(has(all), true); assert.ok(few.n.m < all.n.m); assert.deepEqual(few.away, []);
});
test('no NAP and no cluster: it says what to do, and proposes nothing', () => { const D = L.design(W.town({}), {}); assert.match(D.why, /No NAPs yet/); assert.deepEqual(D.runs, []); });
