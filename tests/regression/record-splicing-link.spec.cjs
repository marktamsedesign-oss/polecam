/* What the owner saw: on the map a closure's, an ODF's, a site's or a dummy NAP's record had no link to its splicing details; only the Drawing had one.
   Found: 2026-12-23 (the owner's navigation list, gap 2). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: the record (its form) of what the splicing details show has "Splicing details ›": the splicing opens on it, its back button says ‹ Record, and it (the phone's
   Back too) comes back to that record, over the screen it was opened from. A change not saved is said first, nothing lost. A plain pole, a project with no
   cables, and a PAT have no such button.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/record-splicing-link.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const open = async (page, id) => { await page.evaluate((i) => window.__polecam.openEditorFor(i), id); if (!(await N.until(page, () => !document.getElementById('editor').hidden))) throw new Error('the record did not open'); await N.wait(page, 500); };
const link = (page) => page.evaluate(() => { const b = document.getElementById('splPinBtn'); return document.getElementById('splPinBox').hidden ? null : b.textContent; });
for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: a closure's record opens the splicing on it, and back to the record`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    await open(page, 'cfcl01'); assert.equal(await link(page), 'Splicing details \u203a'); await page.evaluate(() => document.getElementById('splPinBtn').scrollIntoView({ block: 'center' }));
    await page.click('#splPinBtn'); let fr = await N.splicePage(page); await N.wait(page, 500); assert.equal(await fr.evaluate(() => window.AskPage.state.panel.at), 'enc:cftp03', 'on that closure (the pole it stands on)'); const b = await N.back(fr); assert.deepEqual([b.t, b.say.split(' \u00b7 ')[0]], ['\u2039 Record', 'Back to the Record']);
    await N.goBack(page, fr); assert.ok(await N.until(page, () => !document.getElementById('editor').hidden)); await N.wait(page, 400); assert.deepEqual(await N.sheets(page), ['editor']); assert.equal(await N.recId(page), 'CL-0701', 'that record');
    await page.click('#splPinBtn'); fr = await N.splicePage(page); await N.wait(page, 400); await page.goBack(); assert.ok(await N.until(page, () => !document.getElementById('editor').hidden), 'the phone\'s Back too'); await N.wait(page, 400); await page.goBack(); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), [], 'then the map');

    /* over the Drawing: its card, the record, the splicing, and back the same way */
    await N.drawing(page); await page.evaluate(() => window.__polecam.drwShow('cfcl01')); await N.wait(page, 300); const c = await N.card(page), at = await N.look(page); await page.click('#drawCardRec'); await N.until(page, () => !document.getElementById('editor').hidden); await N.wait(page, 500);
    await page.click('#splPinBtn'); fr = await N.splicePage(page); await N.wait(page, 400); await N.goBack(page, fr); await N.until(page, () => !document.getElementById('editor').hidden); await N.wait(page, 400); assert.deepEqual(await N.sheets(page), ['drawing', 'editor']);
    await page.goBack(); await N.wait(page, 700); assert.deepEqual(await N.sheets(page), ['drawing']); assert.deepEqual([(await N.card(page)).t, await N.look(page)], [c.t, at]); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. a site, an ODF and a dummy NAP have it; a plain pole not; a change not saved is said first; no cables or a PAT: none', async () => {
  const dn = (b) => { const r = b.recs.find((x) => x.id === 'cftp04'); b.recs.push({ ...r, id: 'cfnap1', element: 'NAP', poleId: 'DN-0701', poleType: undefined, boq: { napType: 'Dummy NAP' } }); };
  const P = N.proj({ splice2: N.SAVED, edit: dn }), Q = N.proj({ name: 'DEMO NO CABLES', tag: 'q', cables: false }), R = N.proj({ name: 'DEMO ACCEPTANCE', tag: 'r', edit: (b) => { b.meta.mode = 'acceptance'; b.meta.purpose = 'PAT'; b.recs.forEach((r) => { r.kind = 'acceptance'; }); } });
  const { ctx, page, errors } = await N.open(env, { projects: N.set(P, Q, R), dev: N.PHONE412 }); const shut = async () => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.goBack(); await N.wait(page, 500); };
  for (const [id, has] of [[N.S1, true], ['cfodf1', true], ['cfnap1', true], ['cftp02', false]]) { await open(page, id); assert.equal(!!(await link(page)), has, id); await shut(); assert.deepEqual(await N.sheets(page), [], id); }
  await open(page, 'cfcl01'); await N.wait(page, 900); await page.fill('#svRemarks', 'DEMO not saved'); await page.click('#splPinBtn'); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), ['editor'], 'still on the record'); assert.equal(await page.inputValue('#svRemarks'), 'DEMO not saved'); assert.match(await page.evaluate(() => document.getElementById('toast').textContent), /^Save the changes of this record first/);
  await page.click('#edSave'); await N.until(page, () => document.getElementById('editor').hidden); await N.wait(page, 400);
  for (const [n, id] of [[Q.name, 'qcfcl01'], [R.name, 'rcfcl01']]) { await N.openProject(page, n); await open(page, id); assert.equal(await link(page), null, n); await shut(); }
  assert.deepEqual(errors, []); await ctx.close();
});
