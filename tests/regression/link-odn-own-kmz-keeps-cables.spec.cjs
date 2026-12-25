/* Regression test (data links 22 and 37; the owner's gap 27, 25 Dec 2026). What the user saw: a plan exported as KMZ and taken into a new ODN project. Its NAPs came back right, its cables did not: the existing
   feeder came back as a new one with another ID and was counted in the BOQ (279 m of feeder cable to buy), an underground sub-feeder came back aerial, in Version 1 a 24C one as 12C; and the NAPs of a
   Version 1 plan taken into a Version 2 project came back on the other splitters.
   Found: 2026-12-25. Fixed in: Beta 7.78 / 2.45.80.
   The rule: the KMZ of an ODN project says of each cable whether it is new or existing, its type, its size, the ID typed (alone) and how an underground one is laid; taken in, each comes back so, an existing one
   with no span of its own. The owner's choice: each NAP keeps the splitters it had, whatever the version of the project it goes into. A file made before this: what it says (existing, the size, the ID), the
   type the usual one for the size. A second take adds nothing; one Undo takes it all back. The KMZ of CORE and ACCESS has none of these data.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, _odnv1.cjs).
   Run: node --test tests/regression/link-odn-own-kmz-keeps-cables.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), K = require('./_link.cjs'), G = require('./_odnkml.cjs'), NET = { 2: require('./_odnnet.cjs'), 1: require('./_odnv1.cjs') };
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const key = (a, b) => [a, b].sort().join('|'), hops = (f) => new Set(f.path.slice(1).map((x, i) => key(f.path[i], x)));
/** The network with an existing 72C feeder and SUB-FEEDER 2 a 24C underground cable, as a project. o.id: the feeder's cable ID ('' : none); o.ugm: how the underground one is laid. */
function plan(P, ver, o) {
  const L = NET[ver].toApp(P), F = L.meta.fibers; Object.assign(F[0], { ex: true, cores: 72 }, o && o.id === '' ? {} : { cableId: 'DEMO-FDR1' }); F[2].cab = 'CU24'; if (o && o.ugm) F[2].ugm = o.ugm; const out = hops(F[0]), ug = hops(F[2]);
  L.meta.links = L.meta.links.filter((l) => !out.has(key(l[0], l[1]))).map((l) => (ug.has(key(l[0], l[1])) ? [l[0], l[1], 'CU24'] : l)); return L;
}
/** That plan's KMZ, as Export writes it, and what its NAPs are on. */
async function own(P, ver, o, dev) { const L = plan(P, ver, o), { page, ctx } = await env.open({ dev: dev || R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try { await N.synced(page); return { kml: await page.evaluate(() => window.__polecam.xc.kmz()), naps: await splits(page), cabs: await cables(page) }; } finally { await ctx.close(); } }
const splits = (page) => page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project], o = {}; V.odn.tree().naps.filter((z) => z.size === 16).forEach((z) => { const n = window.GeOdn.splitsOf(m, z.key, z.size), k = `${n} × 1:${16 / n}`; o[k] = (o[k] || 0) + 1; }); return o; });
const cables = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => [f.ex ? 'existing' : 'new', f.ex ? f.cores : '', f.cab, f.cableId || '', f.ugm || ''].join(' ').trim().replace(/ +/g, ' ')).sort());
const spans = (page) => page.evaluate(() => (window.__polecam.S.meta[window.__polecam.S.project].links || []).length), feeder = (f) => f.rows.filter((r) => /^Feeder cable/.test(r[0]));
/** An empty ODN As-Plan of version v, the file taken into it. */
async function into(v, kml, dev) { const E = `DEMO CABLES EMPTY ${v}`, o = await env.open({ dev: dev || R.COMPUTER, user: R.JUAN, project: E, projects: { [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver: v, nap: 16 } } } } }); await G.load(o.page, kml, 'DEMO CABLES.kml'); await take(o.page); return o; }
async function take(page) { await G.go(page); const a = await G.asks(page); await G.press(page, a.b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page); }
const WANT = { 2: { cabs: ['existing 72 CA72 DEMO-FDR1', 'new CU24', 'new F12', 'new F12'], spans: 12, was: 16 }, 1: { cabs: ['existing 72 CA72 DEMO-FDR1', 'new CU24', 'new L12', 'new L12', 'new L12'], spans: 13, was: 17 } };

