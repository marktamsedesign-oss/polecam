/* Regression: what does not agree in an ODN network is said as notes on its page, and stops nothing.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's session 4: "Checks, as notes, never blocking".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone: more than four NAPs after an LCP, a NAP before its LCP, a NAP on a pole no cable reaches (named), the second cable that is
   missing; Show brings the pole on the map; Projects says how many notes; the plan is still made. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: the notes, Show, the count in Projects; the plan is made all the same`, async () => {
  const P = 'DEMO ODN NOTES', L = W.toApp(P, { no: ['r4'], pts: [['a8', 120, 480, nap], ['a9', 120, 540, nap]], box: (id) => (id === 'b1' ? nap : null) }), r2 = L.meta.fibers.find((f) => /r2$/.test(f.fid)); for (const id of ['a8', 'a9']) { L.meta.links.push([r2.path[r2.path.length - 1], L.id(id), 'F12']); r2.path.push(L.id(id)); }
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(500); const T = await page.evaluate(() => [...document.querySelectorAll('.odnnote span')].map((x) => x.textContent));
    for (const w of [/^L902 has 5 NAPs: a 1:4 feeds 4\.$/, /^DP-B1: its NAP stands before L906 as seen from the OLT/, /^DP-D1: its NAP is on no cable\.$/, /^L901: the nearest NAPs with no cable are DP-D1 and DP-D2/]) assert.ok(T.some((t) => w.test(t)), `${w}: ${T.join(' | ')}`);
    assert.match(await page.textContent('#odnNetB'), /nothing is stopped by them/); const wide = await page.evaluate(() => { const b = document.getElementById('odnNetB'); return b.scrollWidth - b.clientWidth; }); assert.ok(wide <= 1, 'nothing runs off the page');
    await page.locator('.odnnote', { hasText: 'DP-B1' }).locator('button').click(); await page.waitForTimeout(700); assert.equal(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length), 0, 'the map'); const c = await page.evaluate(() => { const m = window.__polecam.mapCenter ? window.__polecam.mapCenter() : null; return m; }); if (c) assert.ok(Math.abs(c[0] - N.at(240, 60).lat) < 0.0005);
    await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.waitForTimeout(400); assert.match(await page.textContent('#curCef'), /ODN network · 1 feeder, 2 sub-feeders, 3 LCPs, 12 NAPs, \d notes/);
    await N.drawing(page); assert.ok((await page.evaluate(() => window.__polecam.drwPlanList().texts.length)) > 20, 'the plan'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
