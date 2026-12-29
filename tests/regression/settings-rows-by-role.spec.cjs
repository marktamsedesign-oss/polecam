/* Regression test (the owner's settings prompt of 29 Dec 2026, 3.7). What the user saw: Settings had 18 things to tap, the same for everyone, with the company, the team and the invites in three places.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: Invite, Me, My team, Admin, Screen, Camera, Exports and files, Maps and storage, My company, Help, in this order, each only for who needs it: 8 things to tap for a field partner counting the scan icon, 10 for a coordinator and for an admin. Every setting that
   was there is still reached, by its own id. With an older script: as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/settings-rows-by-role.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const taps = (page) => page.evaluate(() => [...document.querySelectorAll('#settings button, #settings select, #settings input, #settings summary, #settings a')].filter((b) => !b.matches('[data-close]') && b.getClientRects().length).map((b) => (b.querySelector('b') || b).textContent.trim() || b.getAttribute('aria-label')));
const OF = { s13Me: ['editMe', 'moveBtn', 'resetUser'], s13Screen: ['setTextSize', 'setTheme', 'setShowHelp'], s13Maps: ['goMaps', 'goStorage'], s13Co: ['cloudSyncBtn', 'setLogoSet', 'coMore'], s13Help: ['goLog', 'setUpdate', 'aboutBox'] };
test('the rows by who you are, and every old setting still reached', { timeout: 115000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), juan = Q.joinState(w, Q.JUAN, 'fp', maria), base = ['Me', 'Screen', 'Camera', 'Exports and files', 'Maps and storage', 'My company', 'Help'], WANT = { fp: [juan, ['Scan a QR code', ...base]], coord: [maria, ['Scan a QR code', 'Invite', 'Me', 'My team', ...base.slice(1)]], admin: [ana, ['Scan a QR code', 'Invite', 'Me', 'Admin', ...base.slice(1)]] };
  for (const [k, [st, want]] of Object.entries(WANT)) { const { page, ctx, errors } = await Q.phone(env, w, st, { desk: k === 'admin' }); try {
    await Q.settings(page); const t = await taps(page); assert.deepEqual(t, want, k); assert.equal(t.length, k === 'fp' ? 8 : 10); if (process.env.GESAA_SHOT) await page.screenshot({ path: `${process.env.GESAA_SHOT}-set-${k}.png` });
    for (const [row, ids] of Object.entries(OF)) { await Q.settings(page); await page.click(`#${row}`); await page.waitForTimeout(350); for (const id of ids) assert.equal(await page.isVisible(`#${id}`), true, `${k}: ${id} under ${row}`); if (row === 's13Co') { await page.click('#coMore'); await page.waitForTimeout(200); for (const id of ['setSync', 'teamUpdate']) assert.equal(await page.isVisible(`#${id}`), true, id); } }
    await Q.settings(page); await page.click('#s13Me'); await page.waitForTimeout(300); assert.equal(await Q.text(page, 'resetUser'), 'Sign out…'); await page.click('#editMe'); await page.waitForTimeout(400); assert.equal(await page.inputValue('#pfName'), st.user.name); assert.deepEqual(errors, [], k);
  } finally { await ctx.close(); } }
});
