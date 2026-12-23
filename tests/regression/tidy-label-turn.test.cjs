/* Regression test. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README ("What changed").
   What the user saw: with Plan style › Pole labels: Tidy, a pole's label block turned on the Drawing (e.g. TP-1002 to -90, TP-1003 to 9) showed
     turned on the screen, but the exported plan (PDF and DXF) printed it along its street (10.4 and 100.1): Tidy took the pin's place and
     dropped its angle. Standard printed the turns.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part B, point 1).
   Run: node --test tests/regression/tidy-label-turn.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_plan.cjs');
const { T, PDF, SEED_SQ, madeUpJob, tilted, apart, upright, dxfTexts, listTexts, pdfTexts, by, ix } = H;

/** Two pole labels turned on the Drawing as the app keeps them (lblPin: [dE, dN, angle]): CC-9003 to -90, CC-9008 to 9. */
const TURNED = { s3: [6, 14, -90], s8: [-16, 4, 9] };
const WANT = { s3: 90, s8: 9 }; // (-90 printed reading upright, as Standard prints it: 90)

for (const [nm, v] of [['Standard', {}], ['Tidy', { labels: 'tidy' }]]) {
  test(`${nm}: pole labels turned to -90 and 9 print at those angles in the plan list, the DXF and the PDF`, async () => {
    // (CC-9005 moved only: kept, as the app keeps a move, with the angle the plan showed)
    const r0 = T.build(SEED_SQ, madeUpJob({ ...v })), a5 = +(+by(r0.report.movable, 'lbl:s5').box[4]).toFixed(3);
    const r = T.build(SEED_SQ, madeUpJob({ ...v, lblPin: { ...TURNED, s5: [5, 12, a5] } })), M = r.report.movable, L = PDF.planList(r.text, r.report);
    const P = pdfTexts(await PDF.toPdf(r.text, { title: 'MADE-UP PLAN' }));
    for (const [pid, a] of Object.entries(WANT)) {
      const id = `lbl:${pid}`, m = by(M, id), name = `PROP.POLE CC-${9000 + +pid.slice(1)}`;
      assert.equal(m.how, 'by hand', id);
      assert.ok(apart(m.box[4], a) < 0.01, `${id}: report.movable at ${a} (got ${m.box[4]})`);
      const D = dxfTexts(r.text, m); assert.ok(D.length >= 3 && D.some((t) => t.s.includes(name)), `${id}: its name, clamp and lat / long in the DXF: ${JSON.stringify(D)}`);
      for (const t of D) assert.ok(apart(t.a, a) < 0.01, `${id}: "${t.s}" in the DXF at ${a} (got ${t.a})`);
      const S = listTexts(L, ix(M, id)); assert.ok(S.length >= 3, `${id}: in the plan list`);
      for (const t of S) assert.ok(apart(t.a, a) < 0.01, `${id}: "${t.s}" in the plan list at ${a} (got ${t.a})`);
      const Q = P.filter((t) => t.s === name); assert.ok(Q.length >= 1, `${name} printed in the PDF`);
      for (const t of Q) assert.ok(apart(t.a, a) < 0.01, `${name} in the PDF at ${a} (got ${t.a})`);
    }
    // the label only moved: where it was put, at the angle the plan gives it without a pin
    const m5 = by(M, 'lbl:s5');
    assert.equal(m5.how, 'by hand'); assert.ok(apart(m5.box[4], a5) < 0.01, `lbl:s5 moved, not turned (${a5}), got ${m5.box[4]}`);
  });
}

test('Tidy: the same turn kept as a pin of job.pins ({ at, rot }) prints the same plan', () => {
  const pins = Object.fromEntries(Object.entries(TURNED).map(([pid, q]) => [`lbl:${pid}`, { at: [q[0], q[1]], ...(q.length > 2 ? { rot: q[2] } : {}) }]));
  assert.ok(T.build(SEED_SQ, madeUpJob({ labels: 'tidy', pins })).text === T.build(SEED_SQ, madeUpJob({ labels: 'tidy', lblPin: TURNED })).text);
});

test('Tidy: a label moved but not turned still runs along its street (the angle the app keeps with a move is the one the plan showed)', () => {
  for (const deg of [0, 10.4, -24]) { // (the made-up street level; turned 10.4 (as the owner's Pag-asa Street); a street too steep for a block along it: level)
    const job = (o) => tilted(madeUpJob({ labels: 'tidy', ...o }), deg), r0 = T.build(SEED_SQ, job()), M0 = r0.report.movable, pin = {}, pinA = {};
    for (const pid of ['s3', 's5', 's8', 's10']) { const m = by(M0, `lbl:${pid}`), at = [+(m.box[0] - m.anchor[0] + 3).toFixed(2), +(m.box[1] - m.anchor[1] - 2).toFixed(2)]; pin[pid] = at; pinA[pid] = [...at, +(+m.box[4]).toFixed(3)]; }
    const a = T.build(SEED_SQ, job({ lblPin: pin })), b = T.build(SEED_SQ, job({ lblPin: pinA }));
    assert.ok(a.text === b.text, `street at ${deg}: moved with the angle the plan showed = moved with none (the DXF byte for byte)`);
    for (const pid of Object.keys(pin)) {
      const m = by(b.report.movable, `lbl:${pid}`), m0 = by(M0, `lbl:${pid}`);
      assert.equal(m.how, 'by hand'); assert.ok(apart(m.box[4], m0.box[4]) < 0.01, `street at ${deg}: lbl:${pid} along its street (${m0.box[4]}), got ${m.box[4]}`);
      assert.ok(Math.hypot(m.box[0] - m.anchor[0] - pin[pid][0], m.box[1] - m.anchor[1] - pin[pid][1]) < 1e-6, `street at ${deg}: lbl:${pid} where it was put`);
    }
    // turned there: at the user's angle, reading upright
    const t = T.build(SEED_SQ, job({ lblPin: { s3: [...pin.s3, -90], s8: [...pin.s8, 9 + deg] } })), M = t.report.movable;
    assert.ok(apart(by(M, 'lbl:s3').box[4], 90) < 0.01, `street at ${deg}: lbl:s3 turned to -90 prints at 90 (got ${by(M, 'lbl:s3').box[4]})`);
    assert.ok(apart(by(M, 'lbl:s8').box[4], upright(9 + deg)) < 0.01, `street at ${deg}: lbl:s8 turned to ${9 + deg}`);
  }
});
