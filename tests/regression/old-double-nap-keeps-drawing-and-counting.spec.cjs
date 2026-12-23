/* Regression: a box that already is a Double NAP (or an LCP 1x8 or 1x16) keeps its kind, draws and counts as before; one tap changes it, one Undo brings it back.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner: Double NAP "removed from every project type, for new boxes only"; LCP "Always 1x4, offer change".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone: a project with a Double NAP on one pole and an LCP 1x16 on another: the BOQ, the Drawing and its form as before; the
   Drawing's card has Change to NAP 1x16 (Change to LCP 1x4), one tap changes the record and one Undo brings it back; an approved project asks first and Not now
   changes nothing; the form's own button is kept only with Save. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const project = (P, meta) => { const L = N.lineProject(P, 'CA24', 0.6, meta), k = P.toLowerCase().replace(/\W/g, '');
  for (const [i, t] of [[2, 'Double NAP'], [4, 'LCP 1x16']]) Object.assign(L.recs.find((r) => r.id === `${k}p${i}`), { nap: true, napId: `DEMO-B${i}`, boq: { owner: 'Electric', clamp: '8-10', napType: t, napSt: 'New' } }); return L; };
const boq = (page) => page.evaluate(() => window.__polecam.boqRows().filter((r) => r[0] === 'NAP').map((r) => [r[1], r[3]]).sort());
const kind = (page, id) => page.evaluate((i) => (window.__polecam.points.find((p) => p.id === i).boq || {}).napType, id);
const card = (page) => page.evaluate(() => { const b = document.getElementById('drawBoxNow'); return b && b.offsetParent !== null ? b.textContent : ''; });
const tapPole = N.pick, done = async (page) => { await page.waitForTimeout(500); await N.planShown(page); };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: an old Double NAP and an LCP 1x16 count and draw as before; one tap on the Drawing changes it, one Undo brings it back`, async () => {
  const P = 'DEMO OLD BOX', { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, projects: { [P]: project(P) } });
  try {
    assert.deepEqual(await boq(page), [['Double NAP', 1], ['LCP 1x16', 1]], 'the BOQ has them as they are');
    await page.evaluate((id) => window.__polecam.openEditorFor(id), 'demooldboxp2'); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
    const f = await page.evaluate(() => ({ v: document.getElementById('napTypeSel').value, has: [...document.querySelectorAll('#napTypeSel option')].map((o) => o.value), t: document.getElementById('napOldHint').textContent }));
    assert.equal(f.v, 'Double NAP', 'the form keeps its kind'); assert.equal(f.has.filter((v) => v === 'Double NAP').length, 1); assert.match(f.t, /stays as it is and counts as before/); assert.match(f.t, /Change to NAP 1x16$/);
    await R.closeAll(page);
    await N.drawing(page); const m0 = await N.items(page); assert.ok(m0.includes('nap:demooldboxp2') && m0.includes('nap:demooldboxp4'), 'drawn');
    await tapPole(page, 'demooldboxp4'); assert.equal(await card(page), 'Change to LCP 1x4');
    await tapPole(page, 'demooldboxp2'); assert.equal(await card(page), 'Change to NAP 1x16');
    if (dev === R.PHONE) { await page.click('#drawModeEdit'); await page.waitForTimeout(400); await tapPole(page, 'demooldboxp2'); const h = await page.evaluate(() => document.getElementById('drawCard').offsetHeight); assert.ok(h <= 84, `the card in Edit on a phone: one line and one row (${h} px)`); }
    await page.click('#drawBoxNow'); await done(page); assert.equal(await kind(page, 'demooldboxp2'), 'NAP 1x16'); assert.deepEqual(await boq(page), [['LCP 1x16', 1], ['NAP 1x16', 1]], 'the BOQ follows');
    await tapPole(page, 'demooldboxp2'); assert.equal(await card(page), '', 'nothing more to offer');
    await page.evaluate(() => document.getElementById('drawUndo').click()); await done(page); assert.equal(await kind(page, 'demooldboxp2'), 'Double NAP', 'one Undo'); assert.deepEqual(await boq(page), [['Double NAP', 1], ['LCP 1x16', 1]]);
    await tapPole(page, 'demooldboxp1'); assert.equal(await card(page), '', 'a pole without such a box: nothing'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an approved project: asked first (it ends the approval); Not now changes nothing; the form\'s button is kept only with Save', async () => {
  const P = 'DEMO OLD APPR', { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, projects: { [P]: project(P, { approval: { by: 'Demo Inspector', at: N.T0 } }) } }), id = 'demooldapprp2';
  const appr = () => page.evaluate((n) => !!(window.__polecam.S.meta[n] || {}).approval, P);
  try {
    await page.evaluate((i) => window.__polecam.openEditorFor(i), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
    assert.match(await page.textContent('#napOldHint'), /ends the approval/); await page.evaluate(() => window.__polecam.edTab('onpole')); await page.waitForTimeout(300); await page.click('#napOldHint button'); await page.waitForTimeout(200); assert.equal(await page.inputValue('#napTypeSel'), 'NAP 1x16');
    await R.closeAll(page); await page.evaluate(() => { const b = [...document.querySelectorAll('#askBox:not([hidden]) button')].find((x) => /discard|leave|don.t save/i.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(400); assert.equal(await kind(page, id), 'Double NAP', 'closed without Save: as it was');
    await N.drawing(page); await tapPole(page, id); await page.click('#drawBoxNow'); await page.waitForTimeout(400); assert.match(await page.textContent('#askBox'), /ends the approval/);
    await page.locator('#askBox button', { hasText: 'Not now' }).click(); await page.waitForTimeout(400); assert.equal(await kind(page, id), 'Double NAP'); assert.equal(await appr(), true, 'the approval stays');
    await page.click('#drawBoxNow'); await page.waitForTimeout(400); await page.locator('#askBox button', { hasText: 'Change to NAP 1x16' }).click(); await done(page); assert.equal(await kind(page, id), 'NAP 1x16'); assert.equal(await appr(), false); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
