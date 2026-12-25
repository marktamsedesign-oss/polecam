/* Regression: an ODN plan shows each NAP with its ID, its cables with their feeder numbers, and no loop the app puts; the loops stay counted in the BOQ.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner: "the 20 m loops at boxes are counted on ODN but hidden on its plan by default".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up network (_odnnet.cjs), on the Drawing: the IDs and the splitters; no LOOP text; the Loops switch of Plan style
   draws them; a loop entered on a record is drawn either way; the template's NAP block named in Plan style, said when the template has none; an ACCESS project
   draws its loops as before. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const texts = (page) => page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0])), loops = (T) => T.filter((t) => /LOOP/.test(t)).length;
const boqLoops = async (page) => (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'Maintenance loop').reduce((a, r) => a + r[3], 0);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: IDs and splitters on the plan, no loops drawn, the loops counted; the switch draws them`, async () => {
  const P = 'DEMO ODN PLAN', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await N.drawing(page); let T = await texts(page); for (const w of ['L901_N01', 'L901_N04', 'L902_N03', 'L906_N02', 'L901', 'L902', 'L906', 'PROPOSED 12C AE SUB-FEEDER 1']) assert.ok(T.includes(w), w);
    assert.equal(T.filter((t) => t === 'L901').length, 1, 'each LCP\'s ID once, over its N01\'s'); assert.ok(!T.some((t) => /1:(4|16)/.test(t)) && !T.includes('L4'), 'no LCP box, no splitter'); assert.equal(loops(T), 0, 'no loop drawn'); const n = await boqLoops(page); assert.ok(n >= 12, `${n} loops counted`);
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; document.getElementById('psOdnLoop').click(); }); await page.waitForTimeout(400); await N.drawing(page); T = await texts(page); assert.ok(loops(T) >= 9, `${loops(T)} loops drawn`); assert.equal(await boqLoops(page), n, 'counted either way');
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; document.getElementById('psOdnBlk').click(); }); await page.waitForSelector('#promptBox:not([hidden])'); await page.fill('#promptInput', 'NOT THERE'); await page.click('#promptYes'); await page.waitForTimeout(700);
    assert.match(await page.textContent('#toast'), /No block .NOT THERE. in the template/); assert.equal((await R.metaOf(page, P)).odn.block, 'NOT THERE'); await N.drawing(page); assert.ok((await texts(page)).includes('L901'), 'the app\'s box'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a loop entered on a record is drawn; ACCESS draws its loops as before', async () => {
  const P = 'DEMO ODN LOOP', Q = 'DEMO ACC LOOP', A = W.toApp(P, { box: (id) => (id === 'a4' ? { mloop: true, boq: { mloop: 'Yes', mloopM: '30' } } : null) }), B = W.toApp(Q, { meta: { net: 'access', odn: undefined } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: A.recs, meta: A.meta }, [Q]: { recs: B.recs, meta: B.meta } } });
  try { await N.synced(page); await N.drawing(page); assert.deepEqual((await texts(page)).filter((t) => /LOOP/.test(t)).map((t) => t.replace(/ \(.*/, '')), ['30m LOOP']); await R.closeAll(page); await R.openProject(page, Q); await page.waitForTimeout(900); await N.drawing(page); assert.ok(loops(await texts(page)) >= 9); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
