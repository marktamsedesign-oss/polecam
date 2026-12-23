/* Regression test (the owner's ODN prompts, session 2, D4 and D5). What was asked: an ODN project has a version (Version 2 to start with; Version 1
   later: shown, not chosen, with the reason) with an info button that opens made-up pictures of both, and a NAP size (1:16 to start with, or 1:8);
   the same settings in New project, Project details and Plan style, kept with the project.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Version 2 and 1:16 to start with; Version 1 later; the pictures; 1:8 kept, and the same in Project details and Plan style`, async () => {
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN });
  try {
    const seen = await N.newProject(page, { name: 'DEMO ODN 8', net: 'odn', see: async (p) => {
      const o = { ver: await N.chips(p, 'npOdnVer'), nap: await N.chips(p, 'npOdnNap'), why: await p.evaluate(() => document.querySelector('#npOdnVer [data-v="1"]').title) };
      await p.click('#npOdnRows [data-odninfo]'); await p.waitForTimeout(200);
      o.info = await p.evaluate(() => ({ open: !document.getElementById('odnInfo').hidden, pics: document.querySelectorAll('#odnInfoB svg').length, w: document.getElementById('odnInfoB').textContent }));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); o.shut = await p.evaluate(() => document.getElementById('odnInfo').hidden && !document.getElementById('newProj').hidden);
      await p.click('#npOdnNap [data-v="8"]'); return o;
    } });
    assert.deepEqual(seen.ver, ['Version 2*', 'Version 1 (later)!']); assert.deepEqual(seen.nap, ['1:16*', '1:8']); assert.match(seen.why, /later/);
    assert.equal(seen.info.open, true); assert.equal(seen.info.pics, 2, 'a picture of each version'); assert.match(seen.info.w, /L901_N01/); assert.match(seen.info.w, /MADE-UP/, 'the pictures are made up');
    assert.equal(seen.shut, true, 'Esc closes the pictures, not New project');
    assert.deepEqual((await R.metaOf(page, 'DEMO ODN 8')).odn, { ver: 2, nap: 8 });
    await N.openDetails(page); assert.deepEqual(await N.chips(page, 'curOdnNap'), ['1:16', '1:8*']); await page.click('#curOdnNap [data-v="16"]'); await page.waitForTimeout(300);
    assert.equal((await R.metaOf(page, 'DEMO ODN 8')).odn.nap, 16);
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; }); assert.deepEqual(await N.chips(page, 'psOdnNap'), ['1:16*', '1:8'], 'Plan style: the same setting');
    await page.click('#psOdnNap [data-v="8"]'); await page.waitForTimeout(300); assert.equal((await R.metaOf(page, 'DEMO ODN 8')).odn.nap, 8); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
