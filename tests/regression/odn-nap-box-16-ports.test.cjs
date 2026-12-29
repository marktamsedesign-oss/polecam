/* Regression: every new NAP box has 16 ports. What a new one starts with (1 × 1:16, 2 × 1:8, or 1 × 1:8 with 8 active) is the project's own; when that is changed, the boxes there now stay on the splitters
   they have. The boxes, 1:4s, 1:8s, 1:16s of a network counted (the BOQ's figures).
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79. The owner: "NAP box only holds 16 ports, meaning it is either 1 1:16 or 2 1:8, both includes 1:4 since it is not 16 ports dependents."
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8 ... it should be 1:16 only": one 1:16 in Version 1 too (odn-v1-nap-is-one-1x16.test.cjs);
   this test's network is one set on two 1:8s, as they all were before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with the made-up networks of both versions. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), H = require('./_odnspl.cjs'), V = require('./_odnv1.cjs'), O = require(path.join(H.root, 'vendor/odn/odn.js'));
const ways = (P, m) => O.boxes(P, {}).filter((x) => !x.lcp).map((x) => (O.ports(x.t) > 8 ? O.splitsOf(m, x.key, 16) : 8));

test('what a new box starts with: the version’s own, or the project’s', () => {
  assert.equal(O.splitsOf({ odn: { ver: 1 } }, 'a:1', 16), 1); /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too) */ assert.equal(O.splitsOf({ odn: { ver: 1, sp: 2 } }, 'a:1', 16), 2); assert.equal(O.splitsOf({ odn: { ver: 2 } }, 'a:1', 16), 1); assert.equal(O.splitsOf({ odn: { ver: 1, sp: 1 } }, 'a:1', 16), 1); assert.equal(O.splitsOf({ odn: { ver: 2, sp: 2 } }, 'a:1', 16), 2);
  assert.equal(O.splitsOf({ odn: { ver: 2, sp: 2, split: { 'a:1': 1 } } }, 'a:1', 16), 1, 'a box’s own wins'); assert.equal(O.splitsOf({ odn: { ver: 2, sp: 2 } }, 'a:1', 8), 1, 'one 1:8, always one');
  assert.deepEqual(O.splitPut({ odn: { ver: 2, sp: 2 } }, 'a:1', 1), { 'a:1': 1 }); assert.deepEqual(O.splitPut({ odn: { ver: 2, sp: 2, split: { 'a:1': 1 } } }, 'a:1', 2), {}, 'as a new one: no entry');
});
for (const [ver, G] of [[1, V.net()], [2, H.W.net()]]) test(`Version ${ver}: changed for new boxes, the ones there now stay as they are`, () => {
  let m = { odn: { ver, nap: 16 } }; const P = { records: G.records }, was = ways(P, m), first = O.boxes(P, {}).find((x) => !x.lcp && O.ports(x.t) > 8).key; m = { odn: { ...m.odn, split: O.splitPut(m, first, 2) } }; const now = ways(P, m); assert.notDeepEqual(now, was);
  for (const [nap, sp] of [[16, 2], [16, 1], [8, 0], [16, 1], [16, 2]]) { const r = O.napPut(P, m, nap, sp); m = { odn: { ...m.odn, ...r } }; if (!m.odn.sp) delete m.odn.sp; assert.deepEqual(ways(P, m), now, `${nap}/${sp}`); assert.equal(O.napType(m), nap === 8 ? 'NAP 1x8' : 'NAP 1x16'); if (nap === 16) assert.equal(O.splitsOf(m, 'new:1', 16), sp, 'a new box takes it'); }
});
test('counted: boxes, 1:4s, 1:8s and 1:16s', () => {
  const rec = (id, t, t2) => ({ id, element: 'Pole', lat: 14, lng: 121, nap: true, nap2: !!t2, napId: `N-${id}`, boq: { napType: t, napSt: 'New', ...(t2 ? { nap2Type: t2, nap2St: 'New' } : {}) } }), P = { records: [rec('a', 'LCP 1x4', 'NAP 1x16'), rec('b', 'NAP 1x16'), rec('c', 'NAP 1x8'), rec('d', 'NAP 1x16')], runs: [] };
  const say = (m) => { const q = O.qty(P, m); return [q.nap, q.s4, q.s8, q.s16]; }; assert.deepEqual(say({ odn: { ver: 2 } }), [4, 1, 1, 3]); assert.deepEqual(say({ odn: { ver: 1 } }), [4, 1, 1, 3]); assert.deepEqual(say({ odn: { ver: 1, sp: 2 } }), [4, 1, 7, 0]); assert.deepEqual(say({ odn: { ver: 2, split: { 'b:1': 2 } } }), [4, 1, 3, 2]);
});
