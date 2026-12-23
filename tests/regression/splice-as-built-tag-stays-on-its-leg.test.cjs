/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: on an As-Built single line diagram, an As-Built tag edited by hand at a homing (moved, recoloured, its words changed)
     went to another leg's tag, or was lost, when a leg before it there was set to "Not built yet" or another leg came in: the edit was kept
     by the tag's place among the tags at that homing (tag:<point>:<n>), and that list leaves out the legs not built yet.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E19).
   Run: node --test tests/regression/splice-as-built-tag-stays-on-its-leg.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { SP, MARK, clone } = H;

/** A made-up As-Built network: three new sites (MABINI, DEMO MAGSAYSAY, DEMO NARRA) each with a leg to BALIWAG (the engine's sample "Ask 2"
    with two sites more); states: each leg's (tested, spliced, future) */
function model(states) {
  const m = clone(SP.samples.ask2.model); m.stage = 'built';
  m.points.push({ id: 'm', type: 'site', name: 'DEMO MAGSAYSAY', code: 'DMO181', status: 'new', fdu: 'DMO181_FDU_001', ports: 24 });
  m.points.push({ id: 'n', type: 'site', name: 'DEMO NARRA', code: 'DMO182', status: 'new', fdu: 'DMO182_FDU_001', ports: 24 });
  m.cables.push({ id: 'k6', fid: 'r5', name: '24N-0114-L1', from: 'c1', to: 'm', size: 24, status: 'new', length: 300, used: '' });
  m.cables.push({ id: 'k7', fid: 'r6', name: '24N-0115-L1', from: 'c2', to: 'n', size: 24, status: 'new', length: 400, used: '' });
  m.links = [{ id: 'g1', a: 'k', b: 'l', fibers: 2, state: states[0] }, { id: 'g3', a: 'm', b: 'l', fibers: 2, state: states[1] }, { id: 'g4', a: 'n', b: 'l', fibers: 2, state: states[2] }];
  return m;
}
const sld = (m, E) => SP.build(Object.assign({}, m, { modelSpace: true, edits: { sld: E || {}, det: {} } }), ['sld']).sheets[0].prims;
/** The tags drawn at BALIWAG: { key: words } */
const tagsOf = (P) => { const o = {}; P.forEach((q) => { if (q.k === 'tx' && /^tag:/.test(q.part || '')) (o[q.part] = o[q.part] || []).push(q.s); }); return o; };
const markedWords = (P) => H.words(H.marked(P)).sort();

test('an As-Built tag is named by its homing and the leg\'s other end; an edit on it stays on that leg\'s tag when a leg before it is not built yet', () => {
  const all = model(['spliced', 'tested', 'spliced']);
  assert.deepEqual(tagsOf(sld(all)), { 'tag:l|k': ['SPLICED ONLY', 'FOR FUTURE TESTING'], 'tag:l|m': ['TESTED END TO END'], 'tag:l|n': ['SPLICED ONLY', 'FOR FUTURE TESTING'] }, 'three tags at BALIWAG, each by its leg');
  const E = { 'tag:l|m': MARK };
  assert.deepEqual(markedWords(sld(all, E)), ['TESTED END TO END'], 'the edit on DEMO MAGSAYSAY\'s leg');
  const fut = model(['future', 'tested', 'spliced']), P = sld(fut, E);
  assert.deepEqual(Object.keys(tagsOf(P)).sort(), ['tag:l|m', 'tag:l|n'], 'MABINI\'s leg not built yet: no tag');
  assert.deepEqual(markedWords(P), ['TESTED END TO END'], 'the edit still on DEMO MAGSAYSAY\'s leg, not on DEMO NARRA\'s');
  const P2 = sld(model(['spliced', 'future', 'spliced']), E);
  assert.deepEqual(markedWords(P2), [], 'its own leg not built yet: on no other tag');
  // two legs to the same homing from the same far end are told apart in order (the second ~2); the first never has a number
  const keys = Object.keys(tagsOf(sld(all))); assert.ok(keys.every((k) => SP.partParse(k).kind === 'tag' && SP.partParse(k).id === 'l' && /^[kmn]$/.test(SP.partParse(k).pc)), keys.join(' '));
});

test('a tag edited before 7.57 (tag:<point>:<place>) is read once by the tags as they are then; opened again, nothing changes', () => {
  const m = model(['spliced', 'tested', 'spliced']), E = { sld: { 'tag:l:1': MARK, 'tag:l:9': MARK }, det: {} };
  const r = SP.editsNow(E, m);
  assert.deepEqual(Object.keys(r.E.sld).sort(), ['tag:l:9', 'tag:l|m'], 'place 1 was DEMO MAGSAYSAY\'s: renamed; a place that is no tag now: kept where it is');
  assert.equal(SP.editsNow(r.E, m).n, 0, 'a second time: nothing renamed');
  assert.deepEqual(markedWords(sld(model(['future', 'tested', 'spliced']), r.E.sld)), ['TESTED END TO END'], 'then a leg before it not built yet: on its leg');
  // the made-up project of the app, As-Built: saved by 7.56, its one tag at PINEWOOD EXCHANGE
  const sv = H.saved({ E: { sld: { 'tag:d7site01:0': MARK }, det: {} } }), o = H.open(sv, { stage: 'built' });
  assert.deepEqual(Object.keys(o.E.sld), ['tag:d7site01|d7pp20'], 'by the leg\'s other end, the small cell');
  assert.equal(o.set.ek, 2);
  assert.deepEqual(markedWords(H.prims(o, 'sld')), ['TESTED END TO END']);
  const o2 = H.open(H.again(sv, o), { stage: 'built' }); assert.deepEqual(o2.E, o.E, 'opened again: the same');
});
