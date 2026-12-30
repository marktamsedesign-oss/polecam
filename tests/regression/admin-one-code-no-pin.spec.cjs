/* Regression test (the owner's settings prompt of 29 Dec 2026, 4.1). What the user saw: every admin page asked the PIN, and whoever knew it, or typed a listed email, was an admin on that phone for good.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: a phone whose admin confirmed their email opens Admin with no PIN, and also without a signal, to read; saving then says to connect first, and what was typed stays. A phone that never confirmed is asked for the 6 digits once. A listed email that was only typed
   is no admin anywhere, the tools included. A row deleted in the sheet: Admin closes at the next Sync; the projects stay.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/admin-one-code-no-pin.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const admin = async (page) => { await Q.settings(page); await page.click('#goAdmin'); }, home = (page) => page.waitForSelector('#admHome:not([hidden])', { timeout: 15000 });
test('confirmed: straight in, no PIN; no signal: to read; the row deleted: Admin closes, the projects stay', { timeout: 110000 }, async () => {
  const w = await Q.world(), N = 'DEMO ADMIN PROJECT', ana = { ...Q.adminState(w, Q.ANA), projects: [N], project: N, meta: { [N]: { mode: 'survey', purpose: 'As-plan' } } }, { page, ctx, errors } = await Q.phone(env, w, ana, { records: R.poles(N, 3, { tag: 'adm1' }) }); try {
    await admin(page); await home(page); assert.equal(await page.isVisible('#admPin'), false); assert.equal(await Q.asked(page), null); await page.click('#admGoRules'); await page.waitForTimeout(500); assert.equal(await page.isVisible('#setMaxSpan'), true);
    await ctx.setOffline(true); const was = await page.inputValue('#setMaxSpan'); await page.fill('#setMaxSpan', '77'); await page.locator('#setMaxSpan').blur(); await page.waitForTimeout(2600); assert.match(await Q.text(page, 'admSaved13'), /^Connect first/); assert.equal(await page.inputValue('#setMaxSpan'), '77', 'what was typed stays'); await admin(page); await home(page); assert.equal(await page.isVisible('#admPin'), false, 'opens without a signal'); await ctx.setOffline(false); void was;
    w.S.tab('Admin users').getRange(2, 1).setValue('gone@demo-owner.example'); await page.evaluate(() => window.__polecam.cloudSync(true)); await page.waitForTimeout(900); assert.equal(await page.isVisible('#admin'), false, 'Admin closed'); assert.match(await page.textContent('#toast'), /You’re no longer an admin of DEMO OWNER\./); assert.deepEqual(await page.evaluate(() => [window.__polecam.points.length, window.__polecam.S.project]), [3, N], 'the projects stay'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('never confirmed: the 6 digits once; until then a typed email is no admin, the tools included', { timeout: 90000 }, async () => {
  const w = await Q.world({ pol: { perms: undefined } }); w.S.setSetting('User permissions', 'Yes'); const { page, ctx, errors } = await Q.phone(env, w, Q.keyState(w, Q.ANA)); try { assert.equal(await page.evaluate(() => window.__polecam.perm().admin), false); await admin(page); const a = await Q.wait(page); assert.equal(a.t, 'The 6 digits we sent to your email'); await Q.type(page, w.code(Q.ANA.email)); await home(page); assert.equal(await page.evaluate(() => window.__polecam.perm().admin), true); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
