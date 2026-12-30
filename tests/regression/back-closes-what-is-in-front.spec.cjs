/* Regression test (the owner's list of 29 Dec 2026, gap N10). What the user saw: the Details box of a cluster open on the ODN network page, the phone's Back: the box stayed and the page behind it closed. Auto design's card
   open on the map: Back left the app and the proposal was gone.
   Found: 2026-12-28. Fixed in: Beta 7.83 / 2.45.85.
   The rule: Back closes what is in front: a question, a box over the page, a right-click menu, an area being drawn, a pull-off being picked, Auto design's card. The page behind it, or the map, stays. Where something typed, drawn or
   chosen would be lost it asks first. With nothing in front Back is as before. A box closed with its own button leaves at most one Back that does nothing. Esc on a computer is as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnroads.cjs).
   Run: node --test tests/regression/back-closes-what-is-in-front.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnroads.cjs'), { R } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const back = async (page) => { await page.goBack({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(450); }, left = (page) => /manifest\.json$|^about:/.test(page.url()) /* (what the tests open before the app) */, seen = (page, L) => page.evaluate((x) => x.map((id) => { const e = document.getElementById(id); return !!e && !e.hidden; }), L);
const asked = async (page) => { const a = await R.asked(page); return a && a.t ? [a.t, a.b] : null; }, saidOf = (page) => page.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
const area = (page) => page.evaluate(() => { const V = window.__polecam, S = V.S, p = V.points.find((x) => x.project === S.project && x.poleId === 'DP-S1_3'), a = +p.lat, o = +p.lon, d = 0.0004; S.meta[S.project].odn.areas = [{ id: 'ar1', k: 'cluster', name: 'cluster1 - 40L', pts: [[a - d, o - d], [a - d, o + d], [a + d, o + d], [a + d, o - d]] }]; V.persist(); });
const net = async (page) => { await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(350); }, card = async (page) => { await R.closeAll(page); await H.propose(page); await page.waitForTimeout(200); };
const run = (name, fn, dev) => test(name, { timeout: 200000 }, async () => { const V = await H.open(env, `DEMO ${name.replace(/[^a-z0-9]/gi, '').slice(0, 14).toUpperCase()}`, { dev: dev || R.PHONE }); try { await area(V.page); await fn(V.page); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); } });
const details = (page) => page.click('.odnarea button:text-is("Details")');

