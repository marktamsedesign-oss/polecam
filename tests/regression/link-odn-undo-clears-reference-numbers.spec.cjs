/* Regression test (data link 22; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: a reference KMZ taken in and undone; NAPs then added by hand on the same poles got
   the reference's numbers, not those along the cable: Undo took back the areas and the LCPs set by hand, not the kept numbers (meta.odn.lock).
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: one Undo of a taken reference, or of an accepted design, puts meta.odn back exactly as it was before the step, its kept numbers too, also when an export had made them.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnkml.cjs).
   Run: node --test tests/regression/link-odn-undo-clears-reference-numbers.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), G = require('./_odnkml.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/* the names of the second and the third NAP changed round: the take keeps them so, in the kept numbers */
const ROUND = G.kml({ names: ['L901N1', 'L901N3', 'L901N2', 'L901N4'] });
/** The network drawn and boxed by hand on the reference's poles (nothing typed), and how the app numbers it. */
const byHand = (page) => page.evaluate(async () => {
  const V = window.__polecam, id = (n) => V.points.find((p) => p.poleId === n || (n === 'OLT' && p.siteKind === 'OLT')).id, S = [1, 2, 3, 4, 5, 6, 7].map((i) => id(`DP-S1_${i}`)), M = [1, 2, 3, 4].map((i) => id(`DP-M${i}`));
  const box = (n, o) => { const p = V.points.find((x) => x.poleId === n); Object.assign(p, o.f); p.boq = { ...(p.boq || {}), ...o.b }; }; box('DP-S1_1', { f: { nap: true, napId: '', nap2: true, nap2Id: '' }, b: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }); [3, 5, 7].forEach((i) => box(`DP-S1_${i}`, { f: { nap: true, napId: '' }, b: { napType: 'NAP 1x16', napSt: 'New' } }));
  const m = V.S.meta[V.S.project], P = [[id('OLT'), ...M], [M[3], ...S]], k = ['L72', 'L12']; m.fibers = P.map((path, i) => ({ n: i + 1, cab: k[i], side: 'auto', ex: false, own: true, path, fromSt: '', toSt: '' })); m.links = P.flatMap((path, i) => path.slice(1).map((b, j) => [path[j], b, k[i]]));
  const T = V.odn.tree(); const by = new Map(V.points.map((p) => [p.id, p.poleId])); return T.naps.map((z) => [by.get(z.pole), z.id]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
});
const ALONG = [['DP-S1_1', 'L901_N01'], ['DP-S1_3', 'L901_N02'], ['DP-S1_5', 'L901_N03'], ['DP-S1_7', 'L901_N04']];

test('taken in with two names changed round, then Undo: meta.odn as before the take; NAPs added by hand on the same poles are numbered along the cable', { timeout: 180000 }, async () => {
  const P = 'DEMO UNDO NUMBERS', L = G.project(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await G.synced(page); await G.load(page, ROUND); const was = await G.odn(page); assert.equal(was.lock, undefined); await G.take(page); const T = await G.odn(page); assert.equal(Object.keys((T.lock || {}).naps || {}).length > 0, true, 'the reference\'s names are kept while it is taken'); assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.poleId === 'DP-S1_3').nap && window.__polecam.odn.tree().naps.find((z) => z.rec === window.__polecam.points.find((p) => p.poleId === 'DP-S1_3').id).id), 'L901_N03');
    await G.undo(page); assert.deepEqual(await G.odn(page), was, 'as before the take'); assert.deepEqual(await byHand(page), ALONG); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('with numbers kept by an export: before the take they come back as they were, made after it they go with it', { timeout: 180000 }, async () => {
  const lock = { ver: 2, legs: {}, lcps: { 'gone:1': [1, 7, 901] }, naps: { 'gone:2': ['gone:1', 1] } }, A = 'DEMO UNDO LOCK A', B = 'DEMO UNDO LOCK B', a = G.project(A), b = G.project(B);
  const { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: A, projects: { [A]: { recs: a.recs, meta: { ...a.meta, odn: { ...a.meta.odn, lock } } }, [B]: { recs: b.recs, meta: b.meta } } });
  try {
    await G.synced(page); await G.load(page, ROUND); let was = await G.odn(page); assert.deepEqual(was.lock.naps, lock.naps); await G.take(page); assert.notDeepEqual((await G.odn(page)).lock, was.lock); await G.undo(page); assert.deepEqual(await G.odn(page), was, 'the export\'s lock, exactly');
    await R.openProject(page, B); await G.synced(page); await G.load(page, ROUND, 'DEMO B.kml'); was = await G.odn(page); await G.take(page); await page.evaluate(() => { const V = window.__polecam, o = V.S.meta[V.S.project].odn; V.odn.put({ lock: { ...(o.lock || {}), ver: 2, legs: { x: 1 }, lcps: { y: [1, 7, 901] } } }); }); await G.undo(page); assert.deepEqual(await G.odn(page), was, 'made after the take: gone with it'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
