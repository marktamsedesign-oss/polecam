/* Regression test (data links 24, 29 and 38; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: on an ODN the splicing counted splices on a pole that has no closure; the BOQ had
   the splices and no closure row, and nothing said so.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: a pole where cables are spliced (a sub-feeder leaves the feeder, two RUNs of one cable meet), with no closure and no box that takes the splice, is said: on the ODN network page (Show,
   Add closure), in the splicing's things to fix and in the checks before an export. It stops nothing and nothing is added by itself. Both versions.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, _odnv1.cjs).
   Run: node --test tests/regression/link-odn-splice-with-no-closure-said.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), O = require('../../app/modules/odn/odn.js');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const bare = (id) => (id === 'f2' || id === 'f4' ? { closure: false, closureId: '', boq: {} } : null), on = (L) => L.map((t) => /\bDP-[A-Z0-9]+/.exec(t)).filter(Boolean).map((m) => m[0]).sort(), said = (L) => L.filter((t) => /no closure/i.test(t));
const row = (r) => r.map((x) => x.t), clos = async (page) => (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'Closure').map((r) => [r[1], r[3]]);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: no closure on the two poles where the sub-feeders leave the feeder: said in three places; Add closure on one, and Undo`, { timeout: 180000 }, async () => {
  const P = `DEMO LINK CLO ${dn}`, L = W.toApp(P, { box: bare }), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const page3 = async (want) => {
    assert.deepEqual(on(said((await K.networkPage(page)).notes)), want, 'the ODN network page'); const fr = await Q.openSplicing(page), s = await K.onSplicing(fr); assert.deepEqual(on(said(s.fix)), want, 'the splicing\'s things to fix'); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const x = said(row((await K.exportChecks(page)).filter((c) => !c.ok))); assert.equal(x.length, want.length ? 1 : 0, 'the checks before an export'); for (const p of want) assert.ok(x[0].includes(p), `${p}: ${x}`); return s; };
  try {
    await N.synced(page); const s = await page3(['DP-F2', 'DP-F4']); assert.ok(s.fix.length, 'said'); assert.deepEqual(await clos(page), []); assert.equal((await K.idOf(page, 'DP-F2')).length > 0, true);
    /* nothing by itself, then one closure added */
    const rec = () => page.evaluate(() => { const p = window.__polecam.points.find((x) => x.poleId === 'DP-F2'); return [!!p.closure, (p.boq || {}).clo || '', (p.boq || {}).cloSt || '']; }); assert.deepEqual(await rec(), [false, '', '']);
    await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); const add = (p) => page.locator('.odnnote', { hasText: p }).locator('button', { hasText: 'Add closure' }); assert.equal(await page.locator('.odnnote', { hasText: 'DP-F2' }).locator('button', { hasText: 'Show' }).count(), 1); const h = await add('DP-F2').boundingBox(); assert.ok(h && h.height >= 43.5, 'tall enough to tap'); await add('DP-F2').click(); await page.waitForTimeout(500); assert.deepEqual(await rec(), [true, '72C', 'New'], 'its size: the feeder\'s'); assert.equal(await add('DP-F2').count(), 0); assert.equal(await add('DP-F4').count(), 1); assert.deepEqual(await clos(page), [['72C', 1]]);
    await page.locator('#cloBar button', { hasText: 'Undo' }).click(); await page.waitForTimeout(500); assert.deepEqual(await rec(), [false, '', ''], 'Undo'); assert.deepEqual(await clos(page), []); assert.equal(await add('DP-F2').count(), 1);
    await add('DP-F2').click(); await page.waitForTimeout(500); await page3(['DP-F4']); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); await add('DP-F4').click(); await page.waitForTimeout(500); await page3([]); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the rule alone, on both versions: where a sub-feeder leaves the feeder and where two RUNs of one cable meet; not where a box or a closure takes the splice', () => {
  const at = (D, o, ver) => O.tree(D.net(o), { odn: { ver } }).bare.map((x) => [x.pole, x.cores]);
  assert.deepEqual(at(W, {}, 2), []); assert.deepEqual(at(V, {}, 1).map((x) => x[0]), [], 'Version 1, its closures there'); assert.deepEqual(at(W, { box: bare }, 2), [['f2', 72], ['f4', 72]]); assert.deepEqual(at(V, { box: bare }, 1), [['f2', 72], ['f4', 72]]);
  /* FEEDER 1 in two RUNs, cut at a pole with nothing; at a pole with a closure */
  const cut = (id) => { const P = ['olt', 'f1', 'f2', 'f3', 'f4'], i = P.indexOf(id), r = (fid, n, path) => ({ fid, n, size: 72, ex: false, cid: '', path }); return { no: ['r1'], runs: [r('r8', 1, P.slice(0, i + 1)), r('r9', 9, P.slice(i))] }; }; assert.deepEqual(at(W, cut('f3'), 2), [['f3', 72]]); assert.deepEqual(at(W, cut('f2'), 2), []);
  /* a closure pin beside the pole, a dummy NAP on it: they take the splice; an existing NAP does not */
  const none = (id, more) => { const b = bare(id); return b && id === 'f2' ? { ...b, ...more } : b; }, f4 = [['f4', 72]];
  assert.deepEqual(at(W, { box: bare, pts: [['pin', 124, 3, { element: 'Closure', poleId: 'CL-09', boq: { clo: '72C' } }]] }, 2), f4, 'a closure pin'); assert.deepEqual(at(W, { box: (id) => none(id, { nap: true, boq: { napType: 'Dummy NAP' } }) }, 2), f4, 'a dummy NAP'); assert.equal(at(W, { box: (id) => none(id, { nap: true, boq: { napType: 'NAP 1x16', napSt: 'Existing' } }) }, 2).length, 2, 'another network\'s NAP');
  /* the same poles as the splicing counts splices on */
  const X = require('../../app/modules/odn/spl.js'), gone = (G) => ({ ...G, records: G.records.map((r) => (r.closure ? { ...r, closure: false, closureId: '', boq: {} } : r)) });
  for (const [D, ver] of [[W, 2], [V, 1]]) for (const o of [{}, cut('f3'), cut('f2'), { no: ['r4'] }, { no: ['r2'] }]) { const G = gone(D.net(o)), M = { odn: { ver } }, T = O.tree(G, M), B = X.recompute(G, M, { A: {} }).plan, box = new Set(O.boxes(G, Object.fromEntries(G.runs.flatMap((r) => r.path.map((i) => [i, 1])))).map((b) => b.pole)); assert.deepEqual(T.bare.map((x) => x.pole).sort(), B.splices.filter((q) => q.n > 0 && !box.has(q.id)).map((q) => q.id).sort(), JSON.stringify([ver, Object.keys(o)])); }
  /* a cable of existing ones only: not this network's splice */
  const ex = W.net({ box: bare }); ex.runs.forEach((r) => { r.ex = true; }); assert.deepEqual(O.tree(ex, { odn: { ver: 2 } }).bare, []);
});
