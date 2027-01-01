/* What the owner saw (23 Dec 2026, a picture of the splicing details on a computer): "is there a way we can compress this detailed splicing details? it takes
   up too many sheet": the detailed drawing of a 10 km loop of 72C with a NAP box about every 330 m on 17 A3 sheets: one long row, about three small boxes on
   a sheet, most of each sheet empty. The owner chose: "Fold when I press Arrange": what is drawn already stays as it is until Arrange; new projects fold.
   Found: 2026-12-23. Fixed in: Beta 7.70 / 2.45.71.
   The rule it guards (splice.js [E75], pipe.js): with the project's own setting (set.rows: a splicing begun in 7.70, or one Arrange was pressed on) the
   detailed drawing is laid out in rows that fill its sheets: at most a fifth of the sheets it took on a long loop, the smallest words about 1.4 mm
   or more, no words, boxes or lines over one another more than before, every box and its words within one sheet, and as quick to draw. Without the setting
   the drawing is what it was, to the last line. A drawing in rows, once kept (@pin, @fold), stays where it is; all on one sheet, or on the sheets asked for
   (Fit), it takes the rows that give the largest words. A small project keeps to the sheets it took, or fewer.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-detailed-in-rows.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = path.resolve(__dirname, '..', '..', 'app');
require(path.join(R, 'modules/splice/splice.js')); require(path.join(R, 'modules/splice/ask.js')); const PIPE = require(path.join(R, 'modules/splice/pipe.js')); const AK = globalThis.Ask, SP = globalThis.Splice;
const L = require('../splice-loop-fixture.cjs'), F = require('../splice-fixture.cjs');

const LOOP = { start: 'lpsite1', started: true, to: ['lpsite2'], toDone: true, count: 4, countDone: true }, SMALL = { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true };
/** The detailed drawing of a made-up project, as the page draws it: d what the app hands it, A0 the answers, rows the setting, E the drawing's own places kept. */
function draw(d, A0, rows, E, set) {
  const P = AK.fromApp(d), A = Object.assign(AK.freshAnswers(P), A0), r = PIPE.recompute(P, { v: 2, A, E: { sld: {}, det: E || {} }, set: Object.assign({ tube: 'lowest' }, rows ? { rows: true } : {}, set || {}) }, { stage: 'plan' });
  const t = Date.now(), m = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['detailed']), prims = m.sheets[0].prims;
  return { prims, boxes: SP.partBoxes(prims), pin: m.place.det, fold: m.plan.detFold, fr: m.plan.mspace.det.frames, clash: m.plan.detClash, words: m.plan.detMinH * m.place.det.s, ms: Date.now() - t, model: r.model };
}
const n = (q) => q.fr.length;

for (const [what, o, k, most] of [['60 poles', { poles: 60 }, 4, 3], ['125 poles', { poles: 125 }, 4, 5], ['100 poles with a branch', { poles: 100, branch: true }, 2, 4], ['10 km on 200 poles', { poles: 200 }, 4, 9]]) {
  test(`1. a long loop, ${what}: on at most ${most} sheets; the words large enough to read, nothing over anything, no box across two sheets`, () => {
    const d = L.hostData(L.loop(o)), A = Object.assign({}, LOOP, { count: k }), q = draw(d, A, true); assert.ok(n(q) <= most, `${n(q)} sheets`); assert.ok(q.words >= 1.39, `the smallest words ${q.words.toFixed(2)} mm`); assert.equal(q.clash, 0, 'nothing over anything'); assert.ok(q.fold && q.fold.rows.length > 1, 'in rows'); assert.ok(q.ms < 30000, `drawn in ${q.ms} ms`);
    const over = []; q.boxes.forEach((e, key) => { if (!/^sym:/.test(key)) return; const b = e.box, c = q.fr.filter((f) => { const g = f.r; return b[0] < g.x1 - 0.5 && b[2] > g.x0 + 0.5 && b[1] < g.y1 - 0.5 && b[3] > g.y0 + 0.5; }); if (c.length !== 1) over.push([key, c.length]); }); assert.deepEqual(over, [], 'each box on one sheet');
    if (o.poles === 200) return; /* (the old way takes this one too long to try twice) */
    const was = draw(d, A, false); assert.ok(n(q) * 3 <= n(was) + 5, `far fewer than before: ${n(was)} → ${n(q)}`); assert.ok(was.clash >= q.clash); assert.ok(!was.fold, 'without the setting: one row, as it was');
  });
}

test('2. a drawing in rows, once kept, stays where it is; on one sheet, or the sheets asked for, in the rows that give the largest words', () => {
  const d = L.hostData(L.loop({ poles: 60 })), q = draw(d, LOOP, true), kept = draw(d, LOOP, true, { '@pin': q.pin, '@fold': q.fold }); assert.equal(n(kept), n(q)); assert.deepEqual(kept.fold.rows, q.fold.rows); let far = 0; q.boxes.forEach((e, k) => { const x = kept.boxes.get(k); assert.ok(x, k); far = Math.max(far, ...e.box.map((v, i) => Math.abs(v - x.box[i]))); }); assert.ok(far < 0.01, `moved ${far} mm`);
  const one = draw(d, LOOP, true, null, { detOne: true }), old = draw(d, LOOP, false, null, { detOne: true }); assert.equal(n(one), 1); assert.ok(one.words > old.words * 2, `one sheet: words ${old.words.toFixed(2)} → ${one.words.toFixed(2)} mm`); const two = draw(d, LOOP, true, { '@fit': [1, 2] }); assert.equal(n(two), 2);
});

test('3. a small project: never more sheets than before; a splicing not begun (or begun in 7.70) is in rows, one begun before is not until Arrange', () => {
  for (const A of [SMALL, Object.assign({}, SMALL, { to: ['d7site01', 'd7site02'], count: 6, live: { d7site01: '1-12,25-30', d7site02: '1-8' } })]) { const d = F.hostData(), a = draw(d, A, false), b = draw(d, A, true); assert.ok(n(b) <= n(a), `${n(a)} → ${n(b)}`); assert.ok(b.clash <= a.clash, `${a.clash} → ${b.clash}`); assert.ok(b.words >= 1.39); assert.equal(a.model.detRows, undefined); assert.equal(b.model.detRows, true); }
  const P = AK.fromApp(L.hostData(L.loop({ poles: 20 }))), fresh = PIPE.open(P, null), A = Object.assign(AK.freshAnswers(P), LOOP); assert.equal(fresh.set.rows, 3, 'nothing kept yet: the rows of beta 7.74 (splice-compact-rows-on-one-sheet)');
  const old = PIPE.open(P, { v: 2, A, D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest' } }); assert.equal(old.set.rows, undefined, 'answered before 7.70: as it was'); const arr = PIPE.open(P, { v: 2, A, D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest', rows: true } }); assert.equal(arr.set.rows, true, 'the setting kept');
});
