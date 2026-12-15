/* Regression test (found 2026-12-14 in the Dec 14 app scan, item C9; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a cable label moved (or turned, coloured, its words edited, hidden) on the Drawing went back to where the plan puts it, as it
     was, once its span's cable was given another type: its id was its words with its span (cab:PROPOSED 12C FIG-8 AE|s6|s7), so new words made it
     another item and its edits were left behind.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part C, item 9).
   Checked here, with the plan builder (dxftpl.js) and a made-up job, Standard and Tidy labels: a label's id is its span and its place there
   (LINE i, or its RUN), so its edits stay when its cable type changes; edits kept under the ids of before 7.57 (as a project saved by an older app
   has them: its place, its arrow's point, turn, style, words, hiding, draw order, its place kept) give the very same plan as under the ids now,
   and the plan says which it renamed (report.idsMoved) for the app to rename its own once.
   Run: node --test tests/regression/cable-label-type.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, SEED_SQ, madeUpJob, entsOf, g1, dxfTexts, apart, by } = require('./_plan.cjs');

const SPAN = ['s6', 's7'], OLD = 'PROPOSED 12C FIG-8 AE|s6|s7', NEW = 'LINE 1|s6|s7', OLD2 = 'PROPOSED 12C FIG-8 AE|s2|s3', NEW2 = 'LINE 1|s2|s3';
/** The made-up job with the span s6–s7's cable given another type (24 cores: other words on its label). */
const retyped = (j) => { j.spans = j.spans.map((s) => (s.ia === SPAN[0] && s.ib === SPAN[1] ? { ...s, cable: 'F24', runLbls: ['PROPOSED 24C FIG-8 AE'] } : s)); return j; };

for (const [nm, V] of [['Standard', {}], ['Tidy', { labels: 'tidy' }]]) {
  test(`${nm}: a cable label moved, turned, coloured and given other words keeps them when its cable type changes`, () => {
    const r0 = T.build(SEED_SQ, madeUpJob(V)), c = by(r0.report.movable, `cab:${NEW}`);
    assert.ok(c, `its id is its span and its place there: ${r0.report.movable.filter((m) => m.kind === 'cable').map((m) => m.id)}`);
    const id = c.id, at = [c.box[0] - c.anchor[0] + 6, c.box[1] - c.anchor[1] - 9];
    const ed = { cabPin: { [NEW]: { at, rot: 30 } }, style: { [id]: { color: 3 } }, text: { [id]: ['DEMO CABLE LABEL'] } };
    const a = T.build(SEED_SQ, madeUpJob({ ...V, ...ed })), b = T.build(SEED_SQ, retyped(madeUpJob({ ...V, ...ed })));
    const A = by(a.report.movable, id), B = by(b.report.movable, id);
    assert.ok(B, `the same item after the type change: ${b.report.movable.filter((m) => m.kind === 'cable').map((m) => m.id)}`);
    assert.equal(B.how, 'by hand', 'still placed by hand'); assert.notEqual(B.name, A.name, 'its words changed with the type');
    assert.ok(Math.hypot(B.box[0] - A.box[0], B.box[1] - A.box[1]) < 0.01 && apart(B.box[4], 30) < 0.01, `where it was put, turned (${B.box} / ${A.box})`);
    const E = entsOf(b.text), tx = B.handles.map((h) => E.get(h)).filter((e) => e && /^(TEXT|MTEXT)$/.test(e.type));
    assert.ok(tx.length && tx.every((e) => g1(e, 62) === '3' || /^\s*3$/.test(g1(e, 62) || '')), 'its colour');
    assert.deepEqual(dxfTexts(b.text, B).map((x) => x.s), ['DEMO CABLE LABEL'], 'its words as edited');
    assert.equal(b.report.idsMoved, undefined, 'nothing renamed');
  });

  test(`${nm}: edits kept under the ids of before 7.57 give the same plan as under the ids now, and the plan says what it renamed`, () => {
    const r0 = T.build(SEED_SQ, madeUpJob(V)), c = by(r0.report.movable, `cab:${NEW}`), L0 = r0.report.lock;
    const lockOld = { ...L0, at: Object.fromEntries(Object.entries(L0.at).map(([k, v]) => [k === `cab:${NEW}` ? `cab:${OLD}` : k, v])) }; // (its place kept, as an older app kept it)
    const mk = (o, n, o2, n2) => ({ cabPin: { [o]: { at: [c.box[0] - c.anchor[0] + 4, c.box[1] - c.anchor[1] + 7], rot: 12 }, [o2]: { at: [0, 6], rot: 0 } },
      pins: { [`cab:${o}`]: { tip: 0.3 } }, style: { [`cab:${o}`]: { color: 3, h: 1.4 } }, text: { [`cab:${o}`]: ['DEMO WORDS'] }, hide: [`cab:${o2}`], order: [{ id: `cab:${o}`, op: 'back' }],
      lock: n === NEW ? L0 : lockOld });
    const now = T.build(SEED_SQ, madeUpJob({ ...V, ...mk(NEW, NEW, NEW2, NEW2) })), old = T.build(SEED_SQ, madeUpJob({ ...V, ...mk(OLD, OLD, OLD2, OLD2) }));
    assert.ok(old.text === now.text, 'the same DXF');
    assert.deepEqual(old.report.idsMoved, { [`cab:${OLD}`]: `cab:${NEW}`, [`cab:${OLD2}`]: `cab:${NEW2}` }, 'each id renamed once');
    assert.equal(now.report.idsMoved, undefined, 'the ids now: nothing to rename');
    assert.deepEqual(Object.keys(old.report.lock.at).filter((k) => k.startsWith('cab:') && /PROPOSED/.test(k)), [], 'the places kept given back under the ids now');
    const M = by(old.report.movable, `cab:${NEW}`); assert.equal(M.how, 'by hand'); assert.ok(by(old.report.movable, `cab:${NEW2}`).hidden, 'the other one hidden');
    // an id of no span stays as it is (the plan as without it)
    const ghost = T.build(SEED_SQ, madeUpJob({ ...V, cabPin: { 'NOTHING|x1|x2': { at: [1, 1], rot: 0 } } }));
    assert.ok(ghost.text === r0.text && ghost.report.idsMoved === undefined, 'an id of no span: nothing renamed');
  });
}

