/* Regression test (data links 22 and 37; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: the reference's feeder is named "DEMO-01 72C FEEDER"; taken in, FEEDER 1 had no
   cable ID, on the plan, the KMZ and the BOQ; and the app's own KMZ taken into an empty project gave its cables without their IDs.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: the ID is the one word before the size in a cable's name (GeOdnKmz.cidOf), and the app's own KMZ carries it as cable_id. Words that say what or where a cable is (PROPOSED, EXISTING, AE, UG,
   FEEDER 1, S1B1), and names of poles and pins, are never an ID; in doubt there is none. What was taken says how many IDs.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnkml.cjs).
   Run: node --test tests/regression/link-odn-reference-cable-ids-taken.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), G = require('./_odnkml.cjs'), KZ = require('../../app/modules/odn/kmz.js');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ids = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => [f.path.length, f.cableId || '']));

test('which name has an ID: one word with a letter and a number, by itself before the size; never a word of the trade, a cable\'s own number, a pole or a pin; in doubt none', () => {
  const at = (n, taken) => KZ.cidOf(n, taken); for (const [n, w] of [['DEMO-01 72C FEEDER', 'DEMO-01'], ['PROPOSED DEMO-01 72C AE FEEDER 1', 'DEMO-01'], ['demo-01: 72c', 'DEMO-01'], ['12C7Y26-00001 12C', '12C7Y26-00001']]) assert.equal(at(n), w, n);
  for (const n of ['12C', '72C FEEDER', 'PROPOSED 72C AE FEEDER 1', 'EXISTING 24C UG', 'S1', 'S1B1', 'S1B1 12C', 'FEEDER 1 72C', 'SUB-FEEDER 2 12C', 'L901 12C', 'L901_N01 12C', 'RUN 2 12C', 'F1-F12 12C', 'DEMO 72C', '1234 72C', 'DEMO-01-72C', 'DEMO-01 DEMO-02 72C', '', null]) assert.equal(at(n), '', String(n)); assert.equal(at('DP-M4 12C', { 'DP-M4': 1 }), '', 'a pole\'s name'); assert.equal(at('DP-M4 12C'), 'DP-M4');
  /* the pieces of one cable: the ID one of them has; two different ones: none */
  const L = G.project('X').recs, line = (n, a, b) => ({ n, f: 'FEEDER', c: G.I0.records.filter((r) => /^m[1-8]$/.test(r.id)).sort((x, y) => +x.id.slice(1) - +y.id.slice(1)).slice(a, b).map((r) => [+r.lat, +r.lon]) }), take = (a, b) => KZ.take({ points: [], polys: [], lines: [line(a, 0, 4), line(b, 3, 8)] }, { records: G.I0.records, runs: [], legs: 12 }).runs.map((r) => r.cid); assert.ok(L.length);
  assert.deepEqual(take('DEMO-01 72C FEEDER', '72C FEEDER'), ['DEMO-01']); assert.deepEqual(take('DEMO-01 72C FEEDER', 'DEMO-02 72C FEEDER'), ['']);
});
test('the reference\'s feeder has its ID: on the RUN, said, on the KMZ; the app\'s own KMZ into an empty project gives every cable its ID back', { timeout: 240000 }, async () => {
  const P = 'DEMO CABLE IDS', E = 'DEMO CABLE IDS EMPTY', L = G.project(P), e0 = G.project(E); let kml = '';
  { const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
    try {
      await G.synced(page); await G.load(page, G.kml({ feeder: 'DEMO-01 72C FEEDER' })); await G.take(page); assert.deepEqual(await ids(page), [[9, 'DEMO-01'], [8, ''], [7, '']]); assert.match(await page.evaluate(() => (document.querySelector('.odksaid') || document.querySelector('#cloBar')).textContent), /3 cables \(1 with its cable ID\)/);
      await page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project]; m.fibers = m.fibers.map((f, i) => ({ ...f, cableId: `DEMO-0${i + 1}` })); V.persist(); }); kml = await page.evaluate(() => window.__polecam.xc.kmz()); assert.deepEqual([...kml.matchAll(/<Data name="cable_id"><value>([^<]*)</g)].map((m) => m[1]), ['DEMO-01', 'DEMO-02', 'DEMO-03']); assert.deepEqual(errors, []);
    } finally { await ctx.close(); } }
  const { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: E, projects: { [E]: { recs: [], meta: e0.meta } } });
  try {
    await G.load(page, kml, 'DEMO OWN.kml'); await G.go(page); await G.press(page, (await G.asks(page)).b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); assert.deepEqual(await ids(page), [[9, 'DEMO-01'], [8, 'DEMO-02'], [7, 'DEMO-03']]); assert.match(await page.evaluate(() => (document.querySelector('.odksaid') || document.querySelector('#cloBar')).textContent), /3 cables \(with their cable IDs\)/); await G.undo(page); assert.deepEqual(await ids(page), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
