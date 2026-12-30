/* Regression test (the owner's interface prompt, fix 9). What the user saw: Settings and its Exports page, Team, Team Mailbox, Plan style, the invites, the Tutorial and the admin's pages were left out of the 44 px rule:
   their buttons, chips and choices were 34 to 42 px high.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: on a phone and a tablet every button, chip and choice of these screens can be tapped by a finger (44 px), in every state of theirs (a team or none, a mailbox or none, an admin); nothing goes past the edge
   at 360 px and the largest text; two buttons side by side at 390 px stay so; Plan style's parts stay folded. A computer: as it was.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/ui-settings-team-buttons-44.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO SETTINGS 44', SHEETS = ['settings', 'setExports', 'setCamera', 'teamSheet', 'mbxSetSheet', 'mbxSheet', 'drwStyle', 'invBox', 'qrShow', 'refPick', 'bulkShare', 'tutorial', 'admin', 'drawTxtBox'];
/** Plan style, opened as its button does. */
const style = async (page) => { await page.evaluate(() => document.getElementById('dxfSetBtn').click()); await page.waitForSelector('#drwStyle:not([hidden])'); await page.waitForTimeout(700); };
const open = async (dev) => { const L = W.toApp(P), x = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); await N.synced(x.page); /* each screen opened once by the app, so that what it draws itself is there */ for (const b of ['settingsBtn', 'tutorialBtn']) { await x.page.evaluate((i) => { const e = document.getElementById(i); if (e) e.click(); }, b); await x.page.waitForTimeout(400); await R.closeAll(x.page); } await style(x.page); return x; };
/** One screen alone, in every state at once: all that is hidden in it shown, every part unfolded. */
const show = (page, id) => page.evaluate((q) => { document.querySelectorAll('section.sheet, .overlay, dialog, .qrshow').forEach((s) => { if (s.id !== q) { s.hidden = true; s.style.display = 'none'; } }); const e = document.getElementById(q); if (!e) return false; e.hidden = false; e.style.display = ''; e.style.zIndex = 5000; e.querySelectorAll('[hidden]').forEach((x) => { x.hidden = false; }); e.querySelectorAll('details').forEach((d) => { d.open = true; }); return true; }, id);

for (const [n, dev] of [['a phone', U.P390], ['a tablet', U.TAB]]) test(`every screen, every state: ${n}`, { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open(dev); try { await U.size(page, 1); const bad = []; let all = 0; for (const id of SHEETS) { assert.ok(await show(page, id), `#${id}`); await page.waitForTimeout(150); all += await page.evaluate((q) => [...document.querySelectorAll(`#${q} button, #${q} select, #${q} .chip`)].filter((e) => e.offsetParent).length, id); (await U.small(page, `#${id}`)).forEach((x) => bad.push(`${id}: ${x}`)); } assert.ok(all > 250, `${all} controls looked at`); assert.equal(bad.join('\n'), ''); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
test('360 px at the largest text: nothing past the edge, as the app shows them', { timeout: 150000 }, async () => {
  const { page, ctx, errors } = await open(U.P360); try { await U.size(page, 1.45); await R.closeAll(page); await page.evaluate(() => document.getElementById('settingsBtn').click()); await page.waitForTimeout(500); assert.deepEqual(await U.out(page, '#settings'), []); for (const [b, id] of [['setExportsGo', 'setExports'], ['setCameraGo', 'setCamera'], ['teamBtn', 'teamSheet']]) { const ok = await page.evaluate((i) => { const e = document.getElementById(i); if (e) e.click(); return !!e; }, b); if (!ok) continue; await page.waitForTimeout(500); assert.deepEqual(await U.out(page, `#${id}`), [], id); } await R.closeAll(page); await style(page); assert.deepEqual(await U.out(page, '#drwStyle'), [], 'Plan style'); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
test('a computer: as it was', { timeout: 100000 }, async () => { const { page, ctx } = await open(U.PC); try { await show(page, 'teamSheet'); const h = await page.$$eval('#teamSheet .btn', (L) => L.filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height))); assert.ok(h.length && h.some((x) => x < 43), h.join()); } finally { await ctx.close(); } });