test('keysNow and idsRename (what the app renames with): the Drawing\'s tools renamed, nothing else touched', () => {
  const J = madeUpJob({ pins: { [`cab:${OLD}`]: { at: [1, 2] }, 'lbl:s3': { rot: 9 } }, style: { [`cab:${OLD}`]: { color: 2 }, [`cab:${NEW}`]: { color: 5 } }, hide: [`cab:${OLD}`, 'num:s4'], order: [{ id: `cab:${OLD}`, op: 'front' }, { id: 'lbl:s3', op: 'back' }] });
  const K = T.keysNow(J);
  assert.deepEqual(K.moved, { [`cab:${OLD}`]: `cab:${NEW}` });
  assert.deepEqual(K.job.pins, { 'lbl:s3': { rot: 9 }, [`cab:${NEW}`]: { at: [1, 2] } });
  assert.deepEqual(K.job.style, { [`cab:${NEW}`]: { color: 5 } }, 'one under both: the new one\'s');
  assert.deepEqual(K.job.hide, [`cab:${NEW}`, 'num:s4']); assert.deepEqual(K.job.order, [{ id: `cab:${NEW}`, op: 'front' }, { id: 'lbl:s3', op: 'back' }]);
  assert.equal(K.job.pts, J.pts, 'the rest as given'); assert.deepEqual(J.style, { [`cab:${OLD}`]: { color: 2 }, [`cab:${NEW}`]: { color: 5 } }, 'the job given is not changed');
  const tools = { pins: null, style: { [`cab:${OLD}`]: { color: 2 } }, styleKind: null, poleAt: null, text: null, notes: null, order: null, hide: [`cab:${OLD}`] };
  assert.deepEqual(T.idsRename(tools, K.moved), { ...tools, style: { [`cab:${NEW}`]: { color: 2 } }, hide: [`cab:${NEW}`] });
  const plain = madeUpJob({}); assert.equal(T.keysNow(plain).job, plain, 'no edits: the very same job'); assert.equal(T.idsRename(plain, {}), plain);
});
