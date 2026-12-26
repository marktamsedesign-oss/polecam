/* Regression test (the owner's ODN prompts, session 2, D4 and D5). What was asked: an ODN project has a version (Version 2 to start with; Version 1
   later: shown, not chosen, with the reason) with an info button that opens made-up pictures of both, and a NAP size (1:16 to start with, or 1:8);
   the same settings in New project, Project details and Plan style, kept with the project.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   (beta 7.73) changed on purpose: Version 1 can be chosen now (odn-v1-in-the-app.spec.cjs); a new project still starts on Version 2.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
/** The buttons shown there under 44 px tall (the app's field screens: 44 px to tap). */
const low = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} button`)].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map((b) => `${b.textContent.trim()} ${Math.round(b.getBoundingClientRect().height)}`), sel);
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Version 2 and 1:16 to start with; Version 1 can be chosen; the pictures; 1:8 kept, and the same in Project details and Plan style`, async () => {
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN });
  try {
    const seen = await N.newProject(page, { name: 'DEMO ODN 8', net: 'odn', see: async (p) => {
      const o = { low: await low(p, '#npNetBox'), ver: await N.chips(p, 'npOdnVer'), nap: await N.chips(p, 'npOdnNap') };
      await p.click('#npOdnRows [data-odninfo]'); await p.waitForTimeout(200);
      o.info = await p.evaluate(() => ({ open: !document.getElementById('odnInfo').hidden, pics: document.querySelectorAll('#odnInfoB svg').length, w: document.getElementById('odnInfoB').textContent }));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); o.shut = await p.evaluate(() => document.getElementById('odnInfo').hidden && !document.getElementById('newProj').hidden);
      await p.click('#npOdnNap [data-v="8"]'); return o;
    } });
    assert.deepEqual(seen.low, [], 'New project: every ODN choice 44 px to tap');
    assert.deepEqual(seen.ver, ['Version 2*', 'Version 1']); assert.deepEqual(seen.nap, ['1 × 1:16*', '2 × 1:8', '1 × 1:8']);
    assert.equal(seen.info.open, true); assert.equal(seen.info.pics, 2, 'a picture of each version'); assert.match(seen.info.w, /L901_N01/); assert.match(seen.info.w, /MADE-UP/, 'the pictures are made up');
    assert.equal(seen.shut, true, 'Esc closes the pictures, not New project');
    assert.deepEqual((await R.metaOf(page, 'DEMO ODN 8')).odn, { ver: 2, nap: 8, ord: 1 }); /* (beta 7.80, ord: its NAPs are numbered along the route) */
    await N.openDetails(page); assert.deepEqual(await low(page, '.odnrow'), [], 'Project details'); assert.deepEqual(await N.chips(page, 'curOdnNap'), ['1 × 1:16', '2 × 1:8', '1 × 1:8*']); await page.click('#curOdnNap [data-v="16x1"]'); await page.waitForTimeout(300);
    assert.equal((await R.metaOf(page, 'DEMO ODN 8')).odn.nap, 16);
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; }); assert.deepEqual(await N.chips(page, 'psOdnNap'), ['1 × 1:16*', '2 × 1:8', '1 × 1:8'], 'Plan style: the same setting');
    await page.click('#psOdnNap [data-v="8"]'); await page.waitForTimeout(300); assert.equal((await R.metaOf(page, 'DEMO ODN 8')).odn.nap, 8); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
