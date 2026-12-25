/* Regression test (data links 34 and 36; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: a NAP taken off DP-A6 and put on DP-A4: its boundary read "no NAP yet" and its
   test readings stayed on DP-A6, with nothing said about either.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: the ODN network page has a note for a pole whose NAP is not there any more and that still has its boundary or its readings (GeOdn.leftBehind). Move to a NAP lists the NAPs with none of
   their own, the nearest first, and moves both; Clear takes them off; one Undo each. Nothing moves by itself.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-moved-nap-takes-boundary-and-readings.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const OPM = { ref: 3, t: { 1: [-19.1, null] }, by: 'Juan Demo', byd: '2026-12-01' };
/** The demo network; DP-A6's NAP had a boundary and a reading, and stands on DP-A4 now. moved: false: still on DP-A6. others: DP-A5's and DP-A7's NAPs, that stand nearer, have a boundary of their own. */
const demo = (P, moved, others) => {
  const L = W.toApp(P), a6 = L.recs.find((r) => r.poleId === 'DP-A6'), a4 = L.recs.find((r) => r.poleId === 'DP-A4'), k = 1 / 111320, ringAt = (q) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [+(q.lat + y * 12 * k).toFixed(7), +(q.lon + x * 12 * k).toFixed(7)]), own = (n) => { const q = L.recs.find((r) => r.poleId === n); return { id: `ar${n}`, k: 'nap', name: n, nap: `${q.id}:${/lcp/i.test(q.boq.napType) ? 2 : 1}`, pts: ringAt(q) }; }; a6.opm = { 1: JSON.parse(JSON.stringify(OPM)) };
  if (moved !== false) { a4.nap = true; a4.boq = { ...(a4.boq || {}), napType: a6.boq.napType, napSt: 'New' }; a6.nap = false; a6.napId = ''; delete a6.boq.napType; delete a6.boq.napSt; delete a6.boq.napOdn; }
  return { recs: L.recs, meta: { ...L.meta, odn: { ...L.meta.odn, areas: [{ id: 'arA6', k: 'nap', name: 'L902_N02', nap: `${a6.id}:1`, pts: ringAt(a6) }, ...(others ? [own('DP-A5'), own('DP-A7')] : [])] } } };
};
const state = (page) => page.evaluate(() => { const V = window.__polecam, by = new Map(V.points.map((p) => [p.id, p.poleId])), A = V.odn.areas().filter((a) => a.k === 'nap' && !/^arDP/.test(a.id)); return { areas: A.map((a) => `${by.get(a.nap.split(':')[0])}:${a.nap.split(':')[1]} ${a.name}`), opm: V.points.filter((p) => p.opm).map((p) => [p.poleId, p.opm]) }; });
const net = async (page) => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(1500); return page.evaluate(() => [...document.querySelectorAll('.odnnote')].filter((e) => e.querySelector('[data-left]')).map((e) => ({ t: e.querySelector('span').textContent, b: [...e.querySelectorAll('button')].map((b) => [b.textContent, Math.round(b.getBoundingClientRect().height)]) }))); };
const asks = (page) => page.evaluate(() => (document.getElementById('askBox').hidden ? null : [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim())));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: the note; Move to a NAP offers DP-A4's first, and moves the boundary and the reading; Undo; Clear; Undo`, { timeout: 180000 }, async () => {
  const P = `DEMO LEFT ${dn}`, { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: demo(P, true, true) } });
  try {
    await N.synced(page); const s0 = await state(page); assert.deepEqual(s0, { areas: ['DP-A6:1 L902_N02'], opm: [['DP-A6', { 1: OPM }]] }, 'nothing moves by itself');
    let n = await net(page); assert.equal(n.length, 1); assert.match(n[0].t, /^The NAP that was at DP-A6 is not there any more: its boundary and its test readings are still kept for it\.$/); assert.deepEqual(n[0].b.map((b) => b[0]), ['Show', 'Move to a NAP', 'Clear']);
    await page.click('[data-left="move"]'); await page.waitForTimeout(400); assert.match(await page.evaluate(() => document.getElementById('askBox').textContent), /The boundary and the test readings of the NAP that was at DP-A6\. The nearest first; only NAPs with none of their own\./); const L = await asks(page), id = await page.evaluate(() => { const V = window.__polecam, p = V.points.find((x) => x.poleId === 'DP-A4'); return V.odn.tree().naps.find((z) => z.rec === p.id).id; }); assert.equal(L[0], `${id} \u00b7 DP-A4, 120 m`, 'DP-A4\'s first: the nearer ones have a boundary of their own'); const near = L.slice(0, -1).map((t) => +/, (\d+) m$/.exec(t)[1]); assert.deepEqual(near, near.slice().sort((a, b) => a - b), 'the nearest first'); assert.equal(L[L.length - 1], 'Cancel'); assert.ok(!L.some((t) => /DP-A[567],/.test(t)));
    const to = L.find((t) => /DP-A4/.test(t)); await R.press(page, to); await page.waitForTimeout(500); assert.deepEqual(await state(page), { areas: [`DP-A4:1 ${id}`], opm: [['DP-A4', { 1: OPM }]] }, 'both are DP-A4\'s, nothing is left on DP-A6'); assert.equal((await net(page)).length, 0);
    await page.evaluate(() => document.querySelector('#cloBar [data-clo="odnleftundo"]').click()); await page.waitForTimeout(500); assert.deepEqual(await state(page), s0, 'Undo');
    n = await net(page); assert.equal(n.length, 1); await page.click('[data-left="clear"]'); await page.waitForTimeout(500); assert.deepEqual(await state(page), { areas: [], opm: [] }); assert.equal((await net(page)).length, 0); await page.click('.arundo'); await page.waitForTimeout(500); assert.deepEqual(await state(page), s0, 'Undo on the page'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('only a NAP that is gone; a NAP with its own is not offered; an approval ends with it; accepted work: closed; a project with nothing left behind: no note', { timeout: 180000 }, async () => {
  const A = 'DEMO LEFT A', B = 'DEMO LEFT B', C = 'DEMO LEFT C', a = demo(A), c = demo(C), a7 = a.recs.find((r) => r.poleId === 'DP-A7'); a7.opm = { 1: { t: { 1: [-20, null] } } }; a.meta.approval = { at: '2026-12-15T02:00:00.000Z', by: 'DEMO INSPECTOR', n: 'DEMO INSPECTOR' }; c.meta.team = { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } };
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: A, projects: { [A]: a, [B]: demo(B, false), [C]: c } });
  try {
    await N.synced(page); assert.equal((await net(page)).length, 1); await page.click('[data-left="move"]'); await page.waitForTimeout(400); const L = await asks(page); assert.match(L[0], /DP-A5, 60 m$/, 'the nearest with none of its own'); assert.ok(!L.some((t) => /DP-A7/.test(t)), 'DP-A7 has its own reading'); assert.equal(await page.evaluate(() => !!window.__polecam.S.meta[window.__polecam.S.project].approval), true); await R.press(page, L.find((t) => /DP-A4/.test(t))); await page.waitForTimeout(500); assert.equal(await page.evaluate(() => !!window.__polecam.S.meta[window.__polecam.S.project].approval), false);
    await R.openProject(page, B); assert.equal((await net(page)).length, 0); await R.openProject(page, C); const w = await state(page); await net(page); await page.evaluate(() => { const b = document.querySelector('[data-left="clear"]'); if (b) b.click(); }); await page.waitForTimeout(400); assert.deepEqual(await state(page), w, 'closed'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
