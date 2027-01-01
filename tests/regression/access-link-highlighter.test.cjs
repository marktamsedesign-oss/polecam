/* Regression test. The owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well since we do have common standards"; what he finalized for CORE and ACCESS that day has "Link highlighter (Map,
   Drawing, splicing the same)".
   Found: 2026-12-29. Fixed in: Beta 7.84 / 2.45.86 (modules/splice/link.js).
   The rule: a closure, a Dummy NAP, a NAP, an ODF or a cable lights every connection through it, whole, from end to end through each closure; with no fibers given yet, its cable, on through each place where one other cable goes on,
   until it branches or ends. The pieces touch each other: no gap.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up (_splice.cjs).
   Run: node --test tests/regression/access-link-highlighter.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), H = require('./_splice.cjs'), L = require(path.join(H.V, 'link.js'));
/** The lit pieces are one: each shares an end with another. */
const whole = (T) => { const P = T.pcs.slice(), on = [P.pop()]; for (let go = true; go;) { go = false; for (let i = P.length - 1; i >= 0; i--) { const e = [P[i].path[0], P[i].path[P[i].path.length - 1]]; if (on.some((q) => e.some((x) => q.path[0] === x || q.path[q.path.length - 1] === x))) { on.push(P.splice(i, 1)[0]); go = true; } } } return !P.length; };
test('with its fibers given: from any element of it the same whole connection, one unbroken way from end to end', () => {
  const r = H.open(H.saved()), c = r.ctx, conn = c.J.conns[0]; assert.equal(c.J.conns.length, 1); for (const q of [{ pt: conn.start }, { pt: conn.end }, { pt: 'd7tn20' }, { fid: 'd7f2' }, { fid: 'd7f1' }, { k: conn.pieces[1].k }, { cn: [conn.key] }]) { const T = L.of(c, q), w = JSON.stringify(q); assert.ok(T, w); assert.deepEqual(T.conns, [conn.key], w); assert.deepEqual(T.pcs.map((p) => p.key).sort(), conn.pieces.map((p) => p.k).sort(), w); assert.ok(whole(T), w); assert.deepEqual(T.ends.slice().sort(), [conn.start, conn.end].sort()); assert.match(T.sub, /F1-2|F\d/); }
  /* a pole the cable only passes, too */ const mid = L.of(c, { pt: 'd7pp10' }); assert.deepEqual(mid.conns, [conn.key]); assert.ok(mid.pts.d7pp10 && mid.pts.d7tn20); assert.equal(L.of(c, { cn: ['none:1'] }), null); assert.equal(L.of(c, { pt: 'nobody' }), null);
});
test('nothing answered yet: its cable, on through a closure where just one other cable goes on; it stops where three meet', () => {
  const pc = (key, from, to, fid) => ({ key, from, to, fid, path: [from, `${key}m`, to] }), pt = (id, type) => [id, { id, type, name: id.toUpperCase() }], ctx = { J: { conns: [] }, B: { pieces: [pc('a', 's', 'c1', 'F1'), pc('b', 'c1', 'c2', 'F2'), pc('c', 'c2', 'c3', 'F3'), pc('d', 'c3', 'e1', 'F4'), pc('e', 'c3', 'e2', 'F5')], ptBy: Object.fromEntries([pt('s', 'site'), pt('c1', 'closure'), pt('c2', 'dnap'), pt('c3', 'closure'), pt('e1', 'site'), pt('e2', 'site')]) } };
  const keys = (q) => L.of(ctx, q).pcs.map((p) => p.key).sort().join(''); assert.equal(keys({ fid: 'F2' }), 'abc'); assert.equal(keys({ pt: 'c2' }), 'abc'); assert.equal(keys({ pt: 's' }), 'abc'); assert.equal(keys({ fid: 'F4' }), 'd'); assert.equal(keys({ pt: 'c3' }), 'abcde', 'a closure lights all that meets in it'); assert.deepEqual(L.of(ctx, { pt: 'c2' }).ends.sort(), ['c3', 's']); assert.ok(whole(L.of(ctx, { pt: 'c3' }))); assert.match(L.of(ctx, { pt: 'c2' }).name, /^Dummy NAP C2$/); assert.match(L.of(ctx, { pt: 'c1' }, (id) => (id === 's' ? 'DEMO SITE' : '')).sub, /DEMO SITE/);
});
