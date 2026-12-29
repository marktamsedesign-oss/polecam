/* Regression test (the owner's settings prompt of 29 Dec 2026, section 4: "When you rename a button, change the same words in app.js, tutorial.js and the README's help", and "with an older script the app works exactly as before").
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: with the script v2.43.13 the Tutorial shows and finds the topics of the new Invite, Me, My team, My company and Admin, and no text names a row that isn't there any more (Settings → Team, Reset user, Your company, Invite a coworker); with an older script the topics and
   the words are those of before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/tutorial-names-the-new-places.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const NEW = ['invite13', 'me13', 'team13', 'co13'], OLD = ['account', 'team'], GONE = /Settings (?:→|›) (?:Team\b|Reset user|Your company|Invite a coworker|Invite a vendor|You\b|Account\b)/;
const read = (page) => page.evaluate(() => { const T = window.GESAA_TUTORIAL, ids = [...document.querySelectorAll('#tutList [data-tut], #tutList [data-id], #tutList details')].length; return { ids, text: document.getElementById('tutList').textContent, titles: T.topics.map((t) => [t.id, t.title]) }; });
async function open(page) { await Q.H.closeAll(page); await page.evaluate(() => window.__polecam.openTutorial ? window.__polecam.openTutorial() : document.getElementById('tutorialBtn').click()); await page.waitForSelector('#tutList:not([hidden])'); await page.waitForTimeout(500); await page.evaluate(() => { document.querySelectorAll('#tutList details').forEach((d) => { d.open = true; }); }); await page.waitForTimeout(200); return read(page); }
const has = (r, id) => r.text.includes(r.titles.find((t) => t[0] === id)[1]);
test('with the script v2.43.13: the new topics and the new words', { timeout: 60000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), { page, ctx, errors } = await Q.phone(env, w, maria); try {
    const r = await open(page); assert.deepEqual(NEW.map((i) => has(r, i)), [true, true, true, true]); assert.deepEqual(OLD.map((i) => has(r, i)), [false, false]); assert.doesNotMatch(r.text, GONE); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('with an older script: as before', { timeout: 60000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), { page, ctx, errors } = await Q.phone(env, w, maria); try {
    await page.route((u) => /\/exec/.test(String(u)), (x) => x.abort()); await page.evaluate(() => { const S = window.__polecam.S; S.cloud.sv = 'v2.43.12'; }); const r = await open(page); assert.deepEqual(NEW.map((i) => has(r, i)), [false, false, false, false]); assert.deepEqual(OLD.map((i) => has(r, i)), [true, true]); assert.match(r.text, GONE); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
