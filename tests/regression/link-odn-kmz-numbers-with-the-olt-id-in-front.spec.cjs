/* Regression test (data links 22, 49 and 54; the owner's list of 29 Dec 2026, gap 41). What the user saw: the NAPs of L901 put in an order by hand and exported as a KMZ; taken into a project that has the OLT ID in
   front, the order was gone, the NAPs numbered along the route again, and nothing said so. A planner's KMZ lost its numbers the same way, and a design with one trunk which cable an LCP is on.
   Found: 2026-12-26. Fixed in: Beta 7.83 / 2.45.85.
   The rule: a number is compared without the OLT ID in front. A KMZ taken in keeps its NAPs' and LCPs' numbers, with and without the OLT ID in front on either side; an LCP's own number with the OLT ID in front is not a
   name typed; a one-trunk design comes back on its own cables and fibers, also from a file of beta 7.82. The same KMZ a second time: nothing new.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs, _odnkml.cjs, _odntown.cjs).
   Run: node --test tests/regression/link-odn-kmz-numbers-with-the-olt-id-in-front.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const I = require('./_odnids.cjs'), G = require('./_odnkml.cjs'), H = require('./_odnroads.cjs'), { R, N, W, PRE } = I; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const FIELDS = (P) => [['Project Name', P], ['PLA ID', ''], ['OLT ID', 'DMO1-OLT-07'], ['OLT Name', 'DEMO OLT'], ['Site Name', '']], said = (page) => page.evaluate(() => (document.querySelector('.odksaid') || {}).textContent || '');
const open = (P, projects) => env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects }), empty = (E, pre) => ({ [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver: 2, nap: 16, ord: 1, ...(pre ? { pre: 1 } : {}) }, siteFields: FIELDS(E) } } });
const take = async (page, kml) => { await G.load(page, kml, 'DEMO IN.kml'); await G.go(page); const a = await G.asks(page); await G.press(page, a.b.find((x) => /^Take/.test(x)) || a.b[0]); if (await G.asks(page)) await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page); await page.waitForTimeout(900); };
const twice = async (page) => { const was = await I.ids(page); await G.go(page); assert.equal(await G.asks(page), null, 'nothing to ask'); assert.match(await said(page), /^Nothing new: all of the reference’s network is in the project already\./); await R.closeAll(page); assert.deepEqual(await I.ids(page), was); };
/** The first project's KMZ: L901's NAPs in an order set by hand (or an LCP named), the OLT ID in front. */
async function made(P, odn) { const { page, ctx, errors } = await open(P, I.project(P, { pre: 1, ...odn(W.toApp(P).id) })); try { await N.synced(page); await page.waitForTimeout(700); const was = await I.ids(page), kml = await page.evaluate(() => window.__polecam.xc.kmz()); assert.deepEqual(errors, []); return { was, kml }; } finally { await ctx.close(); } }
const ORDER = (id) => ({ naps: { [`${id('d2')}:1`]: [`${id('a2')}:1`, 2], [`${id('d1')}:1`]: [`${id('a2')}:1`, 3], [`${id('a3')}:1`]: [`${id('a2')}:1`, 4] } }), pick = (o, L) => Object.fromEntries(L.map((k) => [k, o[k]]));

