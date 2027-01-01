/* The ODF ports of a leg chosen by the user (the owner, 26 Dec 2026: "Does each Version 1 leg keep six ODF ports, or take twelve? allow user to choose how many ODF ports to use"). Six stays Version 1's own number, twelve
   Version 2's; 6 to 12 can be chosen, in each project. What follows it: every LCP's ODF port, the ports the ODF needs, the feeder's fibers and splices, the termination table, the drawings' words, Auto design's feeder.
   The LCPs keep their IDs.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const V = require('./_odnv1.cjs'), O = require(path.join(V.root, 'modules/odn/odn.js')), L = require(path.join(V.root, 'modules/odn/link.js')), W = require('./_odntown.cjs');
const of = (n) => (n ? { rules1: { legFibers: n } } : {}), lcps = (T) => T.lcps.map((l) => `${l.id} ${l.odf}`);
test('the settings: 6 on Version 1 and 12 on Version 2 to start with, a number from 6 to 12, each version its own', () => {
  assert.deepEqual(O.legPorts({ odn: { ver: 1 } }), { min: 6, max: 12, own: 6, now: 6 }); assert.deepEqual(O.legPorts({ odn: { ver: 2 } }), { min: 6, max: 12, own: 12, now: 12 }); const m = { odn: { ver: 1, rules1: { no0: 951 } } };
  assert.deepEqual(O.legPut(m, 12), { rules1: { no0: 951, legFibers: 12 } }); assert.deepEqual(O.legPut({ odn: { ver: 1, rules1: { legFibers: 12 } } }, 6), { rules1: null }, 'its own number is not kept'); assert.deepEqual(O.legPut({ odn: { ver: 1 } }, 40), { rules1: { legFibers: 12 } }); assert.deepEqual(O.legPut({ odn: { ver: 2 } }, 8), { rules: { legFibers: 8 } });
  assert.equal(O.setOf({ odn: { ver: 2, rules1: { legFibers: 8 } } }).rules.legFibers, 12);
});
test('Version 1, 6 and 12 and 8 ports to a leg: the second leg starts on port 7, 13 or 9; the IDs stay; nothing to put right', () => {
  assert.deepEqual(lcps(O.tree(V.net(), { odn: { ver: 1 } })), ['L901 2', 'L902 3', 'L903 4', 'L904 5', 'L906 8'], 'as before'); assert.deepEqual(lcps(O.tree(V.net(), { odn: { ver: 1, ...of(12) } })), ['L901 2', 'L902 3', 'L903 4', 'L904 5', 'L906 14']); assert.deepEqual(lcps(O.tree(V.net(), { odn: { ver: 1, ...of(8) } })), ['L901 2', 'L902 3', 'L903 4', 'L904 5', 'L906 10']);
  for (const [n, need, port] of [[6, 12, 8], [12, 24, 14], [8, 16, 10]]) { const r = V.run({}, n === 6 ? {} : of(n)), B = r.plan; assert.deepEqual(V.bad(B), [], `${n}`); assert.equal(B.odf.need, need); assert.equal(B.lcp[B.T.lcps[4].key].feed.port, port); assert.equal(B.U.legFibers, n);
    const f = JSON.stringify(r.ftp); assert.match(f, new RegExp(`${port}[^\\]}]{0,160}L906`), 'the termination table'); assert.ok(JSON.stringify(r.boq || {}).includes(String(need)), 'the terminations of the BOQ'); }
});
test('the drawings say it: "SIX EACH", "TWELVE EACH"; leg 2 is fed on F14, not F8', () => {
  const all = (n, k) => V.draw(null, [k], n === 6 ? {} : of(n)).sheets.flatMap(V.texts).join('\n'); const a = all(6, 'sld'), b = all(12, 'sld'); assert.match(a, /PORTS 1-12 FOR 2 LEGS, SIX EACH/); assert.match(b, /PORTS 1-24 FOR 2 LEGS, TWELVE EACH/); assert.match(a, /F8-72C/); assert.match(b, /F14-72C/); assert.doesNotMatch(b, /F8-72C/);
  const c = all(6, 'detailed'), d = all(12, 'detailed'); assert.notEqual(c, d); assert.match(d, /TWELVE PORTS P|PORTS 13.{1,3}24|13.{1,3}24/, 'the detailed splicing too');
});
test('Auto design counts them: more ports to a leg, a bigger feeder', () => {
  const ids = (I) => I.records.filter((r) => /^s\d_[1357]$/.test(r.id)).map((r) => r.id), d = (n) => { const I = W.town({ nx: 9, ny: 2 }); return L.design(W.nap(I, ids(I)), { meta: { odn: { ver: 1, ord: 1, sp: 2 /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too): two 1:8s, as this test was made */, ...of(n) } } }); }; assert.equal(d(0).runs[0].cores, 72); assert.equal(d(12).runs[0].cores, 144);
});
