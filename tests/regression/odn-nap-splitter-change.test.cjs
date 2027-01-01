/* Regression: a NAP of 16 ports has two 1:8s (Version 1) or one 1:16 (Version 2), and the user can change it to the other: each splitter needs a light of its own, so two 1:8s take
   two outputs of the LCP's 1:4 (and a second fiber where the NAP is on another pole), one 1:16 takes one and leaves the other output capped. The loss budget, the counts and both
   drawings follow. A NAP nobody changed stays as it was.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78. The owner (photo 4): "is there a way wherein user can change the splitter used from 2pcs of 1:8 into 1pc of 1:16? or vice versa?"
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): a NAP 1x16 is one 1:16 in Version 1 too. The network of Version 1 here is one set on two 1:8s (sp: 2), as they all were; the words say what is in the box.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with the made-up networks of both versions. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H2 = require('./_odnspl.cjs'), H1 = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs'), path = require('node:path');
const LS = require(path.join(H2.root, 'modules/odn/loss.js')), O = require(path.join(H2.root, 'modules/odn/odn.js')), VIEWS = ['sld', 'detailed'];
const draw = (H, S, A) => H.draw(null, VIEWS, S ? { split: S } : {}, A || {}), of = (B, id) => B.naps.find((z) => z.id === id), key = (B, id) => of(B, id).key;
/** What an LCP's four outputs feed, with the fiber (0: on its own pole). */
const outs = (B, id) => { const l = B.lcps.find((q) => q.id === id); return [1, 2, 3, 4].map((n) => (l.outs[n].cap ? 'capped' : `${B.nap[l.outs[n].to].id} F${l.outs[n].f}`)); }, bad = (B) => B.issues.filter((x) => x.bad).map((x) => x.t);
const count = (D, re) => D.sheets.flatMap(H2.texts).filter((w) => re.test(w)).length, loss = (B, id) => LS.trace(B, key(B, id)).split;

