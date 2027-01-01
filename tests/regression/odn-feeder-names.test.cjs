/* Regression: an ODN cable is named FEEDER or SUB-FEEDER with a number, from the route.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D3): "PROPOSED 72C AE FEEDER 1", "PROPOSED 12C AE SUB-FEEDER 2".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the made-up network (_odnnet.cjs): FEEDER 1 from the OLT site, SUB-FEEDER 1 and 2 the legs from the OLT on, SUB-FEEDER 3 the first LCP's second
   cable; the same whichever way and in whichever order the cables were drawn; a feeder drawn in two RUNs is one feeder; a cable's own ID comes before its
   number; a cable on no feeder has no name and a note says so. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const O = require('../../app/modules/odn/odn.js'), { net } = require('./_odnnet.cjs');
const names = (P) => O.names(O.tree(P, {}), P.runs), kinds = (T) => T.notes.map((n) => n.k);

test('the made-up network: FEEDER 1, SUB-FEEDER 1 to 3', () => { assert.deepEqual(names(net()), { r1: 'FEEDER 1', r2: 'SUB-FEEDER 1', r3: 'SUB-FEEDER 2', r4: 'SUB-FEEDER 3' }); });
test('drawn the other way round and in another order: the same names', () => {
  const P = net(); P.runs.forEach((r) => { r.path.reverse(); r.n = 5 - r.n; }); assert.deepEqual(names(P), { r1: 'FEEDER 1', r2: 'SUB-FEEDER 1', r3: 'SUB-FEEDER 2', r4: 'SUB-FEEDER 3' });
});
test('a feeder drawn in two RUNs is one feeder; a second feeder is FEEDER 2', () => {
  const P = net({ no: ['r1'], pts: [['g1', -60, 0], ['g2', -120, 0]], runs: [{ fid: 'x1', n: 6, size: 72, path: ['olt', 'f1', 'f2'], cid: '' }, { fid: 'x2', n: 7, size: 72, path: ['f2', 'f3', 'f4'], cid: '' }, { fid: 'x3', n: 8, size: 48, path: ['olt', 'g1', 'g2'], cid: '' }] }), n = names(P);
  assert.deepEqual([n.x1, n.x2, n.x3, n.r2, n.r3], ['FEEDER 1', 'FEEDER 1', 'FEEDER 2', 'SUB-FEEDER 1', 'SUB-FEEDER 2']);
});
test('a cable with an ID of its own: the ID, then its feeder number (where CORE and ACCESS have -L1)', () => { const P = net(); P.runs[0].cid = 'DEMO-1234'; assert.equal(names(P).r1, 'DEMO-1234 FEEDER 1'); });
test('a cable that touches no feeder: no name, and a note says so; no OLT site: a note says so', () => {
  const P = net({ pts: [['z1', 900, 900], ['z2', 960, 900]], runs: [{ fid: 'z', n: 9, size: 12, path: ['z1', 'z2'], cid: '' }] }), T = O.tree(P, {}); assert.equal(O.names(T, P.runs).z, ''); assert.ok(kinds(T).includes('apart')); assert.ok(!kinds(T).includes('noolt'));
  const Q = net(); Q.records[0].siteKind = 'Tower'; const U = O.tree(Q, {}); assert.ok(kinds(U).includes('noolt')); assert.equal(O.names(U, Q.runs).r1, 'FEEDER 1', 'the site taken as the OLT');
});
test('a feeder too small for its legs: a note, nothing stopped', () => { const P = net(); P.runs[0].size = 12; const T = O.tree(P, {}); assert.match(T.notes.find((n) => n.k === 'cores').t, /FEEDER 1 is 12C and carries 2 legs: 24 fibers/); assert.equal(T.lcps.length, 3); });
