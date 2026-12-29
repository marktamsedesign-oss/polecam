/* Regression test (data links 20 and 22; the owner, 25 Dec 2026, asked for the number of 1:4s, 1:8s and 1:16s on the BOQ). What the user would have seen: one NAP of the As-Plan changed to the other splitters
   (two 1:8s instead of one 1:16, or the other way in Version 1), and its As-Built's BOQ said "planned 9, built 8" with nothing changed on the site; and the project's own KMZ, taken into another project,
   brought that NAP back on its version's splitters. The KMZ and the reference an As-Built starts with did not say the splitters.
   Found: 2026-12-25, before the release of beta 7.77. Fixed in: Beta 7.77 / 2.45.79.
   The rule: a NAP on the other splitters than its version's says so in the KMZ (nap_splitters, splitters), the planned column counts it as the As-Plan had it, whatever the As-Built changes later, and
   the app's own KMZ brings it back (with an 1x8), one Undo as before. One on its version's splitters: the KMZ is as it was. CORE and ACCESS: never written.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-nap-splitters-planned-and-in-the-kmz.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), K = require('./_link.cjs'), G = require('./_odnkml.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const other = () => 2 /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too: the other way is two 1:8s in both) */, TWO = ['L901_N02', 'L902_N02'];
/** Those NAPs on n splitters, as the project keeps it. */
const put = (page, ids, n) => page.evaluate(([I, k]) => { const V = window.__polecam, m = V.S.meta[V.S.project], S = { ...((m.odn || {}).split || {}) }; V.odn.tree().naps.filter((z) => I.includes(z.name || z.id)).forEach((z) => { S[z.key] = k; }); V.S.meta[V.S.project] = { ...m, odn: { ...m.odn, split: S } }; V.persist(); return Object.keys(S).length; }, [ids, n]);
/** { NAP: its splitters } of the open project. */
const sp = (page) => page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project]; return Object.fromEntries(V.odn.tree().naps.map((z) => [z.name || z.id, `${window.GeOdn.splitsOf(m, z.key, z.size)} x 1:${z.size / window.GeOdn.splitsOf(m, z.key, z.size)}`]).sort((a, b) => (a[0] < b[0] ? -1 : 1))); });
const rows = (f) => f.rows.filter((r) => /^(NAP|Splitter)$/.test(r[0])).map((r) => [r[0], r[1], r[3], r[4], r[5]]);
const one = '16 ports (1 × 1:16)', two = '16 ports (2 × 1:8)';

for (const ver of [2, 1]) test(`Version ${ver}: two NAPs of the As-Plan on the other splitters: planned as they are, no difference; one changed on the As-Built: that one alone`, { timeout: 300000 }, async () => {
  const P = `DEMO SPLIT ${ver}`, B = `${P} BUILT`, L = W.toApp(P, { meta: { odn: { ver, nap: 16 } } }), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const all = Object.keys(await sp(page)).length; assert.equal(await put(page, TWO, other(ver)), 2); const n16 = all - 2, n8 = 2;
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page);
    assert.deepEqual(rows(await K.boqFile(page)), [['NAP', one, n16, n16, 0], ['NAP', two, n8, n8, 0], ['Splitter', '1:4', 3, 3, 0], ['Splitter', '1:8', 2 * n8, 2 * n8, 0], ['Splitter', '1:16', n16, n16, 0]]);
    await put(page, ['L901_N01'], other(ver)); const d = -1; assert.deepEqual(rows(await K.boqFile(page)), [['NAP', one, n16, n16 + d, d], ['NAP', two, n8, n8 - d, -d], ['Splitter', '1:4', 3, 3, 0], ['Splitter', '1:8', 2 * n8, 2 * (n8 - d), -2 * d], ['Splitter', '1:16', n16, n16 + d, d]], 'what the As-Built has changed'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const [dn, dev, ver] of [['computer, Version 2', R.COMPUTER, 2], ['phone, Version 1', R.PHONE, 1]]) test(`${dn}: the project's own KMZ brings the splitters and an 1x8 back; Undo`, { timeout: 300000 }, async () => {
  const P = `DEMO SPLIT KMZ ${ver}`, E = `DEMO SPLIT EMPTY ${ver}`, L = W.toApp(P, { meta: { odn: { ver, nap: 16 } } }), nap = L.recs.find((r) => r.nap && /1x16/.test(r.boq.napType || '') && !r.nap2); if (nap) nap.boq.napType = 'NAP 1x8'; assert.ok(nap, 'a NAP for the 1x8');
  let kml = '', was = null, plain = '';
  { const { page, ctx } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try {
    await N.synced(page); plain = await page.evaluate(() => window.__polecam.xc.kmz()); assert.doesNotMatch(plain, /name="(?:nap_splitters|nap2_splitters|splitters)"/, 'on its version’s splitters: the KMZ as it was'); const T = Object.entries(await sp(page)).filter((x) => !/^1 x 1:8$/.test(x[1])).slice(0, 2).map((x) => x[0]); await put(page, T, other(ver)); was = await sp(page); assert.equal(new Set(Object.values(was)).size, 3, `the three kinds: ${JSON.stringify(was)}`); kml = await page.evaluate(() => window.__polecam.xc.kmz());
    assert.equal((kml.match(/name="splitters"/g) || []).length, 2); assert.equal((kml.match(/name="nap2?_splitters"/g) || []).length, 2); if (ver === 2) assert.equal((kml.match(/NAP 2 x 1:8/g) || []).length, 2, 'said in its pin’s words'); } finally { await ctx.close(); } }
  const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: E, projects: { [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver, nap: 16 } } } } });
  try {
    await G.load(page, kml, 'DEMO SPLIT.kml'); const m0 = await page.evaluate(() => JSON.stringify(window.__polecam.S.meta[window.__polecam.S.project].odn)); await G.go(page); const a = await G.asks(page); await G.press(page, a.b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page);
    assert.deepEqual(await sp(page), was, 'every NAP with what is in it'); assert.deepEqual(errors, []);
    await G.undo(page); assert.equal(await page.evaluate(() => window.__polecam.points.length), 0); assert.equal(await page.evaluate(() => JSON.stringify((window.__polecam.S.meta[window.__polecam.S.project].odn || {}).split || {})), JSON.stringify(JSON.parse(m0).split || {}), 'Undo: as it was');
  } finally { await ctx.close(); }
});
