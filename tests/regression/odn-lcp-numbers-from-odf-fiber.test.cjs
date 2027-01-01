/* Regression: an LCP's number follows its ODF fiber: leg 1 on F1-12 (L901 on F2 … L905 on F6), leg 2 on F13-24 (L906 on F14 …); a skipped fiber skips the number.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D6, D7): numbered L901 to L960, five per leg, from the ODF fiber it is on.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the made-up network: two legs; a fiber set by hand is kept, skips its number and the LCPs after it follow; a number set by hand is kept; six LCPs on
   a leg: a note and no sixth number; an LCP in a closure on the feeder is the leg's that starts there. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const O = require('../../app/modules/odn/odn.js'), { net } = require('./_odnnet.cjs');
const L = (P, m) => O.tree(P, m || {}).lcps.map((l) => [l.pole, l.leg, l.f, l.odf, l.id]);

test('two legs: L901 on F2, L902 on F3; L906 on ODF F14', () => { assert.deepEqual(L(net()), [['a2', 1, 2, 2, 'L901'], ['a5', 1, 3, 3, 'L902'], ['b2', 2, 2, 14, 'L906']]); });
test('a skipped fiber skips the number, and the ones after it follow', () => {
  assert.deepEqual(L(net(), { odn: { lcp: { 'a2:1': { f: 4 } } } }).slice(0, 2), [['a2', 1, 4, 4, 'L903'], ['a5', 1, 5, 5, 'L904']]); const T = O.tree(net(), { odn: { lcp: { 'a5:1': { f: 6 } } } });
  assert.deepEqual(T.lcps.map((l) => [l.id, l.hand]), [['L901', false], ['L905', true], ['L906', false]]); assert.deepEqual(T.naps.filter((z) => z.lcp === 'a5:1').map((z) => z.id), ['L905_N01', 'L905_N02', 'L905_N03'], 'its NAPs follow');
});
test('a number typed by hand is kept; two of the same: a note', () => {
  const T = O.tree(net(), { odn: { lcp: { 'a5:1': { no: 906 } } } }); assert.equal(T.lcps[1].id, 'L906'); assert.equal(T.lcps[1].f, 3, 'its fiber as it was'); assert.ok(T.notes.some((n) => n.k === 'dup'));
});
test('LCPs per leg changed by hand: the next leg starts after them', () => { assert.deepEqual(L(net(), { odn: { rules: { perLeg: 4 } } }).map((x) => x[4]), ['L901', 'L902', 'L905']); });
test('six LCPs on a leg: said, the sixth has no number', () => {
  const box = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', nap2Type: 'NAP 1x16' } }, T = O.tree(net({ box: (id) => (/^a[1-6]$/.test(id) ? box : null) }), {}); assert.deepEqual(T.lcps.filter((l) => l.leg === 1).map((l) => l.id), ['L901', 'L902', 'L903', 'L904', 'L905', '']); assert.match(T.notes.find((n) => n.k === 'lcps').t, /6 LCPs: a leg takes 5/);
});
test('an LCP in the closure where the leg starts: the leg\'s, its N01 the first NAP after it', () => {
  const T = O.tree(net({ box: (id) => (id === 'f4' ? { nap: true, boq: { napType: 'LCP 1x4' } } : id === 'b2' ? { nap: true, nap2: false, boq: { napType: 'NAP 1x16' } } : null) }), {}), l = T.lcps.find((x) => x.pole === 'f4');
  assert.deepEqual([l.id, l.leg, l.hold], ['L906', 2, 'closure']); assert.deepEqual(T.naps.filter((z) => z.lcp === l.key).map((z) => [z.pole, z.id]), [['b2', 'L906_N01'], ['b3', 'L906_N02']]);
});