test('Version 1: a NAP on one 1:16 takes one output; the other is capped; back again as it was', () => {
  const D0 = draw(H1), B0 = D0.B; assert.deepEqual(outs(B0, 'L901'), ['L901_N02 F1', 'L901_N02 F2', 'L901_N01 F0', 'L901_N01 F0']); assert.deepEqual(loss(B0, 'L901_N02'), [4, 8]);
  /* the N02, on another pole: on F1 alone; the N01, in the LCP's own box: output 4 */
  const S2 = H1.X.setSplit(B0, key(B0, 'L901_N02'), 1), D2 = draw(H1, S2.split, S2.A); assert.deepEqual(S2.split, { [key(B0, 'L901_N02')]: 1 }); assert.deepEqual(outs(D2.B, 'L901'), ['L901_N02 F1', 'capped', 'L901_N01 F0', 'L901_N01 F0']);
  const S1 = H1.X.setSplit(B0, key(B0, 'L901_N01'), 1), D1 = draw(H1, S1.split, S1.A); assert.deepEqual(outs(D1.B, 'L901'), ['L901_N02 F1', 'L901_N02 F2', 'capped', 'L901_N01 F0']);
  for (const [D, id] of [[D2, 'L901_N02'], [D1, 'L901_N01']]) { assert.deepEqual(loss(D.B, id), [4, 16]); assert.deepEqual(bad(D.B), bad(B0)); assert.deepEqual(C.problems(D), []); assert.equal(of(D.B, id).split, 1); assert.equal(of(D.B, id).size, 16, 'still 16 ports');
    const DT = D.sheets.filter((q) => q.head === 'SPLICING DETAILS'); assert.equal(DT.flatMap(H1.texts).filter((w) => w === '1:16').length - DT.length, 1, 'one 1:16 on the detailed splicing (and one in the legend of each sheet)'); assert.equal(count(D, /^1:8$/), count(D0, /^1:8$/) - 2 - DT.length, 'its two 1:8s are gone (and the 1:8 in each legend is a 1:16 now)'); assert.ok(D.sheets.filter((s) => s.head === 'SINGLE LINE DIAGRAM').flatMap(H1.texts).includes('16 PORTS, 1:16'), 'said on the single line'); assert.equal(count(D, /^DNAP$/), count(D0, /^DNAP$/) - 1); }
  const back = H1.X.setSplit(D2.B, key(B0, 'L901_N02'), 2); assert.deepEqual(back.split, {}, 'the version’s own way: nothing kept'); assert.deepEqual(outs(draw(H1, back.split, back.A).B, 'L901'), outs(B0, 'L901'));
});
test('Version 2: a NAP on two 1:8s takes a second free output and a spare fiber; with none free, said', () => {
  const D0 = draw(H2), B0 = D0.B; assert.deepEqual(outs(B0, 'L902'), ['L902_N02 F1', 'L902_N03 F2', 'capped', 'L902_N01 F0']); assert.deepEqual(loss(B0, 'L902_N02'), [4, 16]);
  const S = H2.X.setSplit(B0, key(B0, 'L902_N01'), 2), D = draw(H2, S.split, S.A); assert.deepEqual(outs(D.B, 'L902'), ['L902_N02 F1', 'L902_N03 F2', 'L902_N01 F0', 'L902_N01 F0']); assert.deepEqual(loss(D.B, 'L902_N01'), [4, 8]); assert.deepEqual(bad(D.B), []); assert.deepEqual(C.problems(D), []);
  assert.equal(count(D, /^1:8$/) - count(D0, /^1:8$/), 2, 'its two 1:8s on the detailed splicing'); assert.equal(count(D, /^1:16$/), count(D0, /^1:16$/) - 1); assert.ok(D.sheets.some((s) => H2.texts(s).includes('NAP 2 × 1:8')), 'counted apart');
  /* one on another pole: a fiber of its own for the second */
  const F = H2.X.setSplit(B0, key(B0, 'L902_N03'), 2), E = draw(H2, F.split, F.A), O2 = outs(E.B, 'L902').filter((t) => /N03/.test(t)); assert.equal(O2.length, 2); assert.equal(new Set(O2).size, 2, `two fibers: ${O2.join(' and ')}`); assert.deepEqual(bad(E.B), []); assert.deepEqual(C.problems(E), []);
  /* L901 feeds four NAPs: no output is left */
  const G = H2.X.setSplit(B0, key(B0, 'L901_N02'), 2), K = draw(H2, G.split, G.A); assert.deepEqual(outs(K.B, 'L901'), outs(B0, 'L901'), 'nobody loses its light'); assert.equal(bad(K.B).length, 1); assert.match(bad(K.B)[0], /^L901_N02: one of its two 1:8s has no light/); assert.deepEqual(C.problems(K), []);
  assert.equal(count(K, /^NO$/), 2, 'said in its box on both drawings');
});
test('what an export locked and what was set by hand stay where they are', () => {
  for (const [H, n] of [[H1, 1], [H2, 2]]) {
    const B0 = draw(H).B, S0 = H.X.lock(B0), m = { lock: S0.odn }, L = (split, A) => H.draw(null, VIEWS, { ...m, split }, A || S0.A || {}).B, B1 = L({}); const id = 'L902_N01', S = H.X.setSplit(B1, key(B1, id), n), B2 = L(S.split, S.A);
    B0.lcps.forEach((l) => [1, 2, 3, 4].forEach((k) => { const a = l.outs[k], b = B2.lcp[l.key].outs[k]; if (a.to && B0.nap[a.to].id !== id) assert.deepEqual([b.to, b.f], [a.to, a.f], `${l.id}, output ${k}`); })); assert.equal(of(B2, id).from.length, n);
  }
  /* the two outputs by hand, then one 1:16: the first is kept, the other is let go */
  const B0 = draw(H1).B, l = B0.lcps.find((q) => q.id === 'L901').key, A = H1.X.setOut(B0, l, 2, key(B0, 'L901_N02')) || {}, B1 = draw(H1, null, A).B, S = H1.X.setSplit(B1, key(B1, 'L901_N02'), 1); assert.equal(of(draw(H1, S.split, S.A).B, 'L901_N02').from.length, 1);
});
test('the setting: only 1 or 2, only a NAP of 16 ports; every single change drawn clean', () => {
  const m = (v, s) => ({ odn: { ver: v, split: s } }); assert.deepEqual([O.splitsOf({ odn: { ver: 1, sp: 2 } }, 'a:1', 16) /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too) */, O.splitsOf(m(2), 'a:1', 16), O.splitsOf(m(1), 'a:1', 8), O.splitsOf(m(2, { 'a:1': 2 }), 'a:1', 8), O.splitsOf(m(2, { 'a:1': 7 }), 'a:1', 16), O.splitsOf(null, '', 16)], [2, 1, 1, 1, 1, 1]);
  for (const [H, n] of [[H1, 1], [H2, 2]]) { const big = draw(H).B.naps.filter((z) => z.size > 8).map((z) => z.key); for (const s of [...big.map((k) => [k]), big]) assert.deepEqual(C.problems(draw(H, Object.fromEntries(s.map((k) => [k, n])))), [], s.join()); }
});
