/* Regression test (the owner's interface prompt, fix 20, pick G). What the user saw on a computer: the tick on the Projects heading and the line "Show all · Hide all" under it do the same.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: the tick only: all, none, and its look in between when some are shown; its tip says what it does. The line is not shown, so the list has one more row.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/projects-pane-one-show-all.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const T0 = '2026-12-24T02:00:00.000Z', P = (name, id, lat) => ({ [name]: { recs: [{ id, project: name, element: 'Pole', poleId: `DP-${id}`, status: 'Existing', lat, lon: 125.6, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo' }], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' } } });

test('the tick shows all, none, and says "some"; no second line', { timeout: 120000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: U.PC, user: R.JUAN, seed: 'demo-pane-one', project: 'DEMO PANE A', projects: { ...P('DEMO PANE A', 'a1', 7.1), ...P('DEMO PANE B', 'b1', 7.11), ...P('DEMO PANE C', 'c1', 7.12) } }); try {
    await R.closeAll(page); const st = () => page.evaluate(() => { const s = document.getElementById('ppSel'), T = [...document.querySelectorAll('#ppRows .pp-row input[type=checkbox]')]; return { look: s.indeterminate ? 'some' : s.checked ? 'all' : 'none', on: T.filter((t) => t.checked).length, n: T.length, tip: (s.title || s.parentElement.title || s.getAttribute('aria-label') || '') }; });
    if (await page.evaluate(() => !document.getElementById('ppSel').offsetParent)) await page.evaluate(() => { const b = document.getElementById('ggBtn'); if (b) b.click(); }); await page.waitForTimeout(500); assert.ok(await page.evaluate(() => !!document.getElementById('ppSel').offsetParent), 'the Projects pane'); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.pp-all, #ppAll, #ppNone')].filter((e) => e.offsetParent).length), 0, 'the line is not there');
    if ((await st()).look !== 'none') { while ((await st()).look !== 'none') { await page.click('#ppSel'); await page.waitForTimeout(250); } } await page.click('#ppSel'); await page.waitForTimeout(300); let s = await st(); assert.deepEqual([s.look, s.on === s.n], ['all', true]); assert.match(s.tip, /all/i); await page.click('#ppSel'); await page.waitForTimeout(300); s = await st(); assert.deepEqual([s.look, s.on], ['none', 0]);
    await page.evaluate(() => document.querySelector('#ppRows .pp-row input[type=checkbox]').click()); await page.waitForTimeout(300); assert.equal((await st()).look, 'some'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
