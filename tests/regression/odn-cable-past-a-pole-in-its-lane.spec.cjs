/* What the owner asked (24 Dec 2026, a photo of a plan with two 12C sub-feeders drawn on each other): "allow some offset on the cable running on the same road and poles to make
   them viewable correctly and separately so that the implementation team will not see it as a single file due to overlapping but will see it as 2 separate cables". One
   sub-feeder went straight from its first pole to its third, 3.5 m past the second, where the other one's NAP stands: they shared no span, so each had the middle.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards, in the app (app.js fibBeside, odnPastBox; as drawn only): on an ODN project
   - a cable that runs past a pole another cable stops at is drawn past it in its own lane: on the map, and in what the plan is made from (fibs[].by, .pass);
   - nothing recorded changes: the cable's points, its spans, the lengths and the quantities;
   - a cable that only crosses the other one's way, or runs on another street, stays as it is; so does an ACCESS project.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-cable-past-a-pole-in-its-lane.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

/** An OLT, a feeder to T1, there SUB-FEEDER 1 by T2 (its LCP and N01) and T3 (its N02), SUB-FEEDER 2 past T2 straight to T3 and on to T4 (its LCP and N01); a third cable crosses the way. */
function made(P, net) {
  const k = P.toLowerCase().replace(/\W/g, ''), box = (l, n, lcp) => ({ nap: true, napId: '', ...(lcp ? { nap2: true, nap2Id: '' } : {}), boq: { napType: 'NAP 1x16', ...(lcp ? { nap2Type: 'LCP 1x4' } : {}) } });
  const recs = [N.site(P, `${k}o`, 'DEMO OLT', 'OLT', 0, 0), N.pole(P, `${k}t1`, 'T1', 100, 0), N.pole(P, `${k}t2`, 'T2', 200, 3.5, box(1, 1, true)), N.pole(P, `${k}t3`, 'T3', 300, 0, box(1, 2)), N.pole(P, `${k}t4`, 'T4', 400, 0, box(2, 1, true)), N.pole(P, `${k}x1`, 'X1', 250, 80), N.pole(P, `${k}x2`, 'X2', 252, -80), N.pole(P, `${k}x3`, 'X3', 330, -80)];
  const f = (n, cab, ids) => ({ n, fid: `${k}f${n}`, cab, side: 'auto', ex: false, path: ids.map((x) => k + x), fromSt: '', toSt: '', o: R.JUAN.name, t: R.T0 }), F = [f(1, 'F72', ['o', 't1']), f(2, 'F12', ['t1', 't2', 't3']), f(3, 'F12', ['t1', 't3', 't4']), f(4, 'F12', ['x1', 'x2', 'x3'])];
  return { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: F.flatMap((q) => q.path.slice(1).map((id, i) => [q.path[i], id, q.cab])), fibers: F, ...(net ? { net, ...(net === 'odn' ? { odn: { ver: 2, nap: 16 } } : {}) } : {}) } };
}
const job = (page) => page.evaluate(async () => { const J = await window.__polecam.planJobNow(), id = new Map(J.pts.map((p) => [p.id, p.poleId])), nm = (L) => (L || []).map((x) => id.get(x)); return { fibs: J.fibs.map((f) => ({ n: f.n, path: nm(f.path), by: nm(f.by), pass: (f.pass || []).map(nm), lanes: f.steps.map((s) => `${s.k}/${s.n}${s.gap ? ' gap' : ''}`) })), spans: J.spans.map((s) => `${id.get(s.ia)}-${id.get(s.ib)} ${s.lenW}`).sort() }; });
/** the lines the map draws, in metres from the made-up middle */
const lines = (page) => page.evaluate(() => window.__polecam.fibLanes().filter((x) => x.ll).map((x) => x.ll));
const M = (q) => [(q[1] - 125.6) * 111320 * Math.cos(7.105 * Math.PI / 180), (q[0] - 7.105) * 110574];

test('ODN: a cable past another one\u2019s pole has its own lane there; what is recorded stays', async () => {
  const P = 'DEMO BESIDE', { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: made(P, 'odn') } });
  try {
    await N.synced(page); const J = await job(page), f = (n) => J.fibs.find((x) => x.n === n);
    assert.deepEqual(f(2), { n: 2, path: ['T1', 'T2', 'T3'], by: [], pass: [], lanes: f(2).lanes }); assert.deepEqual([f(3).path, f(3).by, f(3).pass], [['T1', 'T2', 'T3', 'T4'], ['T2', 'T3'], [['T1', 'T3']]], 'drawn past T2 (it is not on it) and past T3\u2019s NAP (the other cable feeds it)');
    assert.deepEqual(f(2).lanes.map((x) => x.slice(-1)), ['2', '2']); assert.deepEqual(f(3).lanes.map((x) => x.slice(-1)), ['2', '2', '1']); [0, 1].forEach((i) => assert.notEqual(f(2).lanes[i], f(3).lanes[i], 'another lane each'));
    assert.deepEqual([f(4).path, f(4).by, f(4).pass], [['X1', 'X2', 'X3'], [], []], 'a cable that crosses: as it is'); assert.ok(J.spans.some((x) => /^T1-T3 220$/.test(x)), J.spans.join(', ')); assert.equal(J.spans.length, 7, 'its spans as recorded');
    const own = (await R.metaOf(page, P)).fibers.map((x) => x.path.length); assert.deepEqual(own, [2, 3, 3, 3], 'the record: untouched');
    const L = (await lines(page)).map((x) => x.map(M)); assert.equal(L.length, 4); const at200 = L.filter((x) => x.length > 2 && x.some((q) => Math.abs(q[0] - 200) < 15)).map((x) => x.find((q) => Math.abs(q[0] - 200) < 15)); assert.equal(at200.length, 2, 'both go by T2 on the map'); assert.ok(Math.hypot(at200[0][0] - at200[1][0], at200[0][1] - at200[1][1]) > 0.5, 'side by side'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('An ACCESS project: the same cables as before', async () => {
  const P = 'DEMO ACCESS', { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: made(P, '') } });
  try { await page.waitForTimeout(500); const J = await job(page), f = J.fibs.find((x) => x.n === 3); assert.deepEqual([f.path, f.by, f.pass, f.lanes], [['T1', 'T3', 'T4'], [], [], ['0/1', '0/1']]); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
