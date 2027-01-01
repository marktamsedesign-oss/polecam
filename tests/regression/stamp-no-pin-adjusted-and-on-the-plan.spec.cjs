/* Regression test (the owner, 30 Dec 2026, photo 12): "remove on the "pin adjusted " info and make a default turned ON for "Same stamp on the plan's photos"."
   Found: 2026-12-30. Fixed in: Beta 7.86 / 2.45.88.
   The rules: the stamp on a photo, and the words under a photo in the KMZ, never say "pin adjusted" (the place and its accuracy as before; Records still marks the pole). Same stamp on the plan's photos is on for a new phone, and switched on once on a phone that has the app;
   ticked off after that it stays off; a project with its own Plan style keeps its own switch.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/stamp-no-pin-adjusted-and-on-the-plan.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), R = require('./_app.cjs'), C = require('../../app/core.js'); let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const N = 'DEMO STAMP PROJECT', O = 'DEMO OWN STYLE', on = (page) => page.evaluate(() => window.__polecam.S.exp.stampOnPlan), up = (page) => page.waitForFunction(() => window.__gesaaUp && window.__polecam.points.length, null, { timeout: 40000 });
const open = () => env.open({ dev: R.PHONE, exp: { stamp: true, stampOnPlan: false } /* (as an older version kept it) */, user: R.JUAN, project: N, projects: { [N]: { recs: R.poles(N, 2, { tag: 'st1' }), meta: { mode: 'survey', purpose: 'As-plan' } }, [O]: { recs: R.poles(O, 2, { tag: 'st2' }), meta: { mode: 'survey', purpose: 'As-plan', look: { plStyle: {}, exp: { stamp: true, stampOnPlan: false }, sig: {}, zone: 51 } } } } });
test('switched on once on a phone that has the app, then as the user leaves it; a project’s own switch stays', { timeout: 90000 }, async () => {
  const { page, ctx, errors } = await open(); try {
    assert.equal(await on(page), true, 'switched on once');
    await page.evaluate(() => { const e = document.getElementById('setStampPlan2'); e.checked = false; e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300); await page.reload(); await up(page); assert.equal(await on(page), false, 'ticked off: it stays off'); await page.evaluate(() => { const e = document.getElementById('setStampPlan2'); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300);
    await R.openProject(page, O); await page.waitForTimeout(500); assert.equal(await on(page), false, 'the project’s own Plan style'); await R.openProject(page, N); await page.waitForTimeout(500); assert.equal(await on(page), true); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the stamp and the KMZ’s words: no "pin adjusted"', { timeout: 60000 }, async () => {
  const { page, ctx, errors } = await open(); try {
    const L = await page.evaluate(async () => { const P = window.__polecam, p = { ...P.points[0], adjusted: true, accuracy: 3.4 }, c = document.createElement('canvas'); c.width = 800; c.height = 600; return P.geoStamp(c.getContext('2d'), 800, 600, p, '', null, { fields: ['id', 'coords', 'time'], addr: '' }); }); assert.ok(L.some((x) => /±3\.4 m$/.test(x)), L.join(' | ')); assert.ok(!L.some((x) => /adjusted/i.test(x)), L.join(' | ')); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../app/core.js'), 'utf8'); assert.ok(C && !/pin adjusted/.test(src), 'core.js (the KMZ’s balloon)');
});