test('1, 2 and 6. the app’s own KMZ with an order set by hand: into a project with the OLT ID in front, and into one without', { timeout: 300000 }, async () => {
  const M = await made('DEMO ORDER', ORDER); assert.deepEqual(pick(M.was, ['DP-A3', 'DP-D1', 'DP-D2']), { 'DP-A3': `${PRE}L901_N04`, 'DP-D1': `${PRE}L901_N03`, 'DP-D2': `${PRE}L901_N02` });
  const E = 'DEMO ORDER IN', A = await open(E, empty(E, 1)); try { await take(A.page, M.kml); const n = await I.ids(A.page), flat = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/').sort().join('/')])); assert.deepEqual(flat(n), flat(M.was), 'each NAP the number of the first project'); await twice(A.page); assert.deepEqual(A.errors, []); } finally { await A.ctx.close(); }
  const F = 'DEMO ORDER PLAIN', B = await open(F, empty(F, 0)); try { await take(B.page, M.kml); const n = await I.ids(B.page); assert.deepEqual([n['DP-A2'].split('/').sort(), n['DP-A3']], [['L901', 'L901_N01'], 'L901_N04'], 'the LCP is L901, not a name typed'); await twice(B.page); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});

test('3 and 6. a planner’s KMZ into a project with the OLT ID in front; one Undo', { timeout: 300000 }, async () => {
  const P = 'DEMO PLANNER', L = G.project(P), V = await open(P, { [P]: { recs: L.recs, meta: { ...L.meta, odn: { ver: 2, nap: 16, pre: 1 }, siteFields: FIELDS(P) } } }); try {
    const kept = () => V.page.evaluate(() => JSON.stringify(window.__polecam.points.map((p) => [p.poleId, p.napId, p.nap2Id, p.closure]).sort())), was = await kept(); await take(V.page, G.kml({ names: ['L901_N03', 'L901_N01', 'L901_N02', 'L901_N04'] })); const n = await I.ids(V.page), nap = (k) => String(n[k] || '').split('/').filter((x) => !/L\d+$/.test(x)).join();
    assert.deepEqual(['DP-S1_1', 'DP-S1_3', 'DP-S1_5', 'DP-S1_7'].map(nap), ['L901_N03', 'L901_N01', 'L901_N02', 'L901_N04'].map((x) => PRE + x)); await twice(V.page); assert.notEqual(await kept(), was); await V.page.evaluate(() => { const b = document.querySelector('#cloBar [data-clo="odlundo"]'); if (b) b.click(); }); await V.page.waitForTimeout(1200); assert.equal(await kept(), was, 'Undo: as before'); assert.deepEqual(V.errors, []);
  } finally { await V.ctx.close(); }
});

const TOWN = () => H.W.nap(H.W.town({ nx: 3, ny: 3 }), ['m4', 'm5', 'm9', 'm11', 's1_3', 's1_4', 's1_5', 's1_6', 's1_7', 's1_8', 's1_11', 's2_3', 's2_4', 's2_9', 's3_2', 's3_5', 's3_7', 's3_8', 's3_11']);
test('4 and 5. a design with one trunk: each LCP on its own cable and fiber again, also from a file of beta 7.82', { timeout: 300000 }, async () => {
  const P = 'DEMO TRUNK FRONT', A = await H.open(env, P, { I: TOWN(), with: (L) => { L.meta.odn.pre = 1; L.meta.siteFields = FIELDS(P); } }); let kml, was, kml2, was2; try { await H.design(A.page); await N.synced(A.page); was = await H.net(A.page); assert.deepEqual(was.notes, []); assert.ok(was.lcps.every((x) => x.startsWith(PRE)), was.lcps.join()); kml = await A.page.evaluate(() => window.__polecam.xc.kmz());
    await A.page.evaluate(() => { const V = window.__polecam, l = V.odn.tree().lcps.find((x) => /L904$/.test(x.id)); V.odn.put({ lcp: { [l.key]: { id: 'CORNER ONE' } } }); }); await N.synced(A.page); await A.page.waitForTimeout(500); was2 = await H.net(A.page); assert.ok(was2.lcps.some((x) => x.startsWith(`${PRE}CORNER ONE |`)), was2.lcps.join()); kml2 = await A.page.evaluate(() => window.__polecam.xc.kmz()); assert.deepEqual(A.errors, []); } finally { await A.ctx.close(); }
  const lcp = [...kml.matchAll(/<Data name="dsg_lcp"><value>([^<]*)<\/value>/g)].map((m) => m[1]); 
  const old = kml.replace(/(<Data name="dsg_lcp"><value>)([^<]*)(<\/value>)/g, (_, a, v, z) => a + v.split(' ').filter(Boolean).map((x) => PRE + x.replace(PRE, '')).join(' ') + z);
  await Promise.all([['DEMO TRUNK FRONT IN', kml, 'as written now', was], ['DEMO TRUNK FRONT OLD', old, 'as beta 7.82 wrote it', was], ['DEMO TRUNK FRONT NAME', kml2, 'an LCP named CORNER ONE', was2]].map(async ([E, k, t, w0]) => { const V = await open(E, empty(E, 1)); try { await take(V.page, k); const n = await H.net(V.page); const on = (L) => L.map((x) => x.split(' | ').slice(1).join(' | ')).sort(), own = w0 === was; for (const w of ['cables', 'lcps', 'naps', 'notes']) assert.deepEqual(own || w === 'cables' ? n[w] : on(n[w]), own || w === 'cables' ? w0[w] : on(w0[w]), `${t}: ${w}`); if (!own) assert.ok(Object.values(await I.ids(V.page)).join(' ').includes(`${PRE}CORNER ONE_N02`), 'its NAPs’ names'); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); } }));
  assert.ok(lcp.some((x) => /^L\d{3}( L\d{3})+$/.test(x)), `the numbers without the OLT ID: ${lcp.join(' | ')}`);
});

test('7. an LCP named by hand comes back with its name, its NAPs too', { timeout: 300000 }, async () => {
  const M = await made('DEMO CORNER', (id) => ({ lcp: { [`${id('a5')}:1`]: { id: 'CORNER' } } })); assert.equal(M.was['DP-A6'], `${PRE}CORNER_N02`); const E = 'DEMO CORNER IN', A = await open(E, empty(E, 1)); try { await take(A.page, M.kml); const n = await I.ids(A.page); assert.ok(n['DP-A5'].split('/').includes(`${PRE}CORNER`), n['DP-A5']); assert.equal(n['DP-A6'], `${PRE}CORNER_N02`); assert.deepEqual(A.errors, []); } finally { await A.ctx.close(); }
});
