/* Regression: the ODN fiber rules are the project's own to change (meta.odn.rules); what was changed by hand stays; an export keeps the fibers it issued.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D7): "These rules stay changeable by the user or the owner."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), O = require('../../app/modules/odn/odn.js');

test('a rule changed: the fibers follow it; the company\'s defaults are not touched', () => {
  const was = JSON.stringify(O.RULES), B = H.plan(null, { rules: { outs: [4, 5, 6], outs2: [7, 8], feed: 1 } }); assert.equal(H.outs(B, 'a2:1'), 'N02 F4 r2, N03 F7 r4, N04 F8 r4, N01'); assert.deepEqual(B.lcps.map((l) => [l.id, l.f, l.feed.port]), [['L901', 1, 1], ['L902', 2, 2], ['L906', 1, 13]]); assert.deepEqual(H.bad(B), []); assert.equal(JSON.stringify(O.RULES), was);
});
test('an output changed by hand stays when a rule changes; back to the rules: it follows again', () => {
  let B = H.plan(); const A = H.X.setOutFiber(B, 'a5:1', 1, 9); assert.deepEqual(A.outs, { 'a5:1': { 1: { to: 'a6:1', f: 9 } } }); B = H.plan(null, { rules: { outs: [4, 5, 6] } }, A); assert.equal(H.outs(B, 'a5:1'), 'N02 F9 r2, N03 F5 r2, cap, N01'); assert.equal(H.outs(H.plan(null, { rules: { outs: [4, 5, 6] } }, H.X.byRules(B, 'a5:1')), 'a5:1'), 'N02 F4 r2, N03 F5 r2, cap, N01');
  assert.deepEqual(H.X.setOutFiber(H.plan(null, null, A), 'a5:1', 1, 1), {}, 'the rule\'s own fiber again: nothing kept by hand');
});
test('an export locks: a NAP put in after it takes a free output and the next number; the others keep theirs', () => {
  const add = { box: (id) => (id === 'a4' ? { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } } : null) }, K = H.X.lock(H.plan()); assert.equal(K.A.locked, true);
  const free = H.plan(add), kept = H.plan(add, { lock: K.odn }, K.A), id = (B, k) => B.nap[k].id; assert.equal(id(free, 'd1:1'), 'L901_N04', 'not exported yet: numbered along the cable again'); assert.deepEqual(['a3:1', 'd1:1', 'd2:1', 'a4:1'].map((k) => id(kept, k)), ['L901_N02', 'L901_N03', 'L901_N04', 'L901_N05']);
  assert.equal(H.outs(kept, 'a2:1'), 'N02 F1 r2, N03 F2 r4, N04 F3 r4, N01', 'as issued'); assert.ok(H.bad(kept).includes('dark'), 'the fifth NAP has no light, and is said');
  const a = H.X.afresh(K.A); assert.equal(a.kept, undefined); assert.equal(a.locked, undefined);
});
test('an LCP on another fiber: its number follows; one that has it already: the two change places', () => {
  const B = H.plan(), L = H.X.setFeed(B, {}, 'a2:1', 3), C = H.plan(null, { lcp: L }); assert.deepEqual(L, { 'a2:1': { f: 3 }, 'a5:1': { f: 2 } }); assert.deepEqual(C.lcps.map((l) => [l.key, l.id, l.f]), [['a2:1', 'L902', 3], ['a5:1', 'L901', 2], ['b2:1', 'L906', 2]]); assert.deepEqual(C.joint.r2.pairs, [[2, 2], [3, 3]]); assert.deepEqual(H.bad(C), []);
});
