/* Regression test. Found by GitHub's own run of the data link tests on Beta 8.0 (31 Dec 2026): on the ODN network page the list of the closures, just opened, folded by itself a moment later, when the page was drawn again (the IDs written in the background); its Splicing and Map buttons were gone from under the finger.
   Found: 2026-12-31. Fixed in: the release after Beta 8.0 / 2.46.0.
   The rule: opened or folded by the user, the list stays so while the page is open, however often it is drawn again; opened anew, the page starts as before: folded, open only where a closure has no ID.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnroads.cjs).
   Run: node --test tests/regression/odn-closures-list-stays-open.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnroads.cjs'), { R } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
for (const dev of ['COMPUTER', 'PHONE']) test(`${dev.toLowerCase()}: opened, it stays open when the page is drawn again; folded, it stays folded`, { timeout: 90000 }, async () => {
  const { page, ctx, errors } = await H.open(env, `DEMO CLO LIST ${dev}`, { dev: R[dev] }), isOpen = () => page.evaluate(() => document.querySelector('#odnNetB .odnclos').open), again = async () => { await page.evaluate(() => { document.querySelector('#odnNetB .odnclos').dataset.old = '1'; window.__polecam.renderPoles(); }); await page.waitForFunction(() => { const e = document.querySelector('#odnNetB .odnclos'); return e && !e.dataset.old; }, null, { timeout: 10000 }); }; try {
    await H.design(page); await page.waitForTimeout(1200); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnclos'); await page.waitForTimeout(1200); assert.equal(await isOpen(), false, 'folded to begin with');
    await page.click('#odnNetB .odnclos summary'); assert.equal(await isOpen(), true); await again(); assert.equal(await isOpen(), true, 'still open'); assert.equal(await page.isVisible('#odnNetB .odnclo .btn'), true, 'its buttons there'); await again(); assert.equal(await isOpen(), true);
    await page.click('#odnNetB .odnclos summary'); await again(); assert.equal(await isOpen(), false, 'folded by the user: folded'); await page.click('#odnNetB .odnclos summary'); await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); assert.equal(await isOpen(), false, 'the page opened anew: as before'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
