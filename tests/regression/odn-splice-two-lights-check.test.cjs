/* Regression: the ODN splicing says what is wrong: two lights on one fiber, a NAP fed twice or not at all, an LCP with no feed, a fiber the cable does not have, too few ODF
   ports; an output with no NAP is capped (to know, not wrong). Each says where, in words.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The checks of ODN session 7.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs');
const say = (B, k) => B.issues.filter((x) => x.k === k).map((x) => x.t);

test('two lights on one fiber: where and which', () => {
  const B = H.plan(null, null, H.X.setOutFiber(H.plan(), 'a2:1', 1, 3)); assert.deepEqual(say(B, 'lights'), ['F3 of SUB-FEEDER 1 carries two lights between DP-A2 and DP-A3: L902’s feed and L901’s output 1.']); assert.equal(B.bad, 1);
  assert.equal(H.X.outFibers(H.plan(), 'a2:1', 1)[2].by, 'L902’s feed', 'the picker says it before'); assert.equal(H.run(null, null, B.A).issues, 1, 'the project\'s Splicing dot counts it');
});
test('the same fiber on two stretches that do not meet: no note', () => { const B = H.plan(); assert.ok(B.cab.r2.used[1].length === 2 && !say(B, 'lights').length, 'F1 to L901\'s N02, and again from L902'); });
test('an LCP with no feed: which fiber, at which closure', () => { const B = H.plan(null, null, H.X.setJoin(H.plan(), 'r2', 2, 2)); assert.deepEqual(say(B, 'nofeed'), ['L901 has no feed: F2 of SUB-FEEDER 1 is not spliced at CL-01.']); });
test('a NAP with no light; an output with no NAP is capped: to know, not wrong', () => {
  const B = H.plan(null, null, H.X.setOut(H.plan(), 'a2:1', 1, '')); assert.deepEqual(say(B, 'dark'), ['L901_N02 (DP-A3) has no light: no output of an LCP goes to it.']); assert.equal(B.bad, 1); assert.deepEqual(say(H.plan(), 'cap'), ['L902: output 3 has no NAP: capped.', 'L906: outputs 2, 3 have no NAP: capped.']); assert.equal(H.plan().bad, 0);
});
test('a NAP two outputs go to; a fiber the cable does not have; an ODF too small, or none', () => {
  assert.deepEqual(say(H.plan(null, null, { outs: { 'a5:1': { 3: { to: 'a3:1' } } } }), 'noway').length, 1, 'a NAP before the LCP: no way to it'); const T = H.plan(null, null, { outs: { 'a2:1': { 1: { to: 'a6:1' } } } }); assert.deepEqual(say(T, 'twice'), ['L902_N02 gets two lights: L901’s output 1 and L902’s output 1.']);
  assert.match(say(H.plan(null, null, { outs: { 'a5:1': { 1: { to: 'a6:1', f: 13 } } } }), 'cores')[0], /has no F13 \(it is 12C\)/);
  assert.match(say(H.plan({ box: (id) => (id === 'odf' ? { boq: { odf: '12F' } } : null) }), 'odf')[0], /12 ports and the legs need 24/); const g = H.W.net(); g.records = g.records.filter((r) => r.id !== 'odf'); assert.match(say(H.plan({ G: g }), 'odf')[0], /No ODF at the OLT yet/);
});
