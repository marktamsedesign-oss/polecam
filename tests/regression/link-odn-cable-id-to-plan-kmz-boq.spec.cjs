/* Regression test (data links 31, 37; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: a cable ID typed on the ODN
   splicing page that stays there: not on the plan, in the KMZ or in the BOQ.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before).
   The rule: a cable's ID is kept on its RUN, and the plan, the KMZ and the BOQ's Cable ID column read it from there. The other cables have none.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-cable-id-to-plan-kmz-boq.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: DEMO-01 typed for FEEDER 1 on the splicing page: on its RUN, the plan, the KMZ and the BOQ; no other cable has one`, async () => {
  const P = 'DEMO LINK CABLE', L = W.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const fr = await Q.openSplicing(page); await fr.click('#oCids summary'); await fr.fill(`[data-cid="${L.id('r1')}"]`, 'DEMO-01'); await fr.press(`[data-cid="${L.id('r1')}"]`, 'Enter'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    const o = await page.evaluate(async (p) => { const V = window.__polecam; return { runs: V.S.meta[p].fibers.map((f) => [f.n, f.cableId || '']), names: V.cabNames().fid, kml: await V.xc.kmz(), qty: V.qtySheetRows().filter((r) => /^FIBER_\d+$/.test(r[0])).map((r) => [r[0], r[4]]) }; }, P);
    assert.deepEqual(o.runs, [[1, 'DEMO-01'], [2, ''], [3, ''], [4, '']], 'on that RUN only'); assert.deepEqual(Object.values(o.names).sort(), ['DEMO-01 FEEDER 1', 'SUB-FEEDER 1', 'SUB-FEEDER 2', 'SUB-FEEDER 3'], 'the cables\' names');
    await N.drawing(page); const T = (await page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0]))); assert.ok(T.some((t) => /DEMO-01 FEEDER 1/.test(t)), `the plan: ${T.filter((t) => /FEEDER/.test(t)).join(' | ')}`); assert.ok(T.filter((t) => /SUB-FEEDER/.test(t)).every((t) => !/DEMO-01/.test(t)), 'the plan: no sub-feeder with it');
    const cab = o.kml.split('<Placemark>').map((p) => p.split('</Placemark>')[0]).filter((p) => /<LineString>/.test(p)); assert.ok(cab.some((p) => /DEMO-01 FEEDER 1/.test(p)), 'the KMZ'); assert.ok(cab.filter((p) => /SUB-FEEDER/.test(p)).every((p) => !/DEMO-01/.test(p)), 'not on a sub-feeder');
    assert.deepEqual(o.qty.map(([k, v]) => [k, /DEMO-01/.test(v) ? 'DEMO-01' : /DEMO/.test(v) ? v : '']), [['FIBER_1', 'DEMO-01'], ['FIBER_2', ''], ['FIBER_3', ''], ['FIBER_4', '']], 'the BOQ'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
