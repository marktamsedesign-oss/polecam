/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a text box put on the splicing single line moved by itself: about 2.4 mm when another text box was added, about 0.6 mm
     when a closure was hidden (its place was worked out from the drawing's top and the text boxes' order and count, and kept as an offset).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E15).
   Run: node --test tests/regression/splice-text-box-stays-where-put.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { PIPE, SP } = H;

/* the work recomputed as the One PDF does; then, as the page does on each change and as it opens, a text box with no place of its own
   given the one it is drawn at (before 7.57 the page had no such step: notesAt missing, nothing given) */
const go = (A, E) => H.open(H.saved({ A, E: E || { sld: {}, det: {} }, set: { ek: 2 } }));
const placed = (A, E) => { const r = go(A, E), st = { A: r.A, E: r.E }; return PIPE.notesAt && PIPE.notesAt(st, r.ctx) ? go(st.A, st.E) : r; };
/* where a part is on the single line, in the drawing's units, from PINEWOOD EXCHANGE's symbol (which none of this moves) */
function at(r, k) {
  const b = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['sld']), pl = b.place.sld, S = b.sheets[0].prims;
  const one = (key) => { const Q = S.filter((q) => q.part === key).flatMap((q) => (q.k === 'tx' ? [q.p] : q.pts || [])); assert.ok(Q.length, 'drawn: ' + key); return [Math.min(...Q.map((p) => p[0])), Math.min(...Q.map((p) => p[1]))]; };
  const a = one(k), s = one('sym:d7site01'); return [+((a[0] - s[0]) / pl.s).toFixed(3), +((a[1] - s[1]) / pl.s).toFixed(3)];
}
const T1 = { id: 't1', s: 'DEMO NOTE ONE' }, T2 = { id: 't2', s: 'DEMO NOTE TWO' }, T3 = { id: 't3', s: 'DEMO NOTE THREE' };

test('a text box added and moved by hand stays where it is when another is added, and when a closure is hidden', () => {
  const r1 = placed({ texts: [T1] }, { sld: { 'note:t1': { dx: 10, dy: -3, pl: 1 } }, det: {} }), p1 = at(r1, 'note:t1');
  const r2 = placed({ texts: r1.A.texts.concat([T2]) }, r1.E);
  assert.deepEqual(at(r2, 'note:t1'), p1, 'another text box added: the first stays');
  const p2 = at(r2, 'note:t2');
  const r3 = placed({ texts: r2.A.texts.concat([T3]) }, r2.E);
  assert.deepEqual([at(r3, 'note:t1'), at(r3, 'note:t2')], [p1, p2], 'a third added: the first two stay');
  const r4 = placed({ texts: r3.A.texts, hide: { d7tp20: true } }, r3.E);
  assert.deepEqual([at(r4, 'note:t1'), at(r4, 'note:t2'), at(r4, 'note:t3')], [p1, p2, at(r3, 'note:t3')], 'CL-0720 hidden: none moves');
  const r5 = placed({ texts: r4.A.texts, hide: { d7tp20: true, d7tp12: true } }, r4.E);
  assert.deepEqual([at(r5, 'note:t1'), at(r5, 'note:t2')], [p1, p2], 'CL-0712 hidden too: none moves');
});

test('an older project\'s text box (kept as an offset): drawn where it was, given its place once, then stays', () => {
  const E = { sld: { 'note:t1': { dx: 10, dy: -3, pl: 1, col: { rgb: '#ff00ff', aci: 6 } } }, det: {} };
  const old = go({ texts: [T1, T2] }, E), was = [at(old, 'note:t1'), at(old, 'note:t2')];
  const r = placed({ texts: [T1, T2] }, E);
  assert.deepEqual([at(r, 'note:t1'), at(r, 'note:t2')], was, 'read once: each where it was drawn');
  assert.deepEqual(r.E.sld['note:t1'], E.sld['note:t1'], 'its edit kept (its move, from its place now)');
  const all = (x) => JSON.stringify(SP.build(Object.assign({}, x.model, { modelSpace: true }), ['sld']).sheets[0].prims.map((q) => (q.p || (q.pts || [])[0] || []).map((v) => v.toFixed(2))));
  assert.equal(all(r), all(old), 'the whole drawing exactly as before');
  const h = placed({ texts: r.A.texts, hide: { d7tp20: true } }, r.E);
  assert.deepEqual([at(h, 'note:t1'), at(h, 'note:t2')], was, 'then CL-0720 hidden: they stay');
});
