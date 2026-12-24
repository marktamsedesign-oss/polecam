/* Regression test (data link 23; the owner, 24 Dec 2026: "process these new data link fixes"; the choice "replace the old one after asking"). What the user saw: the planner's revised KMZ had
   "cluster1 - 60L" for "cluster1 - 40L": "Nothing new", and the plan, the BOQ and the design went on with 40 lines; a cluster with one corner moved came in beside the old one, 80 lines.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: a cluster the reference has changed (matched as in link-odn-revised-cluster-matched-by-name) is asked once, the project's and the reference's side by side: Replace, Keep the old one,
   Cancel. Replaced: its own id and place. One Undo. Both ways in: Take the reference's network, and the clusters' Take from the reference KMZ. The same file again still says nothing new.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnkml.cjs).
   Run: node --test tests/regression/link-odn-revised-reference-replaces-cluster.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), G = require('./_odnkml.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const MOVED = [[100, 30], [200, 30], [230, 330], [100, 310]];
/** The clusters in each place the user has them: the network page, the plan, the BOQ. */
const seen = async (page) => {
  const P = await K.networkPage(page), m = /(\d+) clusters?, (\d+) lines?/.exec(P.words), plan = await page.evaluate(async () => { const J = await window.__polecam.planJobNow(), A = (J.areas || (J.odn || {}).areas || []).filter((a) => a.k === 'cluster'); return A.map((a) => a.name); });
  const boq = await page.evaluate(async () => { const b = await window.__polecam.boqOut(); return b.rows.filter((r) => r[0] === 'Lines' && r[1] === 'In clusters').map((r) => r[3]); }), a = (await page.evaluate(() => window.__polecam.odn.areas())).filter((x) => x.k === 'cluster'); return { n: +m[1], lines: +m[2], plan, boq, id: a.map((x) => x.id), ring: a.map((x) => x.pts.length), a };
};
const short = (s) => [s.n, s.lines, s.plan.join(), s.boq.join()];

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: 40L came back as 60L: asked, Replace, Keep the old one, one Undo; then one corner moved`, { timeout: 240000 }, async () => {
  const P = `DEMO REVISED ${dn}`, L = G.project(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await G.synced(page); await G.load(page, G.kml()); await G.take(page); const s0 = await seen(page), odn0 = await G.odn(page); assert.deepEqual(short(s0), [1, 40, 'cluster1 - 40L', '40']);
    await G.go(page); assert.equal(await G.asks(page), null); assert.match(await page.textContent('.odksaid'), /^Nothing new/);
    await G.load(page, G.kml({ cluster: 'cluster1 - 60L' }), 'DEMO HLD R2.kml'); await G.go(page); let a = await G.asks(page); assert.ok(a, 'asked'); assert.match(a.t, /cluster has changed in the reference/); assert.match(a.text.replace(/\s+/g, ' '), /In the project In the reference cluster1 - 40L 40 lines, .* cluster1 - 60L 60 lines,/); assert.deepEqual(a.b, ['Replace', 'Keep the old one', 'Cancel']);
    assert.ok(await page.evaluate(() => { const [x, y] = [...document.querySelectorAll('.clodiff span')].map((e) => e.getBoundingClientRect()); return Math.abs(x.top - y.top) < 2 && y.left > x.right - 1 && y.right <= innerWidth; }), 'side by side, on the screen');
    await G.press(page, 'Cancel'); assert.deepEqual(await G.odn(page), odn0); await G.go(page); await G.press(page, 'Keep the old one'); assert.deepEqual(short(await seen(page)), [1, 40, 'cluster1 - 40L', '40']); assert.deepEqual(await G.odn(page), odn0);
    await G.go(page); await G.press(page, 'Replace'); await G.done(page); let s = await seen(page); assert.deepEqual(short(s), [1, 60, 'cluster1 - 60L', '60']); assert.deepEqual(s.id, s0.id, 'its own id'); await G.go(page); assert.equal(await G.asks(page), null, 'the same file again'); assert.match(await page.textContent('.odksaid'), /^Nothing new/); await R.closeAll(page);
    await G.undo(page); assert.deepEqual(short(await seen(page)), [1, 40, 'cluster1 - 40L', '40']); assert.deepEqual(await G.odn(page), odn0, 'one Undo: as it was');
    await G.load(page, G.kml({ ring: MOVED }), 'DEMO HLD R3.kml'); await G.go(page); a = await G.asks(page); assert.match(a.text, /another outline/); await G.press(page, 'Replace'); await G.done(page); s = await seen(page); assert.deepEqual(short(s), [1, 40, 'cluster1 - 40L', '40']); assert.notDeepEqual(s.a[0].pts, s0.a[0].pts, 'the new outline'); assert.deepEqual(s.id, s0.id); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the clusters\' own Take from the reference KMZ asks the same, with one Undo; with something new in the file too', { timeout: 240000 }, async () => {
  const P = 'DEMO REVISED TAKE', L = G.project(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    const tk = async () => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); await page.click('.artake'); await page.waitForTimeout(500); };
    await G.synced(page); await G.load(page, G.kml()); await tk(); assert.equal(await G.asks(page), null, 'a first take: not asked'); const s0 = await seen(page); assert.deepEqual(short(s0), [1, 40, 'cluster1 - 40L', '40']);
    await G.load(page, G.kml({ cluster: 'Cluster 1 - 60L', ring: MOVED }), 'DEMO HLD R2.kml'); await tk(); assert.match((await G.asks(page)).text, /60 lines, .*, another outline/); await G.press(page, 'Keep the old one'); assert.match(await page.textContent('#odnNetB'), /the project keeps its own cluster1 - 40L/); assert.deepEqual(short(await seen(page)), [1, 40, 'cluster1 - 40L', '40']);
    await tk(); await G.press(page, 'Replace'); assert.match(await page.textContent('.odnsaid'), /1 cluster replaced/); const s = await seen(page); assert.deepEqual(short(s), [1, 60, 'Cluster 1 - 60L', '60']); assert.deepEqual(s.id, s0.id); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); await page.click('.arundo'); await page.waitForTimeout(400); assert.deepEqual(short(await seen(page)), [1, 40, 'cluster1 - 40L', '40']);
    /* the whole network of the revised file: its new things first, then the changed cluster; Cancel at the second question: nothing is written */
    const was = await G.odn(page); await G.go(page); let a = await G.asks(page); assert.match(a.text, /1 cluster has changed: asked next\./); await G.press(page, 'Take it in'); assert.match((await G.asks(page)).t, /cluster has changed/); await G.press(page, 'Cancel'); assert.deepEqual(await G.odn(page), was); assert.equal(await page.evaluate(() => window.__polecam.fibers().length), 0);
    await G.go(page); await G.press(page, 'Take it in'); await G.press(page, 'Replace'); await G.done(page); assert.deepEqual(short(await seen(page)), [1, 60, 'Cluster 1 - 60L', '60']); await G.undo(page); assert.deepEqual(short(await seen(page)), [1, 40, 'cluster1 - 40L', '40']); assert.equal(await page.evaluate(() => window.__polecam.fibers().length), 0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
