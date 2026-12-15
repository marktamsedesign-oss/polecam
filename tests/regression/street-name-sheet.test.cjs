/* Regression test (found 2026-12-14 in the Dec 14 app scan, item C3; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a street's name moved (or styled, its words edited, hidden) on the Drawing jumped to the same street's name on another sheet,
     or was lost, once a sheet before it went or came (poles deleted or added): its id was the street and its sheet's number
     (road:MADE-UP ST#2), and the sheets after were numbered again.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part C, item 3).
   Checked here, with the plan builder (dxftpl.js) and a made-up job on Tidy labels' finer grid, the grid kept as the app keeps it once the plan is
   edited: a street's name is the street and its sheet's place (road:<NAME>@<E>,<N>), so its edits stay on its sheet when the first sheet goes;
   edits kept under the ids of before 7.57 (#n: the sheet with that number) give the very same plan as under the ids now, and the plan says what it
   renamed (report.idsMoved) for the app to rename its own once; the grid moved by hand: an edit goes to the same street's name on the nearest sheet.
   Run: node --test tests/regression/street-name-sheet.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, SEED_SQ, madeUpJob, dxfTexts, entsOf, g1 } = require('./_plan.cjs');

const V = { labels: 'tidy' }, G0 = T.build(SEED_SQ, madeUpJob(V)).report.grid, KEEP = { origin: G0.geo, n: G0.n }; // (the grid kept with the plan's edits, planGridOf)
const job = (o, gone) => { const j = madeUpJob({ ...V, gridKeep: KEEP, ...(o || {}) }); if (gone) { j.pts = j.pts.filter((p) => !gone.includes(p.id)); j.spans = j.spans.filter((s) => !gone.includes(s.ia) && !gone.includes(s.ib)); if (j.marks) j.marks = j.marks.filter((x) => !gone.includes(x)); } return j; };
const GONE = ['s1', 's2', 's3']; // (the first sheet's poles)
const roads = (r) => r.report.movable.filter((m) => m.kind === 'road');
const sameAt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;
/** The id a street's name had before 7.57: road:<NAME>#<n>, n the number (from 1) of the GEO sheet it is on, in the plan's order of its sheets. */
const oldId = (r, m) => { const k = r.report.grid.sheets.findIndex((s) => m.anchor[0] > s.box[0] && m.anchor[0] < s.box[2] && m.anchor[1] > s.box[1] && m.anchor[1] < s.box[3]); assert.ok(k >= 0, `${m.id}: on a sheet`); return `road:${m.id.slice(5).replace(/@.*$/, '')}#${k + 1}`; };
const colourOf = (r, m) => { const E = entsOf(r.text); return m.handles.map((h) => E.get(h)).filter(Boolean).map((e) => (g1(e, 62) || '').trim()); };

test('a street\'s name moved, coloured and given other words stays so on its sheet when the sheet before it goes', () => {
  const A = T.build(SEED_SQ, job()), B = T.build(SEED_SQ, job(null, GONE)), RA = roads(A), RB = roads(B);
  assert.ok(RA.length >= 3 && A.report.grid.sheets.length > B.report.grid.sheets.length, `a sheet goes with its poles (${A.report.grid.sheets.length} → ${B.report.grid.sheets.length})`);
  const t = RA.find((m) => sameAt(m.anchor, RB[0].anchor)); assert.ok(t, 'the street\'s name on a sheet that stays');
  assert.match(t.id, /^road:MADE-UP ST@\d+,\d+$/, 'its id: the street and its sheet\'s place');
  assert.notEqual(oldId(A, t), oldId(B, RB[0]), 'that sheet\'s number changes (before 7.57: its id)');
  const ed = { pins: { [t.id]: { at: [t.box[0] - t.anchor[0] + 10, t.box[1] - t.anchor[1] + 15], rot: 20 } }, style: { [t.id]: { color: 3 } }, text: { [t.id]: ['DEMO STREET'] } };
  const A1 = T.build(SEED_SQ, job(ed)), B1 = T.build(SEED_SQ, job(ed, GONE)), a = A1.report.movable.find((m) => m.id === t.id), b = B1.report.movable.find((m) => sameAt(m.anchor, t.anchor) && m.kind === 'road');
  assert.equal(a.how, 'by hand');
  assert.ok(b && b.id === t.id && b.how === 'by hand', `the same item on the same sheet, placed by hand: ${JSON.stringify(b && { id: b.id, how: b.how })}`);
  assert.ok(sameAt(b.box, a.box) && Math.abs(b.box[4] - 20) < 1e-6, 'where it was put, turned');
  assert.deepEqual(dxfTexts(B1.text, b).map((x) => x.s), ['DEMO STREET'], 'its words'); assert.ok(colourOf(B1, b).every((c) => c === '3'), 'its colour');
  for (const m of roads(B1)) if (m.id !== t.id) { assert.equal(m.how, 'auto', `${m.id}: not moved`); assert.notDeepEqual(dxfTexts(B1.text, m).map((x) => x.s), ['DEMO STREET'], `${m.id}: its own words`); }
  assert.equal(B1.report.idsMoved, undefined, 'nothing renamed');
});