run('1. the Details box over the page: the box closes, the page stays; with something typed it asks', async (page) => {
  await net(page); await details(page); await page.waitForTimeout(200); await back(page); assert.deepEqual(await seen(page, ['arBox', 'odnNet']), [false, true]);
  await details(page); await page.fill('#arB_brgy', 'MAPLE HILL'); await back(page); assert.deepEqual(await asked(page), ['Close without saving?', ['Keep typing', 'Close']]); await R.press(page, 'Keep typing'); await page.waitForTimeout(250); assert.equal(await page.inputValue('#arB_brgy'), 'MAPLE HILL'); assert.deepEqual(await seen(page, ['arBox', 'odnNet']), [true, true]);
  await back(page); await back(page); assert.deepEqual([await asked(page), await page.inputValue('#arB_brgy')], [null, 'MAPLE HILL'], 'Back on the question: Keep typing'); await back(page); await R.press(page, 'Close'); await page.waitForTimeout(250); assert.deepEqual(await seen(page, ['arBox', 'odnNet']), [false, true]); await back(page); assert.deepEqual(await seen(page, ['odnNet']), [false]); assert.equal(left(page), false);
});
run('2. the Side by side box over the page: the box closes, the page stays', async (page) => {
  await net(page); await page.evaluate(() => { document.getElementById('splitBox').hidden = false; }); await page.waitForTimeout(150); await back(page); assert.deepEqual(await seen(page, ['splitBox', 'odnNet']), [false, true]); await back(page); assert.deepEqual(await seen(page, ['odnNet']), [false]);
});
run('3. Auto design’s card on the map: it closes; with a pole left out or a value typed it asks', async (page) => {
  await card(page); await back(page); assert.equal(left(page), false, 'the app is not left'); assert.deepEqual(await seen(page, ['odlCard']), [false]); assert.match(await saidOf(page), /^The proposal is closed: nothing changed/);
  await card(page); await page.evaluate(() => { const e = document.getElementById('odlMax'); e.value = '90'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300); await back(page); assert.deepEqual(await asked(page), ['Close this proposal?', ['Keep it open', 'Close it']]); await R.press(page, 'Keep it open'); await page.waitForTimeout(250); assert.deepEqual(await seen(page, ['odlCard']), [true]);
  await back(page); await R.press(page, 'Close it'); await page.waitForTimeout(250); assert.deepEqual(await seen(page, ['odlCard']), [false]); await back(page); if (!left(page)) await back(page); assert.equal(left(page), true, 'one more tap at most');
});
run('4. an area being drawn on the map: it asks', async (page) => {
  await H.goTo(page, 'DP-S1_3'); await page.click('#areaBtn'); await page.click('#mapCtx [data-a="abclu"]'); await page.waitForSelector('#arBar:not([hidden])'); const m = await page.locator('#map').boundingBox(); await page.touchscreen.tap(m.x + m.width * 0.4, m.y + m.height * 0.4); await page.waitForTimeout(400); await page.touchscreen.tap(m.x + m.width * 0.6, m.y + m.height * 0.45); await page.waitForTimeout(400);
  await back(page); assert.deepEqual(await asked(page), ['Stop drawing this area?', ['Keep drawing', 'Stop']]); await R.press(page, 'Keep drawing'); await page.waitForTimeout(250); assert.equal(await page.evaluate(() => /\(2\)$/.test(document.getElementById('arBarT').textContent)), true, 'both corners are there'); await back(page); await R.press(page, 'Stop'); await page.waitForTimeout(250); assert.deepEqual([(await seen(page, ['arBar']))[0], left(page)], [false, false]);
});
run('5. nothing in front, on the map: the app is left, as before', async (page) => { await R.closeAll(page); await back(page); assert.equal(left(page), true); });
run('6. the card opened and closed with its own button five times: the next page takes the entry’s place', async (page) => {
  await R.closeAll(page); const n0 = await page.evaluate(() => history.length); for (let i = 0; i < 5; i++) { await card(page); await page.click('#odlX'); await page.waitForTimeout(150); } assert.ok(await page.evaluate(() => history.length) - n0 <= 1, 'one entry at most');
  await net(page); await back(page); assert.deepEqual([(await seen(page, ['odnNet']))[0], left(page)], [false, false], 'the map'); await back(page); assert.equal(left(page), true, 'its entry was the page’s: nothing left over');
});
run('7. a menu and the ODN information on the map: they close', async (page) => {
  await H.goTo(page, 'DP-S1_3'); await page.click('#areaBtn'); await page.waitForSelector('#mapCtx:not([hidden])'); await back(page); assert.deepEqual([(await seen(page, ['mapCtx']))[0], left(page)], [false, false]); await net(page); await page.evaluate(() => { document.getElementById('odnInfo').hidden = false; }); await page.waitForTimeout(100); await back(page); assert.deepEqual(await seen(page, ['odnInfo', 'odnNet']), [false, true]);
});
run('8. a computer: Esc in each box, as before', async (page) => {
  await net(page); await details(page); await page.fill('#arB_brgy', 'MAPLE HILL'); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.deepEqual(await seen(page, ['arBox', 'askBox', 'odnNet']), [false, false, true]); await page.evaluate(() => { document.getElementById('splitBox').hidden = false; }); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.deepEqual(await seen(page, ['splitBox', 'odnNet']), [false, true]);
  await card(page); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.deepEqual(await seen(page, ['odlCard', 'askBox']), [false, false]);
}, R.COMPUTER);
