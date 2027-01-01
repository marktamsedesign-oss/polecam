/* Regression test (data links 27 and 49; the owner, 26 Dec 2026: "your NAP numbering does not follow ordering via NAP geolocation in reference to its cable route, meaning a NAP2 is put at the end of the cable AFTER NAP3,
   the number should follow nap number in order as much as possible. LCP ID on the other hand must be based on the odf ports it leads to"; "allow user to reorder or rename nap id and lcp id add also an option if the
   user wants OLT_NAP ID or LCP ID").
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: in a project numbered along the route (meta.odn.ord 1), an LCP's NAPs are N01, N02 … by their metres along the cables from it, whatever cable they are on; each output still has a fiber with one light. One
   made before keeps its numbers. An order by hand (odn.naps), an LCP's own name (odn.lcp.id) and the OLT ID in front (odn.pre) win over the route's. An LCP put on another ODF port by hand has that port's number
   (A.nos): port 2 is L901, 6 is L905, 14 is L906; back on its own port, its own.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-nap-numbers-by-the-route.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnspl.cjs'), O = require('../../app/modules/odn/odn.js'), W = H.W, X = H.X, nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };
/* L901's NAPs: on its second cable at 60 m (D1) and 120 m (D2), on the leg itself at 150 m (A45); L902 comes after it on the leg, fed on F3 */
const FAR = { box: (id) => (id === 'a3' ? { nap: false, boq: {} } : null), pts: [['a45', 120, 270, nap]], no: ['r2'], runs: [{ fid: 'r2b', n: 2, size: 12, ex: false, cid: '', path: ['f2', 'a1', 'a2', 'a3', 'a4', 'a45', 'a5', 'a6', 'a7'] }] };
const ids = (T, l) => T.naps.filter((z) => z.lcp === l).map((z) => `${z.id} ${z.pole} ${Math.round(z.d)} m`), tree = (o, odn, A) => O.tree(W.net(o), { odn: { ver: 2, ...odn }, ...(A ? { splice2: { A } } : {}) });

