/* Regression test (found 2026-12-14 in the 7.57 prompt, part B; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: with Plan style › Pole labels: Tidy, a pole's label block turned on the Drawing showed turned on the screen, but the exported
   plan (PDF and DXF) printed it along its street: the Drawing offered a turn (report.movable's can.rotate) that the plan did not print.
   The owner: "all 27 kinds" checked, built from report.movable, failing if a kind offers a turn the plan can't print. Here: the made-up route with
   every attachment (tests/regression/_plan.cjs richJob) on the made-up template with the plan's blocks, in Standard and in Tidy (27 kinds in
   Standard, 28 in Tidy: the tower's arrow); every item of every kind whose report says it can turn is turned 30° at once (job.pins, as the app
   keeps a turn), and each must print it: its place in report.movable, every text and block the DXF writes for it, and every text of the display
   list the Drawing shows and the PDF prints. The kinds that never offer a turn are named, so a kind that stops offering one is seen too.
   A street name whose id the plan renames as it is turned (C3: its id is its sheet's middle, report.idsMoved) is followed to its new id.
   Run: node --test tests/regression/every-kind-turn-prints.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { T, PDF, SEED_BL, richJob, entsOf, entAngle, listTexts, pdfTexts } = require('./_plan.cjs');

const TURN = 30;
/** Two angles apart, a half turn being the same for a text that reads upright (degrees, 0 to 90). */
const apart180 = (a, b) => { const d = Math.abs((((a - b) % 180) + 180) % 180); return Math.min(d, 180 - d); };
/** The kinds that offer no turn on purpose: a cable's own line along its span, and the tower's line or arrow to its point (it follows them). */
const NEVER = ['cableline', 'towerarrow'];
const dxfAngles = (E, m) => m.handles.map((h) => E.get(h)).filter((e) => e && /^(TEXT|MTEXT|INSERT)$/.test(e.type)).map((e) => ({ t: e.type, a: entAngle(e), s: e.text || '' }));

const MODES = [['Standard', {}, 27], ['Tidy', { labels: 'tidy' }, 28]];
const kindsSeen = new Set();

for (const [nm, v, nKinds] of MODES) {
  test(`${nm}: every item that offers a turn prints it, in report.movable, the DXF and the display list (the PDF's drawing)`, async () => {
    const r0 = T.build(SEED_BL, richJob({ ...v })), M0 = r0.report.movable, E0 = entsOf(r0.text), L0 = PDF.planList(r0.text, r0.report);
    const kinds = new Set(M0.map((m) => m.kind)); kinds.forEach((k) => kindsSeen.add(k));
    assert.ok(kinds.size >= nKinds, `${nm}: ${nKinds} kinds or more in the made-up plan (got ${kinds.size}: ${[...kinds].join(', ')})`);
    const turns = new Set(M0.filter((m) => m.can && m.can.rotate).map((m) => m.kind));
    for (const k of kinds) assert.equal(turns.has(k), !NEVER.includes(k), `${nm}: kind ${k} ${NEVER.includes(k) ? 'offers no turn on purpose' : 'offers a turn'}`);
    const pins = {}; for (const m of M0) if (m.can && m.can.rotate) pins[m.id] = { at: [m.box[0] - m.anchor[0], m.box[1] - m.anchor[1]], rot: +m.box[4] + TURN };
    const r1 = T.build(SEED_BL, richJob({ ...v, pins })), M1 = r1.report.movable, E1 = entsOf(r1.text), L1 = PDF.planList(r1.text, r1.report);
    // (C3, beta 7.57) a street name's id is its sheet's middle: every label pinned lets Tidy's Auto split take larger sheets, and the plan
    // renames such an id to its sheet now (report.idsMoved, as the app renames what it keeps): the turn must print there
    const moved = r1.report.idsMoved || {}, bad = []; let n = 0, nMoved = 0;
    for (const m0 of M0) {
      if (!(m0.can && m0.can.rotate)) continue; n++;
      const id1 = moved[m0.id] || m0.id, i1 = M1.findIndex((x) => x.id === id1), m1 = M1[i1]; if (id1 !== m0.id) nMoved++;
      if (!m1) { bad.push(`${m0.kind} ${m0.id}: gone from the plan when turned`); continue; }
      if (apart180(+m1.box[4], +m0.box[4] + TURN) > 0.05) bad.push(`${m0.kind} ${m0.id}: report.movable at ${m1.box[4]}, not ${+m0.box[4] + TURN}`);
      const d0 = dxfAngles(E0, m0), d1 = dxfAngles(E1, m1);
      if (d0.length !== d1.length) bad.push(`${m0.kind} ${m0.id}: the DXF writes ${d1.length} texts and blocks for it turned, ${d0.length} before`);
      else d0.forEach((x, k) => { if (apart180(d1[k].a, x.a + TURN) > 0.05) bad.push(`${m0.kind} ${m0.id}: the DXF's ${x.t} "${x.s}" at ${d1[k].a.toFixed(2)}, not ${(x.a + TURN).toFixed(2)}`); });
      const t0 = listTexts(L0, M0.indexOf(m0)), t1 = listTexts(L1, i1);
      if (t0.length !== t1.length) bad.push(`${m0.kind} ${m0.id}: the display list draws ${t1.length} texts for it turned, ${t0.length} before`);
      else t0.forEach((x, k) => { if (apart180(t1[k].a, x.a + TURN) > 0.05) bad.push(`${m0.kind} ${m0.id}: the display list's "${x.s}" at ${t1[k].a.toFixed(2)}, not ${(x.a + TURN).toFixed(2)}`); });
    }
    assert.ok(n >= 100, `${nm}: a turn tried on each item that offers one (${n})`);
    assert.ok(Object.keys(moved).every((k) => /^road:/.test(k)), `${nm}: only street names are renamed: ${Object.keys(moved).join(', ')}`);
    assert.deepEqual(bad, [], `${nm}: a turn the plan does not print`);
    // the PDF prints what the display list draws: a turned pole label's name at its angle
    const lbl = M1.find((m) => m.id === 'lbl:s3'), want = listTexts(L1, M1.indexOf(lbl)).find((t) => /CC-9003/.test(t.s));
    const P = pdfTexts(await PDF.toPdf(r1.text, { title: 'MADE-UP PLAN' })).filter((t) => t.s === want.s);
    assert.ok(P.length >= 1 && P.every((t) => apart180(t.a, want.a) < 0.05), `${nm}: "${want.s}" in the PDF at ${want.a.toFixed(2)} (got ${JSON.stringify(P)})`);
  });
}

test('all the kinds of the made-up plan were tried: 28 between Standard and Tidy', () => {
  assert.ok(kindsSeen.size >= 28, `${kindsSeen.size}: ${[...kindsSeen].sort().join(', ')}`);
});