for (const [v, dev] of [[2, R.COMPUTER], [1, R.PHONE]]) test(`Version ${v} into Version ${v}: each cable as it was; none of the existing feeder in the BOQ; taken again: nothing new; Undo`, { timeout: 300000 }, async () => {
  const A = await own(`DEMO CABLES ${v}`, v, null, dev), { page, ctx, errors } = await into(v, A.kml, dev); try {
    assert.deepEqual(A.cabs, WANT[v].cabs, 'the plan itself'); assert.deepEqual(await cables(page), WANT[v].cabs); assert.equal(await spans(page), WANT[v].spans, 'an existing cable has no span of its own'); assert.deepEqual(await splits(page), A.naps); assert.deepEqual(feeder(await K.boqFile(page)), [], 'nobody buys the feeder that is there');
    const sum = async () => page.evaluate(() => { const V = window.__polecam; return [V.fibers().length, V.points.length, V.S.meta[V.S.project].links.length]; }), n0 = await sum(); await G.go(page); const q = await G.asks(page), say = q ? q.text : (await R.said(page)).slice(-1)[0]; assert.match(q ? q.t + q.text : say, /nothing new/i, `taken again: ${say}`); if (q) await R.press(page, q.b[q.b.length - 1]); assert.deepEqual(await sum(), n0, 'as many cables as before'); await R.closeAll(page); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  const U = await into(v, A.kml, dev); try { await G.undo(U.page); assert.deepEqual([await cables(U.page), await spans(U.page), await U.page.evaluate(() => window.__polecam.points.length)], [[], 0, 0], 'one Undo: nothing left'); } finally { await U.ctx.close(); }
});

for (const [a, b, n, k] of [[1, 2, 8, '2 × 1:8'], [2, 1, 9, '1 × 1:16']]) test(`Version ${a} into Version ${b}: each NAP keeps the splitters it had, and so does the BOQ`, { timeout: 300000 }, async () => {
  const A = await own(`DEMO CABLES ${a}${b}`, a), { page, ctx, errors } = await into(b, A.kml); try {
    assert.deepEqual(A.naps, { [k]: n }); assert.deepEqual(await splits(page), { [k]: n }); const f = await K.boqFile(page); assert.equal(f.rows.filter((r) => r[0] === 'NAP' && r[1] === `16 ports (${k})`).reduce((t, r) => t + r[3], 0), n); assert.deepEqual(await cables(page), WANT[a].cabs, 'the cables too'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a feeder with no ID gets none; how the underground cable is laid comes back', { timeout: 300000 }, async () => {
  for (const v of [2, 1]) { const A = await own(`DEMO CABLES NOID ${v}`, v, { id: '', ugm: 'open' }), { page, ctx } = await into(v, A.kml); try { assert.deepEqual(await cables(page), WANT[v].cabs.map((x) => (/^existing/.test(x) ? 'existing 72 CA72' : /CU24/.test(x) ? 'new CU24 open' : x))); } finally { await ctx.close(); } }
});

test('a file made before this: existing, its size and its own ID; the type is the usual one for the size', { timeout: 300000 }, async () => {
  for (const v of [2, 1]) {
    const A = await own(`DEMO CABLES OLD ${v}`, v), B = await own(`DEMO CABLES OLD NOID ${v}`, v, { id: '' }), old = (kml) => kml.split('<Placemark>').map((p, i) => (!i ? p : ((q) => (/name="run"/.test(q) ? q.replace(/<Data name="status">.*?<\/Data>/g, '') : /name="fiber"/.test(q) ? q.replace(/<Data name="cores">.*?<\/Data>/g, '') : q))(p.replace(/<Data name="(?:cable_type|own_id|ugm|cdr|cd)">.*?<\/Data>/g, '')))).join('<Placemark>');
    for (const [X, id] of [[A, ' DEMO-FDR1'], [B, '']]) { const { page, ctx } = await into(v, old(X.kml)); try { assert.deepEqual(await cables(page), [`existing 72 F72${id}`, ...(v === 1 ? ['new F24', 'new L12', 'new L12', 'new L12'] : ['new F12', 'new F12', 'new F24'])]); assert.equal(await spans(page), WANT[v].spans); } finally { await ctx.close(); } }
  }
});

test('CORE and ACCESS: their KMZ has none of the new data; an ODN’s names and folders are as they were', { timeout: 300000 }, async () => {
  for (const net of ['core', 'access']) { const P = `DEMO CABLES ${net}`, L = plan(P, 2, { ugm: 'open' }); L.meta.net = net; delete L.meta.odn; const { page, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try { await N.synced(page); const kml = await page.evaluate(() => window.__polecam.xc.kmz()); assert.match(kml, /existing cable 72C/); assert.doesNotMatch(kml, /name="(?:cable_type|own_id|ugm|cdr|cd|cores)"/, net); } finally { await ctx.close(); } }
  const A = await own('DEMO CABLES NAMES', 2); assert.match(A.kml, /<Data name="cable_id"><value>DEMO-FDR1 FEEDER 1<\/value>/, 'cable_id as it was'); assert.match(A.kml, /<name>SUB-FEEDER 2 \*\d+<\/name>/); assert.doesNotMatch(A.kml, /name="splitters"/, 'a NAP on its version’s own splitters: not said');
});
