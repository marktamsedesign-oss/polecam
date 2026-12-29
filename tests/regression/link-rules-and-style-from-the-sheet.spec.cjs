/* Data links 56 and 57 (the owner's settings prompt of 29 Dec 2026, 3.6 and 4.3): what an admin or a coordinator sets once is what every phone of theirs works and draws with.
   Found: 2026-12-29. Fixed in: Beta 7.85 / 2.45.87, with the online sheet script v2.43.13.
   The rules: a field rule an admin changes counts on a vendor's phone after its Sync (the long spans of its route, the checklist of its PAT); a vendor's plan style, shared by its coordinator, is the look of a new project made on another phone of that vendor, and stays with that
   project; an older project keeps its own.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_roles.cjs).
   Run: node --test tests/regression/link-rules-and-style-from-the-sheet.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), Q = require('./_roles.cjs'), { R } = Q; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const N = 'DEMO ROUTE PROJECT', who = (st) => ({ aem: st.admPass.e, pass: st.admPass.pass }), sync = (page) => page.evaluate(() => window.__polecam.cloudSync(true));
test('56: the longest span and the checklist an admin sets, on a vendor’s phone', { timeout: 80000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), recs = R.poles(N, 4, { tag: 'rt1' }), ids = recs.map((r) => r.id), { page, ctx, errors } = await Q.phone(env, w, { ...maria, projects: [N], project: N, meta: { [N]: { mode: 'survey', purpose: 'As-plan', links: ids.slice(1).map((id, i) => [ids[i], id]) } } }, { records: recs }); try {
    const long = async () => { await Q.H.closeAll(page); await R.openRecords(page); const t = (await page.innerText('#list')).replace(/\s+/g, ' '); await Q.H.closeAll(page); return +((/(\d+) ?long spans?/i.exec(t) || [])[1] || -1); }; assert.equal(await long(), 0); assert.ok(w.post({ action: 'setRule', item: 'maxSpan', value: 12, was: 0, ...who(ana) }).ok); assert.ok(w.post({ action: 'setRule', item: 'defects', value: { Pole: ['Demo defect from the sheet'] }, was: 0, ...who(ana) }).ok); await sync(page); await page.waitForTimeout(500); assert.equal(await long(), 3, 'every span is longer than 12 m'); assert.deepEqual(await page.evaluate(() => window.__polecam.role13.pol().defects), { Pole: ['Demo defect from the sheet'] }); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('57: the vendor’s plan style is the look of a new project, and stays with it', { timeout: 100000 }, async () => {
  const w = await Q.world(), ana = Q.adminState(w, Q.ANA), maria = Q.joinState(w, Q.MARIA, 'vendor', ana), pia = Q.joinState(w, { ...Q.JUAN, name: 'Pia Demo', email: 'pia@demo-a.example' }, 'coord', maria); assert.ok(w.post({ action: 'setStyle', style: JSON.stringify({ plStyle: { demoMark: 'OUR STYLE' }, exp: { dxfPhotos: false } }), ckey: maria.companyKey, email: Q.MARIA.email, tok: maria.teamMe.tok }).ok);
  const { page, ctx, errors } = await Q.phone(env, w, { ...pia, plStyle: { demoMark: 'PIA OWN' } }); try {
    await require('./_odn.cjs').newProject(page, { name: 'DEMO NEW PLAN' }); assert.match(await page.evaluate(() => window.__polecam.S.project), /DEMO NEW PLAN/);
    const look = () => page.evaluate(() => { const S = window.__polecam.S; return [S.plStyle.demoMark, S.exp.dxfPhotos, ((S.meta[S.project] || {}).look || { plStyle: {} }).plStyle.demoMark]; }); assert.deepEqual(await look(), ['OUR STYLE', false, 'OUR STYLE']); await page.reload(); await page.waitForFunction(() => window.__gesaaUp && window.__polecam.S.project, null, { timeout: 40000 }); await page.waitForTimeout(700); assert.deepEqual(await look(), ['OUR STYLE', false, 'OUR STYLE']); assert.equal(await page.evaluate(() => (window.__polecam.S.lookMine || {}).plStyle.demoMark), 'PIA OWN', 'this phone’s own waits for its other projects'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
