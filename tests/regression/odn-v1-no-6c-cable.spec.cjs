/* What the owner asked (24 Dec 2026): "there is no 6C fiber right now. 12C light cable is the smallest as of now. 6C is not an endstate fiber (6c was previously used but not now)."
   In the app, on an As-Plan project of Version 1 drawn in 6C before: nothing changes by itself; the ODN network page says it and has one button, Change to 12C: its cables and their spans are
   the 12C light cable then, with the same numbers, and one Undo. A plan with no 6C has no such row; an As-Built has none (what was built stays as built). On a computer and a phone.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V = require('./_odnv1.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const cabs = async (page, P) => { const m = await R.metaOf(page, P); return { runs: m.fibers.map((f) => f.cab).join(), spans: [...new Set(m.links.map((l) => l[2]))].sort().join(), n: m.links.length }; };
const shown = (page) => page.evaluate(() => [...document.querySelectorAll('#odnNetB .odnleg h3, #odnNetB .odnlcp b')].map((x) => x.textContent.replace(/\d+C$/, 'C')));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a plan drawn in 6C: said on the network page, changed to 12C light cable by one button, the numbers kept; one Undo`, async () => {
  const P = `DEMO V1 SIX ${dn}`, L = V.toApp(P, { leg: 6 }), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnsix'); const was = await cabs(page, P), names = await shown(page); assert.deepEqual([was.runs, was.spans], ['CA72,L6,L6,L6,L6', 'CA72,L6'], 'nothing changed by itself');
    assert.match(await page.textContent('#odnNetB .odnsix'), /4 cables of 6C here .*SUB-FEEDER 1.*12C light cable/); const b = await page.locator('#odnNetB [data-six]').boundingBox(); assert.ok(b.height >= 43.5, `a button to tap: ${b.height}`);
    await page.click('#odnNetB [data-six]'); await page.waitForSelector('#cloBar:not([hidden]) [data-clo="sixundo"]'); assert.deepEqual(await cabs(page, P), { ...was, runs: 'CA72,L12,L12,L12,L12', spans: 'CA72,L12' }); assert.equal(await page.locator('#odnNetB .odnsix').count(), 0); assert.deepEqual(await shown(page), names, 'the same legs and LCPs'); assert.match(await page.textContent('#cloBarText'), /4 cables are now 12C light cable/);
    await page.evaluate(() => document.querySelector('#cloBar [data-clo="sixundo"]').click()); await page.waitForTimeout(300); assert.deepEqual(await cabs(page, P), was, 'one Undo'); assert.equal(await page.locator('#odnNetB .odnsix').count(), 1); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a plan with no 6C has no such row, nor has an As-Built drawn in 6C', async () => {
  const P = 'DEMO V1 NEWER', B = 'DEMO V1 BUILT', L = V.toApp(P), K = V.toApp(B, { leg: 6, meta: { purpose: 'As-built' } }), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, [B]: { recs: K.recs, meta: K.meta } } });
  try {
    for (const p of [P, B]) { if (p === B) { await R.closeAll(page); await R.openProject(page, p); } await N.synced(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnleg'); assert.equal(await page.locator('#odnNetB .odnsix').count(), 0, p); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
