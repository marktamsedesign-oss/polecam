/* Regression test (the owner's interface prompt, fix 21). What the user saw on a computer: the Globe's Folder and Import in the top bar and again in the heading of the Layers pane just below.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: one Folder and one Import to see, the top bar's (the owner's place for them since beta 7.67); in the Layers heading only while the top bar has not got them. Folder still makes a folder. The heading keeps its tick
   and its arrow, and the right-click menus keep New folder and Import.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/globe-folder-and-import-once.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const T0 = '2026-12-24T02:00:00.000Z', REC = { id: 'c1', project: 'DEMO GLOBE ONCE', element: 'Pole', poleId: 'DP-1', status: 'Existing', lat: 7.1, lon: 125.6, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo' };
const seen = (page, re) => page.evaluate((s) => [...document.querySelectorAll('#topbar button, #ggBar button, #ggLay .gg-head button')].filter((b, i, L) => L.indexOf(b) === i && b.offsetParent && b.getBoundingClientRect().width > 4 && new RegExp(s, 'i').test(`${b.textContent.trim()} ${b.getAttribute('aria-label') || ''} ${b.title}`)).map((b) => (b.closest('#ggBar') ? 'top bar' : 'Layers')), re);

for (const w of [1366, 1200]) test(`${w} px: one Folder and one Import`, { timeout: 90000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: { viewport: { width: w, height: 768 } }, user: R.JUAN, seed: 'demo-globe-once', project: 'DEMO GLOBE ONCE', projects: { 'DEMO GLOBE ONCE': { recs: [REC], meta: { mode: 'survey', purpose: 'As-plan' } } } }); try {
    await R.closeAll(page); await page.evaluate(() => { if (!document.body.classList.contains('gg-on')) document.getElementById('ggBtn').click(); }); await page.waitForTimeout(500); assert.deepEqual(await seen(page, 'folder'), ['top bar']); assert.deepEqual(await seen(page, 'import'), ['top bar']); assert.ok(await page.evaluate(() => ['ggLayAll', 'ggLayTog'].every((i) => !!document.getElementById(i).offsetParent)), 'the heading keeps its tick and its arrow');
    await page.click('#ggBar [data-g="folder"]'); await page.waitForTimeout(400); assert.ok(await page.evaluate(() => /folder/i.test(document.body.innerText)), 'Folder makes one'); await page.keyboard.press('Escape'); /* the top bar without the Globe's tools: they are in the heading */ await page.evaluate(() => { document.getElementById('ggBar').hidden = true; }); assert.deepEqual([await seen(page, 'folder'), await seen(page, 'import')], [['Layers'], ['Layers']]); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('1024 px: the tablet layout, with no Globe and so none of them', { timeout: 60000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: { viewport: { width: 1024, height: 768 } }, user: R.JUAN, seed: 'demo-globe-once', project: 'DEMO GLOBE ONCE', projects: { 'DEMO GLOBE ONCE': { recs: [REC], meta: { mode: 'survey', purpose: 'As-plan' } } } }); try { await R.closeAll(page); assert.deepEqual([await seen(page, 'folder'), await seen(page, 'import')], [[], []]); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
