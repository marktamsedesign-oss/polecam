/* Regression: Add Pin › LCP places an LCP 1x4 at once: it no longer asks 1:4, 1:8 or 1:16.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's answer: LCP "Always 1x4, offer change".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone: one tap on LCP, then its place, opens the record of a new LCP 1x4 (L4); an LCP pin that was a 1x8 keeps its kind in its form,
   with Change to LCP 1x4 under it. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Add Pin › LCP is an LCP 1x4 with nothing more asked; an old LCP 1x8 pin keeps its kind until changed`, async () => {
  const P = 'DEMO LCP 4', k = 'demolcp4', L = N.lineProject(P, 'CA24', 0.6);
  L.recs.push({ ...N.pole(P, `${k}n1`, 'LCP-0001', 250, 3), element: 'NAP', poleType: undefined, boq: { napType: 'LCP 1x8' } });
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN, projects: { [P]: L } });
  try {
    await page.evaluate(() => document.getElementById('pinAddBtn').click()); await page.waitForTimeout(500);
    const t = await page.evaluate(() => { const T = document.querySelector('#askBox .ptile[data-kind="lcp"]'); return [T.querySelector('b').textContent, T.querySelector('svg text').textContent]; }); assert.deepEqual(t, ['LCP', 'L4']);
    await page.evaluate(() => document.querySelector('#askBox .ptile[data-kind="lcp"]').click()); await page.waitForTimeout(500); assert.equal(await page.isVisible('#askBox'), false, 'no more questions');
    await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700); await page.evaluate(([la, lo]) => window.__polecam.pinMap.setView([la, lo], 19, { animate: false }), [N.at(350, 3).lat, N.at(350, 3).lon]); await page.waitForTimeout(400);
    assert.equal(await page.textContent('#edSymCap'), 'New LCP 1:4 (on its pole)'); await page.fill('#poleId', 'LCP-0002'); await page.click('#edSave'); await page.waitForTimeout(900); await R.closeAll(page);
    assert.equal(await page.evaluate(() => (window.__polecam.points.find((p) => p.poleId === 'LCP-0002') || {}).boq.napType), 'LCP 1x4');
    await page.evaluate((i) => window.__polecam.openEditorFor(i), `${k}n1`); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
    const f = () => page.evaluate(() => { const r = document.querySelector('#editor .boqrow[data-k="napType"]'); return { v: r.querySelector('select').value, t: (r.querySelector('.oldbox') || {}).textContent || '', hid: (r.querySelector('.oldbox') || { hidden: true }).hidden }; });
    const a = await f(); assert.equal(a.v, 'LCP 1x8', 'its kind kept'); assert.match(a.t, /Change to LCP 1x4$/);
    await page.click('#editor .boqrow[data-k="napType"] .oldbox button'); await page.waitForTimeout(200); const c = await f(); assert.equal(c.v, 'LCP 1x4'); assert.equal(c.hid, true);
    await page.click('#edSave'); await page.waitForTimeout(700); assert.equal(await page.evaluate((i) => window.__polecam.points.find((p) => p.id === i).boq.napType, `${k}n1`), 'LCP 1x4'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
