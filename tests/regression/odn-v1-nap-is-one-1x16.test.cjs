/* Regression test. The owner, 29 Dec 2026 (photos 5 to 8): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8.. it should not be. it should be 1:16 only." The pole's record and the plan said NAP 1x16;
   the splicing of a Version 1 project drew a DNAP with two 1:8s on outputs 3 and 4 of the 1:4.
   Found: 2026-12-29. Fixed in: Beta 7.83 / 2.45.85.
   The rule (the owner's choice: in ALL Version 1 projects, also the ones there already): a NAP 1x16 is one 1:16, on one output: on the pole, the plan, both drawings, the loss budget, the BOQ and the KMZ. An LCP feeds up to four
   NAPs. One set by hand on two 1:8s (or a project with two in every new box, sp: 2) stays so and is drawn and counted so.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnv1.cjs, _odntown.cjs).
   Run: node --test tests/regression/odn-v1-nap-is-one-1x16.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), V = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs'), W = require('./_odntown.cjs');
const O = require(path.join(V.root, 'modules/odn/odn.js')), LS = require(path.join(V.root, 'modules/odn/loss.js')), L = require(path.join(V.root, 'modules/odn/link.js')), X = V.X, NOW = { sp: undefined }, bare = { odn: { ver: 1, nap: 16 } };
const T = (D, head) => D.sheets.filter((s) => s.head === head).flatMap(V.texts), n = (A, w) => A.filter((t) => t === w).length;

test('a project of before, nothing set: every NAP 1x16 is on one output of its 1:4, one 1:16; nothing left dark, the capped outputs are said', () => {
  const B = V.plan(null, NOW), o = Object.fromEntries(B.T.lcps.map((l) => [l.id, V.outs(B, l.key)])); assert.deepEqual(o, { L901: 'N02 F1 r4, cap, cap, N01', L902: 'N02 F1 r2, cap, cap, N01', L903: 'N02 F1 r5, cap, cap, N01', L904: 'N02 F1 r2, cap, cap, N01', L906: 'N02 F1 r3, cap, cap, N01' });
  assert.ok(B.naps.every((z) => z.split === 1 && z.from.length === 1)); assert.deepEqual(V.bad(B), []); assert.deepEqual(B.T.naps.map((z) => [z.id, z.n]), V.plan().T.naps.map((z) => [z.id, z.n]), 'the numbers are as they were');
  assert.deepEqual(LS.trace(B, B.naps.find((z) => z.id === 'L902_N01').key).split, [4, 16]); const q = O.qty({ records: V.net().records, runs: [] }, bare); assert.deepEqual([q.s4, q.s8, q.s16], [5, 2, 8], 'the BOQ');
});
test('both drawings say 1:16, no DNAP and no 1:8 but in the boxes of 8 ports', () => {
  const D = V.draw(null, ['sld', 'detailed'], NOW), s = T(D, 'SINGLE LINE DIAGRAM'), d = T(D, 'SPLICING DETAILS'); assert.deepEqual(C.problems(D), []); assert.equal(n(d, 'DNAP'), 0); assert.equal(n(s, '16 PORTS, 1:16'), 8); assert.equal([...s, ...d].filter((w) => /2 × 1:8|TWO 1:8/.test(w)).length, 0);
  const sheets = D.sheets.filter((q) => q.head === 'SPLICING DETAILS').length; assert.equal(n(d, '1:16') - sheets, 8, 'eight boxes of 16 ports (and the legends)'); assert.equal(n(d, '1:8'), 2, 'the two boxes of 8 ports'); assert.equal(s[s.indexOf('NAP 1:16') + 1], '8', 'counted');
});
test('one set by hand on two 1:8s stays: on the drawings, in the counts, the loss budget and the BOQ', () => {
  const key = V.plan(null, NOW).naps.find((z) => z.id === 'L902_N01').key, m = { ...NOW, split: { [key]: 2 } }, D = V.draw(null, ['sld', 'detailed'], m), s = T(D, 'SINGLE LINE DIAGRAM'), d = T(D, 'SPLICING DETAILS'), z = D.B.nap[key]; assert.deepEqual([z.split, z.from.map((q) => q.out).sort()], [2, [3, 4]]); assert.deepEqual(C.problems(D), []);
  assert.equal(n(s, '16 PORTS, 2 × 1:8'), 1); assert.equal(n(s, '16 PORTS, 1:16'), 7); assert.equal(n(d, 'DNAP'), 1); assert.ok(d.includes('DNAP: TWO 1:8, 16 PORTS'), 'in the legend'); assert.deepEqual(LS.trace(D.B, key).split, [4, 8]); const q = O.qty({ records: V.net().records, runs: [] }, { odn: { ver: 1, nap: 16, split: { [key]: 2 } } }); assert.deepEqual([q.s4, q.s8, q.s16], [5, 4, 7]);
});
test('four NAPs along a sub-feeder: one LCP, L901_N01 to L901_N04, on outputs 4, 1, 2 and 3; none on the light of the next LCP', () => {
  const go = (o, ids, sp) => { const m = { odn: { ver: 1, nap: 16, ord: 1, ...(sp ? { sp } : {}) } }, D = L.design(W.nap(W.town(o), ids), { meta: m }); return { D, B: X.plan(D.P, m, {}) }; }, bad = (B) => B.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t);
  const a = go({ nx: 1, ny: 2 }, ['s1_1', 's1_3', 's1_5', 's1_7']); assert.deepEqual(a.B.lcps.map((l) => [l.id, V.outs(a.B, l.key).replace(/ F\d+ [^,\s]+/g, '')]), [['L901', 'N02, N03, N04, N01']]); assert.deepEqual(bad(a.B), []); assert.equal(go({ nx: 1, ny: 2 }, ['s1_1', 's1_3', 's1_5', 's1_7'], 2).B.lcps.length, 2, 'on two 1:8s each: two');
  const b = go({ nx: 1, ny: 6 }, ['s1_1', 's1_2', 's1_3', 's1_4', 's1_6', 's1_7', 's1_8', 's1_9']); assert.equal(b.B.lcps.length, 2, 'eight NAPs on one road'); assert.deepEqual(bad(b.B), []); assert.ok(b.B.lcps.every((l) => l.naps.length === 4)); require(path.join(V.root, 'modules/splice/splice.js')); const SP = globalThis.Splice; assert.deepEqual(C.problems({ SP, sheets: SP.build(X.recompute({ ...b.D.P, title: { sign: [] } }, { odn: { ver: 1, nap: 16, ord: 1 } }, { A: {} }).model, ['sld', 'detailed']).sheets }), []);
});
