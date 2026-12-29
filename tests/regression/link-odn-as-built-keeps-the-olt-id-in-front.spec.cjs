/* Regression test (data links 40 and 49; the owner's list of 29 Dec 2026, gap 40). What the user saw: the plan had the OLT ID in front of every ID (DMO1-OLT-07_L901_N02); on the As-Built started from it a NAP added
   on site was only L901_N05, also after the OLT ID was typed in the As-Built's Project details.
   Found: 2026-12-26. Fixed in: Beta 7.83 / 2.45.85.
   The rule: an As-Built keeps the OLT ID its plan's IDs were issued with (meta.odn.preId), whatever is typed in its own Project details later. One made on beta 7.80 to 7.82, where it was emptied, gets it back from the
   IDs on its own records or its As-Plan, and a short ID the app wrote on it is made whole, once. An ID typed by hand stays; with the setting off every ID is as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-as-built-keeps-the-olt-id-in-front.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const I = require('./_odnids.cjs'), { R, N, Q, K, PRE } = I; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const preId = (page) => page.evaluate(() => (window.__polecam.S.meta[window.__polecam.S.project].odn || {}).preId || ''), P = 'DEMO FRONT PLAN', B = 'DEMO FRONT BUILT', open = (o, more) => env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { ...I.project(P, o), ...(more || {}) } });
const built = async (page) => { await N.synced(page); await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); }, look = async (page) => { await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(600); await R.closeAll(page); await N.synced(page); };
/** As beta 7.80 to 7.82 left it: the OLT ID emptied, the NAP added on site short. mark: as the app wrote it, not typed. */
const before783 = (page, mark) => page.evaluate(async ([m]) => { const V = window.__polecam, n = V.S.project; V.S.meta[n].odn.preId = ''; const p = V.points.find((x) => x.project === n && x.poleId === 'DP-A4'); Object.assign(p, { nap: true, napId: 'L901_N05', updated: new Date().toISOString(), boq: { ...p.boq, napType: 'NAP 1x16', napSt: 'New', ...(m ? { napOdn: 'L901_N05' } : {}) } }); V.persist(); }, [mark]);

test('1 and 2. a NAP added on site has the OLT ID in front too: record, network page, splicing, KMZ; no ID is said to be typed', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open({ pre: 1 }); try {
    await built(page); const was = await I.ids(page); assert.equal(was['DP-A3'], `${PRE}L901_N02`); await I.boxes(page, 'DP-A4', 'NAP 1x16'); await look(page); const now = await I.ids(page); assert.equal(now['DP-A4'], `${PRE}L901_N05`); assert.deepEqual({ ...now, 'DP-A4': undefined }, { ...was, 'DP-A4': undefined }, 'the plan’s IDs as they were'); assert.equal(await preId(page), 'DMO1-OLT-07');
    const W = await K.networkPage(page); assert.equal((W.words.match(/its ID is typed/g) || []).length, 0, 'none is typed'); assert.equal(W.names['DP-A4 NAP'], `${PRE}L901_N05`); assert.equal((await K.inKmz(page)).names['DP-A4 NAP'], `${PRE}L901_N05`); const fr = await Q.openSplicing(page); assert.ok((await fr.evaluate(() => window.AskPage.state.B.naps.map((z) => z.id))).includes(`${PRE}L901_N05`)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('3. another OLT ID typed on the As-Built: its IDs, and the one in front, stay as issued', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open({ pre: 1 }); try {
    await built(page); await I.boxes(page, 'DP-A4', 'NAP 1x16'); const was = await I.ids(page); await page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project]; m.siteFields = (m.siteFields || []).filter((x) => x[0] !== 'OLT ID').concat([['OLT ID', 'DMO1-OLT-99']]); V.persist(); }); await look(page); assert.equal(await preId(page), 'DMO1-OLT-07'); assert.deepEqual(await I.ids(page), was); assert.equal(was['DP-A4'], `${PRE}L901_N05`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const here of [true, false]) test(`4. an As-Built of beta 7.80 to 7.82, its As-Plan ${here ? 'on this device' : 'not here'}: the OLT ID is back, the short ID made whole`, { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await open({ pre: 1 }); try {
    await built(page); if (!here) await page.evaluate((p) => { const V = window.__polecam; for (let i = V.points.length - 1; i >= 0; i--) if (V.points[i].project === p) V.points.splice(i, 1); V.S.projects = V.S.projects.filter((x) => x !== p); delete V.S.meta[p]; V.persist(); }, P);
    await before783(page, true); await look(page); assert.equal(await preId(page), 'DMO1-OLT-07'); assert.equal((await I.ids(page))['DP-A4'], `${PRE}L901_N05`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('5. L901_N05 typed by hand on the As-Built stays as typed', { timeout: 200000 }, async () => { const { page, ctx, errors } = await open({ pre: 1 }); try { await built(page); await before783(page, false); await look(page); assert.equal((await I.ids(page))['DP-A4'], 'L901_N05'); assert.deepEqual(errors, []); } finally { await ctx.close(); } });

test('6. the setting off: the NAP added is L901_N05', { timeout: 200000 }, async () => { const { page, ctx, errors } = await open({}); try { await built(page); await I.boxes(page, 'DP-A4', 'NAP 1x16'); await look(page); const now = await I.ids(page); assert.equal(now['DP-A4'], 'L901_N05'); assert.equal(now['DP-A3'], 'L901_N02'); assert.deepEqual(errors, []); } finally { await ctx.close(); } });
