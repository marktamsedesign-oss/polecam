/* Regression test (the owner's settings prompt of 29 Dec 2026, 3.3; pick E). What the user saw: a field partner in the field, without signal for an email, could not finish joining with a role, and nothing in Settings said so.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: only a field partner may tap Later at the 6 digits: they are in, with no role; Me says "Confirm your email" until they do, also after the link ended, and they are then a field partner in that coordinator's team. No signal at Save: what was typed stays, and
   the app says that the link must still be working when they are back online.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/join-later-for-field-partner.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { H, R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
test('no signal at Save: kept; Later: in with no role; the email confirmed after the link ended: a field partner', { timeout: 110000 }, async () => {
  const w = await Q.world(), maria = Q.joinState(w, Q.MARIA, 'vendor', Q.adminState(w, Q.ANA)), i = w.post({ action: 'invite2', kind: 'fp', ckey: maria.companyKey, email: Q.MARIA.email, tok: maria.teamMe.tok }), { page, ctx, errors } = await Q.phone(env, w, null); try {
    page.evaluate(([c, p]) => window.__polecam.role13.open(c, p), [i.code, w.pub]).catch(() => {}); await Q.wait(page); await Q.press(page, 'Continue'); await page.waitForSelector('#profile:not([hidden])'); await page.waitForTimeout(400); await page.fill('#pfName', Q.JUAN.name); await page.fill('#pfMobile', Q.JUAN.mobile); await page.fill('#pfEmail', Q.JUAN.email);
    await ctx.setOffline(true); await page.click('#pfSave'); await page.waitForTimeout(500); assert.match(await Q.text(page, 'pfErr'), /^No internet\. What you typed is kept\. Try again when you’re online: the link must still be working then \(until \d{1,2}:\d\d/); assert.equal(await page.inputValue('#pfName'), Q.JUAN.name); await ctx.setOffline(false); await page.waitForTimeout(300);
    await page.click('#pfSave'); const a = await Q.wait(page); assert.equal(a.later, true); await page.evaluate(() => document.getElementById('pinLater').click()); await page.waitForFunction(() => document.getElementById('profile').hidden, null, { timeout: 15000 }); await page.waitForTimeout(900); assert.equal(await page.evaluate(() => window.__polecam.S.keyCompany), Q.A);
    await Q.settings(page); assert.match(await Q.text(page, 's13MeSub'), /confirm your email/); await page.click('#s13Me'); await page.waitForTimeout(400); assert.equal(await page.isVisible('#pgMeConfirm'), true); assert.match(await Q.text(page, 'pgMeMailSay'), /you work with no role/); w.advance(2000); await page.click('#pgMeConfirm'); await Q.wait(page); await Q.type(page, w.code(Q.JUAN.email)); await Q.calm(page); await page.waitForTimeout(900);
    assert.equal(await page.isVisible('#pgMeConfirm'), false); assert.match(await Q.text(page, 'pgMeRole'), /You’re a field partner in Maria Demo’s team\./); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
void H;
