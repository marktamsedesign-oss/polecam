/* What the owner asked (24 Dec 2026, with a Version 1 plan, KMZ and splicing details as references): "using this samples, can you create a sample that this app compatible?"
   Version 1 of ODN, as the references show it:
   - MAIN FEEDER n; from its closures SUB-FEEDER n, a 12C light cable, with its branches (SUB-FEEDER 1 BRANCH 1, the reference's S1B1). A sub-feeder is one leg: six ODF fibers,
     F1 spare, F2 to F6 one LCP each; the LCPs L901 to L905 on leg 1 (a branch's LCPs are the leg's own), L906 on on leg 2.
   - An LCP (1:4) sits with its N01: outputs 3 and 4 feed the N01's own two 1:8s; outputs 1 and 2 go on F1 and F2 of the cable to the N02. A NAP of 8 ports is one 1:8.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Changed on purpose in beta 7.75: the owner: "there is no 6C fiber right now. 12C light cable is the smallest as of now". A leg's cable is 12C; its ODF ports stay six.
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8 ... it should be 1:16 only": one 1:16 in Version 1 too (odn-v1-nap-is-one-1x16.test.cjs);
   this test's network is one set on two 1:8s, as they all were before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const V = require('./_odnv1.cjs'), O = require(path.join(V.root, 'modules/odn/odn.js')), V1 = { odn: { ver: 1 } }, V2 = { odn: { ver: 2 } };
const lcps = (T) => T.lcps.map((l) => `${l.id} F${l.f} ODF ${l.odf}`), naps = (T) => T.naps.map((z) => `${z.id} ${z.size}`);

test('the cables: a main feeder, a sub-feeder per leg, its branches; the LCPs on F2 to F6 of their leg, a branch\'s LCP on the leg\'s own fibers; N01 with its LCP, N02 after it', () => {
  const T = O.tree(V.net(), V1); assert.deepEqual(T.cables.map((c) => `${c.name} ${c.cores}C`), ['MAIN FEEDER 1 72C', 'SUB-FEEDER 1 12C', 'SUB-FEEDER 1 BRANCH 1 12C', 'SUB-FEEDER 1 BRANCH 2 12C', 'SUB-FEEDER 2 12C']);
  assert.equal(T.legs.length, 2, 'a branch is no leg of its own'); assert.deepEqual(lcps(T), ['L901 F2 ODF 2', 'L902 F3 ODF 3', 'L903 F4 ODF 4', 'L904 F5 ODF 5', 'L906 F2 ODF 8']);
  assert.deepEqual(naps(T), ['L901_N01 16', 'L901_N02 16', 'L902_N01 16', 'L902_N02 16', 'L903_N01 16', 'L903_N02 16', 'L904_N01 8', 'L904_N02 8', 'L906_N01 16', 'L906_N02 16']); assert.deepEqual(T.notes, []);
});
test('the same network on Version 2 is not this one: its rules stay apart (12 fibers a leg, four NAPs an LCP), and a rule changed on one version does not change the other', () => {
  assert.equal(O.setOf(V1).rules.legFibers, 6); assert.equal(O.setOf(V2).rules.legFibers, 12); assert.equal(O.setOf(V1).rules.napsPerLcp, 4); assert.equal(O.setOf({ odn: { ver: 1, sp: 2 } }).rules.napsPerLcp, 2); /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too) */ assert.equal(O.setOf(V2).rules.napsPerLcp, 4);
  const m = { odn: { ver: 1, rules1: { no0: 951 } } }; assert.equal(O.setOf(m).rules.no0, 951); assert.equal(O.setOf({ odn: { ...m.odn, ver: 2 } }).rules.no0, 901); assert.equal(O.tree(V.net(), m).lcps[0].id, 'L951');
});
test('the splicing: outputs 1, 2 on F1, F2 to the N02 (on the leg or on its branch); outputs 3, 4 into the N01\'s own two 1:8s; 8 ports: one 1:8, on output 4; nothing to put right', () => {
  const B = V.plan(), o = Object.fromEntries(B.T.lcps.map((l) => [l.id, V.outs(B, l.key)]));
  assert.deepEqual(o, { L901: 'N02 F1 r4, N02 F2 r4, N01, N01', L902: 'N02 F1 r2, N02 F2 r2, N01, N01', L903: 'N02 F1 r5, N02 F2 r5, N01, N01', L904: 'N02 F1 r2, cap, cap, N01', L906: 'N02 F1 r3, N02 F2 r3, N01, N01' });
  assert.deepEqual(V.bad(B), []); assert.ok(B.issues.some((x) => x.k === 'cap' && /L904: outputs 2, 3/.test(x.t)), 'the outputs with no NAP are said');
  const n = Object.fromEntries(B.splices.map((x) => [x.name, x.n])); assert.equal(n['CL-01'], 4, 'four LCPs of leg 1 spliced at its closure'); assert.equal(n['CL-02'], 1); assert.equal(n['DP-A2'], 5, 'the LCP\'s fiber, two on to the N02, two to its own 1:8s'); assert.equal(n['DP-A5'], 3, 'the N02\'s two and the branch\'s one');
});
test('an N01 with no N02: outputs 1, 2 capped and said; a third NAP of an LCP is said, never drawn as if it fitted', () => {
  const B = V.plan({ no: ['r4'] }), l = B.T.lcps.find((x) => x.id === 'L901'); assert.equal(V.outs(B, l.key), 'cap, cap, N01, N01'); assert.ok(B.issues.some((x) => /L901: outputs 1, 2/.test(x.t)));
  const T = O.tree(V.net({ pts: [['b4', 260, 200, { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }]], runs: [{ fid: 'r6', n: 6, size: 12, ex: false, cid: '', path: ['b3', 'b4'] }] }), { odn: { ver: 1, sp: 2 } }); assert.ok(T.notes.length > 0, 'said'); assert.ok(T.notes.some((x) => /L906/.test(x.t)), T.notes.map((x) => x.t).join(' / '));
});
test('a sixth LCP on a sub-feeder has no fiber left: said', () => {
  const N1 = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, T = O.tree(V.net({ pts: [['x1', 120, 400, N1], ['x2', 120, 450, N1]], runs: [{ fid: 'r7', n: 7, size: 12, ex: false, cid: '', path: ['a7', 'x1', 'x2'] }] }), V1);
  assert.ok(T.notes.some((x) => /SUB-FEEDER 1/.test(x.t)), T.notes.map((x) => x.t).join(' / ') || 'nothing said');
});
