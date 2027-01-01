/* Regression test (data link 23; the owner, 25 Dec 2026: "Another round of fixing", gap 25). What the user saw: the planner's revised KMZ had the boundary L901N1 with one corner moved: "Nothing new: all of
   the reference's network is in the project already", and the plan went on with the old outline.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule: a NAP boundary the reference has changed (its NAP has another outline in the project, whichever corner is first and whichever way round) is asked in the same question as the clusters: Replace,
   Keep the old one, Cancel. Replaced: its own id, NAP and place. One Undo. Both ways in. One that would lie over another NAP's boundary is not offered: left, with why. "Nothing new" says what was left.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnkml.cjs).
   Run: node --test tests/regression/link-odn-revised-nap-boundary-asked.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), G = require('./_odnkml.cjs'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/* the boundary L901N1 of the reference: as it is, one corner moved, the same corners from the third one on and the other way round; one more for L901N2 */
const RING = [[120, 30], [190, 30], [190, 80], [120, 80]], MOVED = [[120, 30], [190, 30], [195, 90], [120, 80]], TURNED = [[190, 80], [190, 30], [120, 30], [120, 80]], poly = (n, L) => `<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${L.concat([L[0]]).map(([x, y]) => { const q = W.ll(x, y); return `${q[1]},${q[0]},0`; }).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
const kml = (ring, o, more) => { const t = G.kml(o), a = poly('L901N1', RING); assert.ok(t.includes(a)); return t.replace(a, poly('L901N1', ring) + (more || []).map(([n, L]) => poly(n, L)).join('')); };
const areas = async (page) => (await page.evaluate(() => window.__polecam.odn.areas())).map((a) => ({ id: a.id, k: a.k, nap: a.nap || '', name: a.name, pts: a.pts })), bnd = (L) => L.find((a) => a.k === 'nap');
const at = (L) => L.map(([x, y]) => W.ll(x, y).map((v) => +v.toFixed(7))), near = (a, b) => a.length === b.length && a.every((p, i) => Math.abs(p[0] - b[i][0]) < 3e-7 && Math.abs(p[1] - b[i][1]) < 3e-7);
const napOf = (page, key) => page.evaluate((k) => { const z = window.__polecam.odn.tree().naps.find((x) => x.key === k); return z ? z.id : ''; }, key), left = (page) => page.evaluate(() => [...document.querySelectorAll('.odkleft .odnline')].map((e) => e.textContent).join('\n'));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Take the reference's network, one corner of L901N1's boundary moved: asked; Replace, Undo, Keep the old one, Cancel; the same corners from another one: nothing new`, { timeout: 240000 }, async () => {
  const P = `DEMO BOUND ${dn}`, L = G.project(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await G.synced(page); await G.load(page, kml(RING)); await G.take(page); const a0 = await areas(page), b0 = bnd(a0), odn0 = await G.odn(page); assert.ok(near(b0.pts, at(RING))); assert.equal(await napOf(page, b0.nap), 'L901_N01');
    await G.load(page, kml(MOVED), 'DEMO HLD R2.kml'); await G.go(page); let a = await G.asks(page); assert.ok(a, 'asked'); assert.equal(a.t, 'A NAP boundary has changed in the reference'); assert.match(a.text.replace(/\s+/g, ' '), /In the project In the reference L901_N01 NAP boundary, .* m² L901_N01 NAP boundary, .* m², another outline/); assert.deepEqual(a.b, ['Replace', 'Keep the old one', 'Cancel']);
    await G.press(page, 'Cancel'); assert.deepEqual(await G.odn(page), odn0); await G.go(page); await G.press(page, 'Keep the old one'); assert.deepEqual(await G.odn(page), odn0); assert.match(await left(page), /L901N1: not taken: the project keeps its own L901N1/, 'said');
    await G.go(page); await G.press(page, 'Replace'); await G.done(page); const a1 = await areas(page), b1 = bnd(a1); assert.equal(a1.filter((x) => x.k === 'nap').length, 1, 'one boundary'); assert.ok(near(b1.pts, at(MOVED)), 'the new outline'); assert.deepEqual([b1.id, b1.nap], [b0.id, b0.nap], 'its own id and NAP'); assert.deepEqual(a1.map((x) => x.id), a0.map((x) => x.id), 'its place in the list');
    await page.evaluate(() => window.__polecam.odn.open()); assert.match(await page.textContent('.odksaid'), /1 NAP boundary replaced/); await G.go(page); assert.equal(await G.asks(page), null, 'the same file again'); assert.match(await page.textContent('.odksaid'), /^Nothing new/); await R.closeAll(page);
    await G.undo(page); assert.deepEqual(await G.odn(page), odn0, 'one Undo: as it was');
    await G.load(page, kml(TURNED), 'DEMO HLD R3.kml'); await G.go(page); assert.equal(await G.asks(page), null, 'the same corners from another first corner'); assert.match(await page.textContent('.odksaid'), /^Nothing new/); assert.deepEqual(await G.odn(page), odn0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the clusters\' own Take from the reference KMZ asks the same; a cluster and a boundary changed together: one question, one Undo', { timeout: 240000 }, async () => {
  const P = 'DEMO BOUND TAKE', L = G.project(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    const tk = async () => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); await page.click('.artake'); await page.waitForTimeout(500); };
    await G.synced(page); await G.load(page, kml(RING)); await G.take(page); const a0 = await areas(page), b0 = bnd(a0);
    await G.load(page, kml(MOVED), 'DEMO HLD R2.kml'); await tk(); assert.equal((await G.asks(page)).t, 'A NAP boundary has changed in the reference'); await G.press(page, 'Keep the old one'); assert.match(await page.textContent('#odnNetB'), /the project keeps its own L901N1/); assert.deepEqual(await areas(page), a0);
    await tk(); await G.press(page, 'Replace'); assert.match(await page.textContent('#odnNetB'), /1 NAP boundary replaced by the reference’s/); let a1 = await areas(page); assert.ok(near(bnd(a1).pts, at(MOVED))); assert.deepEqual([bnd(a1).id, bnd(a1).nap, a1.length], [b0.id, b0.nap, a0.length]); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(300); await page.click('.arundo'); await page.waitForTimeout(400); assert.deepEqual(await areas(page), a0, 'Undo');
    /* a cluster and a boundary: one question, by each way */
    await G.load(page, kml(MOVED, { cluster: 'cluster1 - 60L' }), 'DEMO HLD R3.kml'); await tk(); let a = await G.asks(page); assert.equal(a.t, '1 cluster and 1 NAP boundary have changed in the reference'); assert.match(a.text, /60 lines/); assert.match(a.text, /L901_N01/); assert.deepEqual(a.b, ['Replace', 'Keep the old ones', 'Cancel']); await G.press(page, 'Cancel'); assert.deepEqual(await areas(page), a0);
    await G.go(page); a = await G.asks(page); assert.equal(a.t, '1 cluster and 1 NAP boundary have changed in the reference'); await G.press(page, 'Replace'); await G.done(page); a1 = await areas(page); assert.equal(a1.find((x) => x.k === 'cluster').name, 'cluster1 - 60L'); assert.ok(near(bnd(a1).pts, at(MOVED))); await page.evaluate(() => window.__polecam.odn.open()); assert.match(await page.textContent('.odksaid'), /1 cluster and 1 NAP boundary replaced/); await G.undo(page); assert.deepEqual(await areas(page), a0, 'one Undo for both');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('which boundary is changed: by its NAP, against the outlines as they will be; one over another NAP\'s boundary is left, with why', () => {
  let n = 0; const id = () => `n${++n}`, naps = [{ key: 'a:1', id: 'L901_N01' }, { key: 'b:1', id: 'TYPED-07' }], sq = (x0, y0, x1, y1) => at([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), A = { id: 'A', k: 'nap', name: 'L901N1', nap: 'a:1', pts: sq(0, 0, 50, 50), src: 'kmz' }, B = { id: 'B', k: 'nap', name: 'TYPED-07', nap: 'b:1', pts: sq(50, 0, 100, 50), src: 'hand' }, of = (L) => O.areasFrom(L.map(([name, pts]) => ({ n: name, f: 'NAP BOUNDARIES', c: pts })), naps, [A, B], id, true), say = (r) => r.changed.map((c) => [c.was.id, c.now.id, c.now.nap, c.outline]);
  let r = of([['L901N1', sq(0, 0, 50, 40)], ['TYPED-07', B.pts]]); assert.deepEqual(say(r), [['A', 'A', 'a:1', true]]); assert.deepEqual(r.take, []); assert.equal(A.pts.length, 4, 'the project\'s own is not touched');
  r = of([['L901N1', sq(0, 0, 70, 50)]]); assert.deepEqual(say(r), [], 'over TYPED-07\'s'); assert.match(r.left[0].why, /overlaps the boundary TYPED-07 by \d+ m²/);
  r = of([['L901N1', sq(0, 0, 70, 50)], ['TYPED-07', sq(70, 0, 100, 50)]]); assert.deepEqual(say(r), [['A', 'A', 'a:1', true], ['B', 'B', 'b:1', true]], 'their common side moved: both, as they will be'); assert.deepEqual(r.left, []);
  r = of([['L901N1', sq(0, 0, 50, 40)], ['L901N1', sq(0, 0, 50, 30)]]); assert.deepEqual(say(r), [['A', 'A', 'a:1', true]], 'two of one NAP in the file: one is asked'); assert.equal(r.left.length, 1);
  r = of([['L901N1', sq(0, 0, 50, 40)], ['L901N1', A.pts]]); assert.deepEqual(say(r), [], 'the outline it has is in the file too'); r = of([['L901N1', A.pts.slice(2).concat(A.pts.slice(0, 2)).reverse()]]); assert.deepEqual([say(r), r.take, r.left[0].why], [[], [], 'in the project already']);
});
