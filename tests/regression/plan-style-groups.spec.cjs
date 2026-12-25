/* Regression test (the owner's ODN prompts, session 2, D17). What was asked: Plan style in groups: Common (every project), then the open project's own
   type, CORE, ACCESS or ODN. The settings of another type are not shown, and Find a setting does not find them.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('Plan style: Common and the open project\'s own type; Find a setting finds only those; the ODN settings are the project\'s own', async () => {
  const P = (n, net) => ({ recs: R.poles(n, 2), meta: { mode: 'survey', purpose: 'As-plan', ...(net ? { net } : {}) } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { 'DEMO OLD': P('DEMO OLD'), 'DEMO CORE': P('DEMO CORE', 'core'), 'DEMO ODN': P('DEMO ODN', 'odn'), 'DEMO ODN B': P('DEMO ODN B', 'odn') } });
  const look = async (n) => { await R.openProject(page, n); await N.openStyle(page); return { common: await N.shown(page, 'plGrpCommon'), type: await page.evaluate(() => document.getElementById('plGrpNetT').textContent), odn: await N.shown(page, 'stOdn'), clo: await page.evaluate(() => ['plCloRow', 'plLoopRow'].map((id) => !document.getElementById(id).hidden)) }; };
  try {
    assert.deepEqual(await look('DEMO OLD'), { common: true, type: 'ACCESS', odn: false, clo: [true, true] }, 'a project made before: ACCESS');
    assert.deepEqual(await N.findSetting(page, 'ODN version'), [], 'not found on it'); assert.ok((await N.findSetting(page, 'Automatic closures')).includes('Automatic closures'));
    assert.deepEqual(await look('DEMO CORE'), { common: true, type: 'CORE', odn: false, clo: [true, true] });
    assert.deepEqual(await look('DEMO ODN'), { common: true, type: 'ODN', odn: true, clo: [false, false] }, 'its own closures and loops switches stand in for the common ones');
    assert.equal((await N.findSetting(page, 'ODN version'))[0], 'ODN version'); const f = await N.findSetting(page, 'Automatic closures'); assert.equal(f[0], 'Automatic closures on ODN'); assert.ok(!f.includes('Automatic closures'), 'the other types\' switch: not found here');
    /* a row found: its card opened and the row marked, as every other setting */
    assert.deepEqual((await N.findSetting(page, '20 m loops')).filter((x) => /loops/.test(x)), ['20 m loops at boxes on ODN']); await page.fill('#plFindQ', '20 m loops at boxes on ODN'); await page.waitForTimeout(250); await page.click('#plFindRes .plfr'); await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => { const r = document.getElementById('psOdnLoopRow').getBoundingClientRect(); return document.getElementById('stOdn').open && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }), true, 'its row on the screen');
    const st = await page.evaluate(() => JSON.stringify(window.__polecam.S.plStyle || null)); await page.evaluate(() => document.getElementById('psOdnLoop').click()); await page.waitForTimeout(300);
    assert.equal((await R.metaOf(page, 'DEMO ODN')).odn.loops, true); assert.equal((await R.metaOf(page, 'DEMO ODN B')).odn, undefined, 'only this project'); assert.equal(await page.evaluate(() => JSON.stringify(window.__polecam.S.plStyle || null)), st, 'the plan\'s style: as it was');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
