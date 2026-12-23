/* Regression: an ODN project's cables read FEEDER and SUB-FEEDER on the Drawing, in the KMZ and in the BOQ; the same route on an ACCESS project reads as before.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D3): "PROPOSED 72C AE FEEDER 1".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer with the made-up network (_odnnet.cjs) as an ODN project and, unchanged, as an ACCESS one. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const texts = (page) => page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0]));

test('ODN: the plan, the KMZ and the BOQ say FEEDER 1 and SUB-FEEDER 1 to 3; the type word is this project\'s own switch', async () => {
  const P = 'DEMO ODN NAMES', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await N.drawing(page); const T = await texts(page);
    for (const w of ['PROPOSED 72C AE FEEDER 1', 'PROPOSED 12C AE SUB-FEEDER 1', 'PROPOSED 12C AE SUB-FEEDER 2', 'PROPOSED 12C AE SUB-FEEDER 3']) assert.ok(T.includes(w), `${w}: ${T.filter((t) => /PROPOSED \d+C/.test(t)).join(' | ')}`);
    assert.deepEqual(T.filter((t) => /^PROPOSED.*RUN \d|-L\d/.test(t)), [], 'no run and no leg number');
    const kml = await page.evaluate(async () => { const z = await window.__polecam.xc.kmz(); return z && z.kml ? z.kml : String(z); }); for (const w of ['FEEDER 1', 'SUB-FEEDER 2']) assert.ok(kml.includes(w), `the KMZ: ${w}`);
    const q = JSON.stringify(await page.evaluate(() => window.__polecam.qtySheetRows())); assert.match(q, /"FEEDER 1"/, 'the BOQ\'s Cable ID column'); assert.match(q, /"SUB-FEEDER 3"/);
    await N.openStyle(page); await page.evaluate(() => document.querySelector('#stCabW .chip[data-k="type"]').click()); await page.waitForTimeout(400); assert.equal((await R.metaOf(page, P)).odn.type, true); await N.drawing(page); assert.ok((await texts(page)).some((t) => /^PROPOSED 72C CONV AE FEEDER 1$/.test(t)), 'with its type'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('ACCESS: the same route reads as before (its run, no feeder)', async () => {
  const P = 'DEMO ACC NAMES', L = W.toApp(P, { meta: { net: 'access', odn: undefined } }), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try { await page.waitForTimeout(1500); await N.drawing(page); const T = await texts(page); assert.ok(T.some((t) => /^PROPOSED 72C CONV AE \(RUN 1\)/.test(t)), T.filter((t) => /72C/.test(t)).join(' | ')); assert.ok(!T.some((t) => /FEEDER|L90\d/.test(t))); assert.ok((await R.recsOf(page, P)).every((r) => !r.napId && !(r.boq || {}).napOdn), 'no ID written'); assert.equal((await R.metaOf(page, P)).odn, undefined); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
