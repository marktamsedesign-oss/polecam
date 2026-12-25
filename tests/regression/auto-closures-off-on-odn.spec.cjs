/* Regression test (the owner's ODN prompts, session 2, D12). What was asked: on an ODN project the app does not ask to add closures and dummy NAP boxes
   along the new cables, unless its own switch is On; CORE and ACCESS ask as before.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('a new cable of 5 km: ACCESS asks for its dummy NAPs, ODN does not; its own switch On asks as well; Off again asks nothing', async () => {
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, exp: { focPct: 10 }, projects: { 'DEMO A': N.lineProject('DEMO A', 'L12', 5, { net: 'access' }), 'DEMO O': N.lineProject('DEMO O', 'L12', 5, { net: 'odn' }) } });
  const need = () => page.evaluate(() => { const n = window.__polecam.cloNeed(); return [n.on, n.add.length]; });
  try {
    await R.openProject(page, 'DEMO A'); const a = await need(); assert.equal(a[0], true); assert.ok(a[1] >= 2, `ACCESS: asked as before (${a[1]})`);
    await R.openProject(page, 'DEMO O'); assert.deepEqual(await need(), [false, 0], 'ODN: not asked');
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; document.getElementById('psOdnClo').click(); }); await page.waitForTimeout(400);
    assert.deepEqual(await need(), a, 'its own switch On: the same as ACCESS'); await page.evaluate(() => document.getElementById('psOdnClo').click()); await page.waitForTimeout(400); assert.deepEqual(await need(), [false, 0]);
    await R.openProject(page, 'DEMO A'); assert.deepEqual(await need(), a, 'ACCESS: not changed by it'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