test('by the route: nearest first, on the leg or on the second cable; a project made before keeps its numbers, and is offered', () => {
  const was = tree(FAR, {}), now = tree(FAR, { ord: 1 }); assert.deepEqual(ids(was, 'a2:1'), ['L901_N01 a2 0 m', 'L901_N02 a45 150 m', 'L901_N03 d1 60 m', 'L901_N04 d2 120 m']); assert.deepEqual(O.offRoute(was), ['a2:1']);
  assert.deepEqual(ids(now, 'a2:1'), ['L901_N01 a2 0 m', 'L901_N02 d1 60 m', 'L901_N03 d2 120 m', 'L901_N04 a45 150 m']); assert.deepEqual(O.offRoute(now), []); assert.deepEqual([was.notes, now.notes], [[], []]); assert.deepEqual(ids(now, 'a5:1'), ids(was, 'a5:1')); assert.deepEqual(ids(tree(null, { ord: 1 }), 'a2:1').map((x) => x.split(' ')[1]), ['a2', 'a3', 'd1', 'd2'], 'as far: the leg’s own first');
});
test('its fibers: each output its own, one light on each fiber; the drawings have no problem', () => {
  assert.equal(H.outs(H.plan(FAR), 'a2:1'), 'N02 F1 r2b, N03 F2 r4, N04 F3 r4, N01'); const B = H.plan(FAR, { ord: 1 }); assert.equal(H.outs(B, 'a2:1'), 'N02 F1 r4, N03 F2 r4, N04 F1 r2b, N01', 'F3 has L902’s light on the leg: F1'); assert.deepEqual(H.bad(B), []); assert.equal(B.naps.length, 9); assert.ok(B.naps.every((z) => z.from.length === 1));
  const C = require('./_sheetcheck.cjs'); for (const v of ['sld', 'detailed']) assert.deepEqual(C.problems(H.draw(FAR, [v], { ord: 1 })), [], v);
});
test('a longer branch and the leg: in metres; what an export kept, and an order by hand, stay', () => {
  const lock = { naps: { 'a45:1': ['a2:1', 2] }, lcps: {}, legs: {}, subs: {} }; assert.deepEqual(ids(tree(FAR, { ord: 1, lock }), 'a2:1').map((x) => x.split(' ')[1]), ['a2', 'a45', 'd1', 'd2'], 'issued: it stays'); assert.deepEqual(O.offRoute(tree(FAR, { ord: 1, lock })), ['a2:1'], 'and is offered');
  const T = tree(FAR, { ord: 1, naps: { 'd2:1': ['a2:1', 2], 'd1:1': ['a2:1', 3] } }); assert.deepEqual(ids(T, 'a2:1').map((x) => x.split(' ')[1]), ['a2', 'd2', 'd1', 'a45']); assert.deepEqual(O.offRoute(T), [], 'as its user set it'); assert.deepEqual(ids(tree(FAR, { ord: 1, naps: { 'd2:1': ['b2:1', 2] } }), 'a2:1').map((x) => x.split(' ')[1]), ['a2', 'd1', 'd2', 'a45'], 'set under another LCP: not this one’s');
});
test('an LCP’s own name, and the OLT ID in front: its NAPs’ IDs start with them', () => {
  const T = tree(null, { ord: 1, lcp: { 'a2:1': { id: 'CORNER' } } }); assert.deepEqual(T.lcps.map((l) => l.id), ['CORNER', 'L902', 'L906']); assert.deepEqual(T.naps.slice(0, 2).map((z) => z.id), ['CORNER_N01', 'CORNER_N02']); assert.equal(T.lcps[0].no, 901, 'its fiber and port stay');
  const P = tree(null, { ord: 1, pre: 1, preId: 'DMO1-OLT-07', lcp: { 'a5:1': { no: 950 } } }); assert.deepEqual(P.lcps.map((l) => l.id), ['DMO1-OLT-07_L901', 'DMO1-OLT-07_L950', 'DMO1-OLT-07_L906']); assert.equal(P.naps[1].id, 'DMO1-OLT-07_L901_N02'); assert.equal(tree(null, { pre: 0, preId: 'DMO1-OLT-07' }).lcps[0].id, 'L901'); assert.equal(tree(null, { pre: 1 }).lcps[0].id, 'L901', 'no OLT ID yet');
});
test('an LCP on another ODF port has that port’s number; two that change places change numbers; back: its own', () => {
  const B = H.plan(null, { ord: 1 }), to = (B0, key, port) => X.follow(B0, X.setPort(B0, key, port)), say = (A) => H.plan(null, { ord: 1 }, A).lcps.map((l) => `${l.id} ${l.feed.port}`), U = B.U; assert.deepEqual([2, 6, 14, 18, 1, 7, 13].map((p) => O.noOfPort(U, p)), [901, 905, 906, 910, 0, 0, 0]);
  assert.deepEqual(say({}), ['L901 2', 'L902 3', 'L906 14']); let A = to(B, 'a2:1', 14); assert.deepEqual(A.nos, { 'a2:1': 906, 'b2:1': 901 }); assert.deepEqual(say(A), ['L906 14', 'L902 3', 'L901 2']); assert.deepEqual(tree(null, { ord: 1 }, A).naps.slice(0, 2).map((z) => z.id), ['L906_N01', 'L906_N02'], 'and everywhere the network’s names are used');
  A = to(H.plan(null, { ord: 1 }, A), 'a2:1', 2); assert.equal(A.nos, undefined, 'back: nothing kept'); assert.deepEqual(say(A), ['L901 2', 'L902 3', 'L906 14']); A = to(B, 'a2:1', 8); assert.deepEqual(say(A), ['L901 8', 'L902 3', 'L906 14'], 'F8 of a twelve feeds no LCP by the rule: it keeps the number it had');
  assert.deepEqual(O.tree(W.net(), { odn: { ver: 1 }, splice2: { A: { nos: { 'a2:1': 921 } } } }).lcps.map((l) => l.id), O.tree(W.net(), { odn: { ver: 1 } }).lcps.map((l) => l.id), 'of the other version: aside, with its splicing'); assert.equal(X.afresh(A).nos, undefined); const old = X.setPort(B, 'a2:1', 14); assert.deepEqual(H.plan(null, {}, old).lcps.map((l) => l.id), ['L901', 'L902', 'L906'], 'a port changed before 7.80: its number stays until it is changed again');
});
