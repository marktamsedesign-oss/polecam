/* Regression: the first LCP of a leg sends its N03 and N04 on a second cable from its N01, named with the next sub-feeder number.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D8): "12F by default ... The app picks the nearest NAPs and the user can change them."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the made-up network: the second cable found (SUB-FEEDER 3, N03 and N04 on it); without it the two nearest NAPs with no cable are named, and the number it
   will have; with N04 on the leg itself, F3 would carry two lights: said. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const O = require('../../app/modules/odn/odn.js'), { net } = require('./_odnnet.cjs');

test('found: SUB-FEEDER 3 from its N01, N03 and N04 on it, no note', () => {
  const T = O.tree(net(), {}), c = T.cables.find((x) => x.fid === 'r4'); assert.equal(c.name, 'SUB-FEEDER 3'); assert.equal(c.second, 'a2:1'); assert.equal(T.lcps[0].second, 'r4'); assert.deepEqual(T.naps.filter((z) => z.fid === 'r4').map((z) => z.id), ['L901_N03', 'L901_N04']); assert.deepEqual(T.notes, []);
});
test('missing: the two nearest NAPs with no cable, nearest first, offered once', () => {
  const T = O.tree(net({ no: ['r4'] }), {}), n = T.notes.filter((x) => x.k === 'second'); assert.equal(n.length, 1); assert.deepEqual(n[0].naps, ['d1:1', 'd2:1']); assert.match(n[0].t, /^L901: .*DP-D1 and DP-D2 \(60 m, 120 m\).*12F.*SUB-FEEDER 3/);
});
test('its N04 on the leg itself, with the next LCP on F3: two lights on F3, said', () => {
  const T = O.tree(net({ no: ['r4'], pts: [['a3b', 120, 200, { nap: true, boq: { napType: 'NAP 1x16' } }]], box: (id) => (id === 'a4' ? { nap: true, boq: { napType: 'NAP 1x16' } } : null) }), {});
  assert.ok(!T.notes.some((n) => n.k === 'two'), 'N02 and N03 only: no'); const P = net({ no: ['r4', 'r2'], pts: [['a35', 120, 210, { nap: true, boq: { napType: 'NAP 1x16' } }]], box: (id) => (id === 'a4' ? { nap: true, boq: { napType: 'NAP 1x16' } } : null), runs: [{ fid: 'r2b', n: 2, size: 12, path: ['f2', 'a1', 'a2', 'a3', 'a35', 'a4', 'a5', 'a6', 'a7'], cid: '' }] }), U = O.tree(P, {});
  assert.match(U.notes.find((n) => n.k === 'two').t, /^L901: F3 would carry two lights, its N04.s and L902.s/);
});
/* Added 2026-12-24 (Beta 7.73 / 2.45.74): the same network with that output put on a spare fiber in the splicing. */
test('the N04 put on F7 in the splicing: no two lights, nothing said; put on another LCP’s fiber: said, with that fiber', () => {
  const P = net({ no: ['r4', 'r2'], pts: [['a35', 120, 210, { nap: true, boq: { napType: 'NAP 1x16' } }]], box: (id) => (id === 'a4' ? { nap: true, boq: { napType: 'NAP 1x16' } } : null), runs: [{ fid: 'r2b', n: 2, size: 12, path: ['f2', 'a1', 'a2', 'a3', 'a35', 'a4', 'a5', 'a6', 'a7'], cid: '' }] }), T = O.tree(P, {}), z = T.naps.find((q) => q.id === 'L901_N04'), two = (f) => (O.tree(P, { splice2: { A: { outs: { [T.lcps[0].key]: { 3: { to: z.key, ...(f ? { f } : {}) } } } } } }).notes.find((n) => n.k === 'two') || {}).t || '';
  assert.equal(two(7), ''); assert.match(two(0), /^L901: F3 would carry two lights/); assert.match(two(3), /^L901: F3 would carry two lights/);
});
