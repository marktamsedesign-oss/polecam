/* Regression test (data links 31 and 37; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: a feeder drawn in two RUNs is one cable on the ODN splicing page; the
   cable ID typed there went to its first RUN only, so the plan, the KMZ and the BOQ had it on one piece and not on the other.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: the ID typed for a cable is on every RUN of it, in one step for Undo. RUNs that already have different IDs: the first one's is shown and it says that they differ; none is changed
   until the user types, or presses Use … on all.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-feeder-in-two-runs-one-cable-id.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/* FEEDER 1 cut into two RUNs at DP-F2 */
const cut = (a, b) => ({ no: ['r1'], runs: [{ fid: 'r8', n: 1, size: 72, ex: false, cid: a || '', path: ['olt', 'f1', 'f2'] }, { fid: 'r9', n: 9, size: 72, ex: false, cid: b || '', path: ['f2', 'f3', 'f4'] }] });
const ids = (page, P) => page.evaluate((p) => Object.fromEntries(window.__polecam.S.meta[p].fibers.map((f) => [f.n, f.cableId || ''])), P);
const type = async (page, fr, fid, v) => { if (!(await fr.evaluate(() => document.getElementById('oCids').open))) await fr.click('#oCids summary'); await fr.fill(`[data-cid="${fid}"]`, v); await fr.press(`[data-cid="${fid}"]`, 'Enter'); await Q.saved(page, fr); };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: DEMO-01 typed for FEEDER 1: on both its RUNs, the plan, the KMZ and the BOQ; one Undo takes both off`, { timeout: 180000 }, async () => {
  const P = 'DEMO LINK TWO RUNS', L = W.toApp(P, cut()), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const fr = await Q.openSplicing(page), none = { 1: '', 2: '', 3: '', 4: '', 9: '' }; assert.deepEqual(await ids(page, P), none); await type(page, fr, L.id('r8'), 'DEMO-01'); assert.deepEqual(await ids(page, P), { ...none, 1: 'DEMO-01', 9: 'DEMO-01' }, 'both RUNs');
    await fr.click('#undoBtn'); await Q.saved(page, fr); assert.deepEqual(await ids(page, P), none, 'one Undo'); await fr.click('#redoBtn'); await Q.saved(page, fr); assert.deepEqual(await ids(page, P), { ...none, 1: 'DEMO-01', 9: 'DEMO-01' }, 'Redo'); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    const o = await page.evaluate(async () => { const V = window.__polecam; return { names: V.cabNames().fid, kml: await V.xc.kmz(), qty: V.qtySheetRows().filter((r) => /^FIBER_\d+$/.test(r[0])).map((r) => [r[0], r[4]]) }; });
    const two = [L.id('r8'), L.id('r9')].map((f) => o.names[f]); assert.ok(two.every((t) => /^DEMO-01 FEEDER 1/.test(t)), `the names: ${two}`); assert.deepEqual(o.qty.filter(([, v]) => /DEMO-01/.test(v)).map(([k]) => k).sort(), ['FIBER_1', 'FIBER_9'], 'the BOQ');
    const cab = o.kml.split('<Placemark>').map((p) => p.split('</Placemark>')[0]).filter((p) => /<LineString>/.test(p) && /DEMO-01/.test(p)); assert.ok(cab.length >= 2, `the KMZ: ${cab.length} pieces with it`);
    await N.drawing(page); const D = (await page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0]))).filter((t) => /(^|[^-])FEEDER 1/.test(t)); assert.ok(D.length >= 2 && D.every((t) => /DEMO-01/.test(t)), `the Drawing: ${D.join(' | ')}`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('its RUNs have different IDs already: the first one\'s shown and said; none changed until it is typed or pressed', { timeout: 120000 }, async () => {
  const P = 'DEMO LINK TWO IDS', L = W.toApp(P, cut('DEMO-01', 'DEMO-02')), { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const fr = await Q.openSplicing(page); await fr.click('#oCids summary'); const row = () => fr.evaluate((f) => { const i = document.querySelector(`[data-cid="${f}"]`), b = i.parentElement; return { v: i.value, t: b.textContent.replace(/\s+/g, ' ') }; }, L.id('r8'));
    const r = await row(); assert.equal(r.v, 'DEMO-01'); assert.match(r.t, /differ/i); assert.match(r.t, /DEMO-02/); assert.equal((await ids(page, P))[9], 'DEMO-02', 'not changed by itself');
    const b = fr.locator('#oCids button', { hasText: 'Use DEMO-01 on all' }), h = await b.boundingBox(); assert.ok(h && h.height >= 43.5, 'tall enough to tap'); await b.click(); await Q.saved(page, fr); assert.deepEqual(Object.values(await ids(page, P)).filter(Boolean), ['DEMO-01', 'DEMO-01']); assert.doesNotMatch((await row()).t, /differ/i);
    await fr.click('#undoBtn'); await Q.saved(page, fr); assert.equal((await ids(page, P))[9], 'DEMO-02', 'Undo'); await type(page, fr, L.id('r8'), 'demo-03'); assert.deepEqual([(await ids(page, P))[1], (await ids(page, P))[9]], ['DEMO-03', 'DEMO-03'], 'typed'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