test('edits kept under the ids of before 7.57 (#n) give the same plan as under the ids now, and the plan says what it renamed', () => {
  const A = T.build(SEED_SQ, job()), RA = roads(A), [t, u] = RA, L0 = A.report.lock, o = (m) => oldId(A, m);
  assert.deepEqual(RA.map(o), RA.map((m, i) => `road:MADE-UP ST#${i + 1}`), 'as the sheets were numbered');
  const mk = (id) => ({ pins: { [id(t)]: { at: [12, -9], rot: 10 } }, style: { [id(t)]: { color: 3, h: 1.4 } }, text: { [id(t)]: ['DEMO STREET'] }, hide: [id(u)], order: [{ id: id(t), op: 'front' }],
    lock: { ...L0, at: Object.fromEntries(Object.entries(L0.at).map(([k, v]) => [RA.some((m) => m.id === k) ? id(RA.find((m) => m.id === k)) : k, v])) } });
  const now = T.build(SEED_SQ, job(mk((m) => m.id))), old = T.build(SEED_SQ, job(mk(o)));
  assert.ok(old.text === now.text, 'the same DXF');
  assert.deepEqual(old.report.idsMoved, Object.fromEntries(RA.map((m) => [o(m), m.id])), 'each id renamed once (its place kept too)');
  assert.equal(now.report.idsMoved, undefined, 'the ids now: nothing to rename');
  assert.deepEqual(Object.keys(old.report.lock.at).filter((k) => /^road:.*#\d+$/.test(k)), [], 'the places kept given back under the ids now');
  assert.equal(old.report.movable.find((m) => m.id === t.id).how, 'by hand'); assert.ok(old.report.movable.find((m) => m.id === u.id).hidden, 'the other one hidden');
  const S = T.build(SEED_SQ, madeUpJob({ pins: { 'road:MADE-UP ST#1': { at: [5, 5] } } })), s = roads(S)[0]; // (Standard: one sheet)
  assert.deepEqual(S.report.idsMoved, { 'road:MADE-UP ST#1': s.id }); assert.equal(s.how, 'by hand');
});

test('the grid moved by hand: an edit of a sheet no longer there goes to the same street\'s name on the nearest sheet; none near: none', () => {
  const A = T.build(SEED_SQ, job()), t = roads(A)[1], cell = A.report.grid.cell;
  const KEEP2 = { origin: [KEEP.origin[0] + 0.3 * cell, KEEP.origin[1] + 0.2 * cell], n: KEEP.n };
  const ed = { pins: { [t.id]: { at: [6, 8] } }, style: { [t.id]: { color: 3 } }, hide: ['road:MADE-UP ST@1,1'] };
  const B = T.build(SEED_SQ, job({ gridKeep: KEEP2, ...ed })), RB = roads(B);
  const near = RB.slice().sort((x, y) => Math.hypot(x.anchor[0] - t.anchor[0], x.anchor[1] - t.anchor[1]) - Math.hypot(y.anchor[0] - t.anchor[0], y.anchor[1] - t.anchor[1]))[0];
  assert.notEqual(near.id, t.id, 'its sheet moved');
  assert.deepEqual(B.report.idsMoved, { [t.id]: near.id }, 'renamed to the nearest sheet\'s, the one far off left as it is');
  assert.equal(near.how, 'by hand'); assert.ok(sameAt([near.box[0] - near.anchor[0], near.box[1] - near.anchor[1]], [6, 8]), 'measured from that sheet\'s middle');
  assert.ok(colourOf(B, near).every((c) => c === '3'), 'its colour'); assert.ok(RB.every((m) => !m.hidden), 'nothing hidden');
});
