/* Regression test (the owner's list of 29 Dec 2026, gap N11). What the user saw: the name and the notes typed on New project, a thumb on the phone's Back: the form closed, and it was empty when opened again.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: Back, and the page's back button, ask "Leave without making the project?" when the user typed a name, notes, a Globe number, project details or a folder's name, or chose a site or a file. What the app filled in by
   itself never counts. Nothing typed, and Cancel: no question. Back on the question is Keep typing; one more Back, with nothing typed since, leaves. The list of sites open: Back puts it away first.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/new-project-back-asks.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'); let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const back = async (page) => { await page.goBack({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(400); }, shown = (page) => page.evaluate(() => !document.getElementById('newProj').hidden), asked = async (page) => { const a = await R.asked(page); return a && a.t ? [a.t, a.b] : null; }, Q = ['Leave without making the project?', ['Keep typing', 'Leave']];
const form = async (page) => { if (await page.evaluate(() => document.getElementById('projects').hidden)) { await R.closeAll(page); await page.click('#projectBtn'); } await page.waitForSelector('#newProjBtn'); await page.click('#newProjBtn'); await page.waitForTimeout(500); assert.equal(await shown(page), true); };
/** Typed as a user does, on a form whose rows below show once there is a detail. */
const put = (page, id, v) => page.evaluate(([i, t]) => { const e = document.getElementById(i); e.focus(); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]), val = (page, id) => page.evaluate((i) => document.getElementById(i).value, id);
const run = (name, fn) => test(name, { timeout: 120000 }, async () => { const V = await env.open({ dev: R.PHONE, user: R.JUAN, projects: { 'DEMO THERE': { recs: [], meta: { purpose: 'As-plan' } } } }); try { await form(V.page); await fn(V.page); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); } });
const typed = async (page) => { await put(page, 'npName', 'DEMO ODN 04'); await put(page, 'npNotes', 'Call first'); }, both = async (page) => [await val(page, 'npName'), await val(page, 'npNotes')];
/** The question; Keep typing: as it was; Leave: closed, the next one empty. */
async function twice(page, go) { await go(); assert.deepEqual(await asked(page), Q); assert.equal(await shown(page), true); await R.press(page, 'Keep typing'); await page.waitForTimeout(250); assert.deepEqual([await shown(page), ...await both(page)], [true, 'DEMO ODN 04', 'Call first']); await go(); assert.deepEqual(await asked(page), Q); await R.press(page, 'Leave'); await page.waitForTimeout(400); assert.equal(await shown(page), false); assert.equal(await page.evaluate(() => !document.getElementById('projects').hidden), true, 'back on Projects'); await form(page); assert.deepEqual(await both(page), ['', '']); }

run('1. the phone’s Back with something typed: asked', async (page) => { await typed(page); await twice(page, () => back(page)); });
run('2. the page’s own back button: the same', async (page) => { await typed(page); await twice(page, async () => { await page.evaluate(() => document.querySelector('#newProj [data-close]').click()); await page.waitForTimeout(400); }); });
run('3. only a file chosen; only a project detail: asked', async (page) => {
  await page.setInputFiles('#npKmzInput', { name: 'DEMO_REFERENCE.kmz', mimeType: 'application/vnd.google-earth.kmz', buffer: Buffer.from('PK') }); await page.waitForTimeout(250); await back(page); assert.deepEqual(await asked(page), Q); await R.press(page, 'Leave'); await page.waitForTimeout(400); assert.equal(await shown(page), false);
  await form(page); await page.locator('#npSiteFields input').first().fill('DEMO EXPANSION'); await back(page); assert.deepEqual(await asked(page), Q); await R.press(page, 'Keep typing'); await page.waitForTimeout(200); assert.equal(await page.locator('#npSiteFields input').first().inputValue(), 'DEMO EXPANSION');
});
run('4. nothing typed, or typed and taken away again: it closes, no question', async (page) => { await back(page); assert.deepEqual([await shown(page), await asked(page)], [false, null]); await form(page); await put(page, 'npNotes', 'x'); await put(page, 'npNotes', ''); await page.click('#npTerrChips .chip'); await back(page); assert.deepEqual([await shown(page), await asked(page)], [false, null]); });
run('5. Cancel: no question', async (page) => { await typed(page); await page.evaluate(() => document.getElementById('npCancel').click()); await page.waitForTimeout(400); assert.deepEqual([await shown(page), await asked(page)], [false, null]); });
run('6. Back on the question: Keep typing; Back once more, nothing typed since: it leaves; something typed since: asked again', async (page) => {
  await typed(page); await back(page); await back(page); assert.deepEqual([await asked(page), await shown(page), ...await both(page)], [null, true, 'DEMO ODN 04', 'Call first']); await put(page, 'npNotes', 'Call first, then go'); await back(page); assert.deepEqual(await asked(page), Q); await back(page); assert.deepEqual([await asked(page), await shown(page)], [null, true]); await back(page); assert.deepEqual([await asked(page), await shown(page)], [null, false]);
});
