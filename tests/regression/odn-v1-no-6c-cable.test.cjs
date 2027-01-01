/* What the owner asked (24 Dec 2026): "there is no 6C fiber right now. 12C light cable is the smallest as of now. 6C is not an endstate fiber (6c was previously used but not now)."
   - Version 1: a leg, a branch and a second cable are 12C; the ODF ports stay six a leg (F2 to F6 its LCPs), F7 to F12 of the cable are spares;
   - nothing the app makes is smaller than 12C: Auto design, Link like a planner, a KMZ whose cables say 6C or nothing; the detailed splicing draws the six fibers and the spares on one line;
   - a plan drawn in 6C before reads as it did (the same cables, numbers, ports and splices), and changing its cables to 12C changes none of them.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const V = require('./_odnv1.cjs'), O = require('../../app/modules/odn/odn.js'), K = require('../../app/modules/odn/kmz.js'), C = require('../../app/core.js'), M = { odn: { ver: 1 } };
/** What the numbers, the ports and the splices of a network are, without its cables' sizes. */
const said = (B) => ({ legs: B.legs.map((g) => [g.no, g.f0, g.keys]), lcps: B.lcps.map((l) => [l.key, l.id, l.f, l.feed.port, V.outs(B, l.key)]), joints: B.joints.map((j) => [j.fid, j.up, j.pairs]), naps: B.naps.map((z) => [z.id, z.lcp, z.n]), bad: V.bad(B) });

test('Version 1: legs, branches and second cables of 12C, six ODF ports a leg, five LCPs on F2 to F6', () => {
  const U = O.setOf(M).rules; assert.deepEqual([U.legCores, U.second, U.legFibers, U.feed, U.perLeg], [12, 12, 6, 2, 5]); assert.equal(O.setOf({ odn: { ver: 2 } }).rules.legCores, 12);
  const B = V.plan(); assert.deepEqual(B.cables.map((c) => c.cores), [72, 12, 12, 12, 12]); assert.deepEqual(V.bad(B), []); assert.deepEqual(B.legs.map((g) => g.f0), [0, 6]);
  const none = V.plan({ leg: 0 }); assert.ok(none.cables.filter((c) => c.role !== 'feeder').every((c) => c.cores === 12), 'a cable with no size is taken as the smallest');
});
test('a plan drawn in 6C reads as it did, and as 12C it keeps every number, port and splice', () => {
  const a = V.plan({ leg: 6 }), b = V.plan(); assert.deepEqual(a.cables.map((c) => c.cores), [72, 6, 6, 6, 6]); assert.deepEqual(said(a), said(b)); assert.equal(a.lcps.length, 5);
  /* a 12C that carried two legs of 6C stays what carries them */
  const P = (id, x, y, more) => [id, x, y, more], N1 = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, clo = { closure: true, closureId: 'CL-09', boq: { clo: '12C', cloSt: 'New' } };
  const G = V.net({ no: ['r2', 'r3', 'r4', 'r5'], pts: [P('k1', 180, 60, clo), P('k2', 180, 120, clo), P('m1', 220, 60, N1), P('m2', 220, 120, N1)], runs: [{ fid: 'c1', n: 7, size: 12, ex: false, cid: '', path: ['f3', 'k1', 'k2'] }, { fid: 'l1', n: 8, size: 6, ex: false, cid: '', path: ['k1', 'm1'] }, { fid: 'l2', n: 9, size: 6, ex: false, cid: '', path: ['k2', 'm2'] }] }), T = O.tree(G, M);
  assert.deepEqual(T.legs.map((g) => g.fid), ['l1', 'l2']);
});
test('a KMZ whose cables say 6C, or nothing, is taken in as 12C; the names of the other sizes as they say', () => {
  assert.deepEqual([['S1', 'CABLE'], ['PROPOSED 6C AE SUB-FEEDER 1', ''], ['6F', 'CABLE'], ['SUB-FEEDER 3', ''], ['24C', 'CABLE'], ['MAIN FEEDER 1', 'MAIN 1']].map(([n, f]) => K.coresOf(n, f, 12, true)), [12, 12, 12, 12, 24, 72]);
});
test('the drawings: the sub-feeder is written as a 12F, its six fibers one by one and F7 to F12 on one line; no 6F is left on a sheet', () => {
  const { sheets } = V.draw({}, ['sld', 'detailed']), W = sheets.flatMap(V.texts); assert.ok(W.includes('SUB-FEEDER 1_12F') && W.some((t) => /^F7-12$/.test(t)), W.filter((t) => /F7/.test(t)).slice(0, 4).join()); assert.deepEqual(W.filter((t) => /_6F|\b6C\b/.test(t)), []);
  for (let f = 1; f <= 6; f++) assert.ok(W.includes(`F${f}`), `F${f}`);
});
test('the cable list keeps the 6C for the plans that have it, marked as not offered', () => { assert.equal(C.CABLES.L6.odn, 1); assert.equal(Object.values(C.CABLES).filter((c) => !c.odn).reduce((m, c) => Math.min(m, c.cores), 999), 12); });
