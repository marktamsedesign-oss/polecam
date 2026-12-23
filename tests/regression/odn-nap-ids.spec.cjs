/* Regression: on ODN the app writes L901 on an LCP and L901_N01 to N04 on its NAPs, only where a box has no ID or has the one the app wrote; a typed ID stays.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D6): the LCP sits in its N01; the NAPs are named after it.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up network: the IDs in order along the leg and on the second cable; a typed ID kept, also after the LCP's fiber is
   changed by hand (the app's own IDs follow it); the app's ID saved with the pole's form stays the app's, an ID typed there is the user's; an approved project and an
   As-Built's IDs are not changed; the ODN network page lists them. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ids = (page, id) => page.evaluate((k) => Object.fromEntries(window.__polecam.points.filter((p) => p.nap).map((p) => [String(p.id).replace(k, ''), [p.napId || '', p.nap2Id || ''].filter(Boolean).join(' ')])), id(''));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: L901, its N01 to N04, L902, L906; a typed ID kept; an LCP's fiber changed by hand`, async () => {
  const P = 'DEMO ODN IDS', L = W.toApp(P, { box: (id) => (id === 'a6' ? { napId: 'TYPED-07' } : null) }), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); assert.deepEqual(await ids(page, L.id), { a2: 'L901 L901_N01', a3: 'L901_N02', d1: 'L901_N03', d2: 'L901_N04', a5: 'L902 L902_N01', a6: 'TYPED-07', a7: 'L902_N03', b2: 'L906 L906_N01', b3: 'L906_N02' });
    await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(500); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#odnNet button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim())), [], 'every button of the network page 44 px to tap'); assert.match(await page.textContent(`#odnNetB [data-lcp="${L.id('a5')}:1"]`), /L902.*F3 .* ODF F3.*its ID is typed: TYPED-07/);
    await page.click(`#odnNetB [data-lcp="${L.id('a5')}:1"] button`); await page.waitForTimeout(400); await page.locator('#askBox button', { hasText: 'F5' }).click(); await page.waitForTimeout(900);
    assert.deepEqual((await R.metaOf(page, P)).odn.lcp, { [`${L.id('a5')}:1`]: { f: 5 } }); const b = await ids(page, L.id); assert.equal(b.a5, 'L904 L904_N01', 'a skipped fiber skips the number'); assert.equal(b.a7, 'L904_N03'); assert.equal(b.a6, 'TYPED-07'); assert.equal(b.b2, 'L906 L906_N01');
    await R.closeAll(page); const edit = async (id, f) => { await page.evaluate((i) => window.__polecam.openEditorFor(i), L.id(id)); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(400); await page.evaluate(f); await page.click('#edSave'); await page.waitForTimeout(700); await R.closeAll(page); await N.synced(page); };
    await edit('a3', () => { document.getElementById('svRemarks').value = 'DEMO'; }); await edit('b3', () => { document.getElementById('napId').value = 'MINE-01'; });
    await page.evaluate((k) => window.__polecam.odn.put({ lcp: { [`${k}a2:1`]: { f: 3 } } }), L.id('')); await N.synced(page); const c = await ids(page, L.id); assert.equal(c.a3, 'L902_N02', 'saved with the form: still the app\'s, it follows'); assert.equal(c.b3, 'MINE-01', 'typed in the form: kept');
    assert.deepEqual((await R.metaOf(page, P)).odn.tree.lcps.map((x) => x[3]), [902, 903, 906], 'kept in the project, ids only'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an LCP set by hand goes with its record: Replace, Keep both (new record ids) and an As-Built from the As-Plan', async () => {
  const P = 'DEMO ODN HAND', L = W.toApp(P), odn = { ver: 2, nap: 16, lcp: { [`${L.id('a5')}:1`]: { f: 5 } } }, X = await R.shareRound(env, P, { recs: L.recs, metaA: { ...L.meta, odn }, metaB: { ...L.meta } });
  const hand = (page, name) => page.evaluate((n) => { const m = window.__polecam.S.meta[n].odn.lcp || {}, k = Object.keys(m)[0] || '', p = window.__polecam.points.find((x) => String(x.id) === k.split(':')[0]); return [p && p.project, p && p.poleId, m[k], (window.__polecam.odn.tree(n).lcps.find((l) => l.key === k) || {}).id]; }, name);
  try { assert.deepEqual(await hand(X.B.page, P), [P, 'DP-A5', { f: 5 }, 'L904'], 'Replace'); assert.deepEqual(await hand(X.B.page, X.bothName), [X.bothName, 'DP-A5', { f: 5 }, 'L904'], 'Keep both'); } finally { await X.close(); }
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: { ...L.meta, odn } } } });
  try { await N.synced(page); await N.newProject(page, { name: 'DEMO ODN HAND BUILT', purpose: 'As-built', from: P }); await N.synced(page); assert.deepEqual(await hand(page, 'DEMO ODN HAND BUILT'), ['DEMO ODN HAND BUILT', 'DP-A5', { f: 5 }, 'L904'], 'As-Built'); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});

test('an approved project and an As-Built\'s own IDs are not changed', async () => {
  const P = 'DEMO ODN APPR', Q = 'DEMO ODN BUILT', A = W.toApp(P, { meta: { approval: { by: 'Demo Inspector', at: N.T0 } } }), B = W.toApp(Q, { meta: { purpose: 'As-built' }, box: (id) => (id === 'a3' ? { napId: 'L950_N02', boq: { napType: 'NAP 1x16', napSt: 'New', napOdn: 'L950_N02' } } : null) });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: A.recs, meta: A.meta }, [Q]: { recs: B.recs, meta: B.meta } } });
  try {
    await N.synced(page); assert.ok(Object.values(await ids(page, A.id)).every((v) => !/L90/.test(v)) , 'approved: nothing written'); assert.ok((await R.metaOf(page, P)).approval);
    await R.openProject(page, Q); await N.synced(page); const b = await page.evaluate((q) => window.__polecam.points.filter((p) => p.project === q && p.nap).map((p) => p.napId), Q); assert.ok(b.includes('L950_N02'), 'an As-Built keeps the number it has'); assert.ok(b.includes('L901') && b.includes('L902_N03'), 'the empty ones are filled'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
