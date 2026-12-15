/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C2): “Sheets for the existing cable” and “Existing cables on the plan” (Plan style) stayed on
   each phone. A teammate who already had the project kept their own choice, or none (each phone then works out its own), so one project printed
   with other map sheets and other cables on another phone.
   Fixed in Beta 7.57 / 2.45.58: exSheets, exSheetsKept and xcPlan are among the project's own settings that travel (DRW_PRJ), and a file opened
   with Replace or Keep both carries them whole.
   Run: node --test tests/regression/existing-cable-sheets-differ-per-phone.spec.cjs   (made-up users, names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO EXISTING SHEETS';

test('the existing cable’s sheets and its place on the plan are among the project’s settings that travel', () => {
  const DRW_PRJ = R.listOf(R.src('app.js'), 'DRW_PRJ');
  for (const k of ['exSheets', 'exSheetsKept', 'xcPlan']) assert.ok(DRW_PRJ.includes(k), `${k} is in DRW_PRJ`);
});

test('Juan sets them; Maria, who had the project with her own, has Juan’s after Replace, and in the copy after Keep both', { timeout: 300000 }, async () => {
  const X = await R.shareRound(env, NAME, { metaA: { mode: 'survey', purpose: 'As-plan' }, metaB: { mode: 'survey', purpose: 'As-plan', exSheets: 'off', xcPlan: false },
    editA: (page) => R.metaEdit(page, NAME, { exSheets: 'on', exSheetsKept: true, xcPlan: true }) });
  try {
    assert.equal(X.mine.exSheets, 'off'); assert.equal(X.mine.xcPlan, false);
    const fm = X.file.points[0].meta, st = X.file.points[0].drawing.stores;
    assert.deepEqual([fm.exSheets, fm.exSheetsKept, fm.xcPlan], ['on', true, true], 'the file carries them');
    assert.deepEqual([st.exSheets, st.exSheetsKept, st.xcPlan], ['on', true, true], 'and its Drawing pack too');
    assert.deepEqual([X.replaced.exSheets, X.replaced.exSheetsKept, X.replaced.xcPlan], ['on', true, true], 'Replace: Maria’s copy has Juan’s choice');
    assert.deepEqual([X.both.exSheets, X.both.exSheetsKept, X.both.xcPlan], ['on', true, true], 'Keep both: the copy has it too');
    assert.equal(await X.B.page.evaluate((n) => window.__polecam.exSheets.of(n), NAME), 'on', 'and the app reads it so');
    assert.deepEqual(X.A.errors, []); assert.deepEqual(X.B.errors, []);
  } finally { await X.close(); }
});
