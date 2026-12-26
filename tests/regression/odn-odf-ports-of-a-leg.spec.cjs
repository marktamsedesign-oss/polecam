/* The ODF ports of a leg chosen in the app (the owner, 26 Dec 2026: "allow user to choose how many ODF ports to use"): in New project, Project details, Plan style and the rules of the splicing; with LCPs there, what moves is
   said and asked first. Every name and place is made up.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });
const low = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} button`)].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).length, sel), odf = (page) => page.evaluate(() => window.__polecam.odn.tree().lcps.map((l) => `${l.id} ${l.odf}`).slice(-1)[0]);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: chosen in New project, by a number too; the same in Project details and Plan style; a version keeps its own`, async () => {
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN });
  try {
    const seen = await N.newProject(page, { name: 'DEMO LEG 1', net: 'odn', see: async (p) => { const o = { v2: await N.chips(p, 'npOdnLeg') }; await p.click('#npOdnVer [data-v="1"]'); o.v1 = await N.chips(p, 'npOdnLeg'); o.low = await low(p, '#npOdnLeg'); await p.click('#npOdnLeg [data-v="other"]'); await p.waitForSelector('#promptBox:not([hidden])'); await p.fill('#promptBox textarea, #promptBox input', '8'); await p.click('#promptYes'); await p.waitForTimeout(300); o.v8 = await N.chips(p, 'npOdnLeg'); await p.click('#npOdnLeg [data-v="12"]'); await p.waitForTimeout(150); await p.click('#npOdnNap [data-v="8"]'); o.end = await N.chips(p, 'npOdnLeg'); return o; } });
    assert.deepEqual(seen.v2, ['6', '12 (usual)*', 'Another number…']); assert.deepEqual(seen.v1, ['6 (usual)*', '12', 'Another number…']); assert.deepEqual(seen.v8, ['6 (usual)', '8*', '12', 'Another number…']); assert.deepEqual(seen.end, ['6 (usual)', '12*', 'Another number…'], 'the NAP size does not change it'); assert.equal(seen.low, 0, '44 px to tap');
    assert.deepEqual((await R.metaOf(page, 'DEMO LEG 1')).odn, { ver: 1, nap: 8, ord: 1, rules1: { legFibers: 12 } });
    await N.openDetails(page); assert.deepEqual(await N.chips(page, 'curOdnLeg'), ['6 (usual)', '12*', 'Another number…']); await page.click('#curOdnLeg [data-v="6"]'); await page.waitForTimeout(300); assert.equal((await R.metaOf(page, 'DEMO LEG 1')).odn.rules1, null);
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; }); assert.deepEqual(await N.chips(page, 'psOdnLeg'), ['6 (usual)*', '12', 'Another number…']); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('with LCPs there: asked first with what moves, Cancel leaves it; then the ODF port on the ODN network page and in the splicing; changed in the splicing\'s rules, one Undo', async () => {
  const P = 'DEMO LEG 2', A = V.toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: A.recs, meta: A.meta } } });
  try {
    await N.synced(page); assert.equal(await odf(page), 'L906 8'); await N.openDetails(page); await page.click('#curOdnLeg [data-v="12"]'); await page.waitForSelector('#askBox:not([hidden])'); const say = await page.textContent('#askBox'); assert.match(say, /Each leg takes 12 ODF ports in place of 6: leg 1 on ports 1 to 12, leg 2 on 13 to 24\. The LCPs keep their IDs\.\s*One LCP gets another ODF port: L906 at ODF port 14, now 8\./);
    await page.click('#askBox button:has-text("Cancel")'); await page.waitForTimeout(300); assert.equal(await odf(page), 'L906 8'); assert.deepEqual(await N.chips(page, 'curOdnLeg'), ['6 (usual)*', '12', 'Another number…']);
    await page.click('#curOdnLeg [data-v="12"]'); await page.waitForSelector('#askBox:not([hidden])'); await page.click('#askBox button:has-text("Change to 12 ODF ports a leg")'); await page.waitForTimeout(400); assert.equal(await odf(page), 'L906 14'); assert.deepEqual((await R.metaOf(page, P)).odn.rules1, { legFibers: 12 });
    const f = await Q.openSplicing(page); assert.equal(await f.evaluate(() => window.__odn ? 1 : 1), 1); await f.click('#rulesBtn'); await f.waitForSelector('.oports'); assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('.oports [data-act="rports"]')].map((b) => [b.textContent, b.getAttribute('aria-pressed'), b.getBoundingClientRect().height >= 43.5])), [['6', 'false', true], ['12', 'true', true]]);
    await f.click('.oports [data-n="6"]'); await page.waitForTimeout(900); assert.deepEqual((await R.metaOf(page, P)).odn.rules1 || null, null); assert.equal(await odf(page), 'L906 8'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
