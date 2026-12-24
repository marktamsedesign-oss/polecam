/* What the owner asked (24 Dec 2026, after testing beta 7.75): photo 1, "Adjusting the nap or rotating it or deleting it should be followed by the cable. as show on the photo1, it did not follow when i rotate
   the blocks of LCP and NAP"; photo 4, "i do not see any cluster ID or Name label being shown? if none, can use add it on the drawing?". On the Drawing a box turned with the toolbar was drawn turned at once,
   its cable left where it had been.
   In the app, on a computer and a phone, on made-up streets: a NAP turned with the toolbar, moved, and deleted: the cable on the Drawing is at the box's ends each time (whole where it is deleted), Undo puts
   both back; the names of the clusters and NAP boundaries on the Drawing and the map, off and on with Plan style's switch. (The plan itself: odn-plan-cables-follow-streets.test.cjs.)
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V = require('./_odnv1.cjs'), P1 = require('./_plan.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (L) => L.map(([x, y]) => { const q = N.at(x, y); return [q.lat, q.lon]; });
/* the made-up streets: the poles of _odnv1.cjs stand 3.4 m beside them */
const way = (id, name, L) => ({ type: 'way', id, tags: { highway: 'residential', name }, geometry: ll(L).map(([lat, lon]) => ({ lat, lon })) });
const STREETS = { version: 0.6, elements: [way(1, 'DEMO MAIN ST', [[-40, -3.4], [300, -3.4]]), way(2, 'DEMO A ST', [[123.4, -3.4], [123.4, 380]]), way(3, 'DEMO B ST', [[263.4, -3.4], [263.4, 190]]), way(4, 'DEMO C ST', [[123.4, 246.6], [260, 246.6]])] };
const AREAS = [{ id: 'n1', k: 'nap', nap: '', name: 'L901_N01', pts: ll([[60, 60], [160, 60], [160, 140], [60, 140]]) }, { id: 'c1', k: 'cluster', nap: '', name: 'cluster1 - 40L', pts: ll([[50, 50], [240, 50], [240, 330], [50, 330]]) }];
/** A box on the Drawing: its middle, how it runs, half its length; its cable's ends beside it (how far from each end of the box) and cables running through its middle, in the drawing exported now; same: the plan on the screen is that drawing. */
async function look1(page, id) {
  const m = await page.evaluate((i) => { const x = window.__polecam.drwMv().items.find((q) => q.id === i); return { box: x.box, hidden: !!window.__polecam.drwMvItem(i).hidden }; }, id), B = m.box, a = (B[4] || 0) * Math.PI / 180, t = B[2] >= B[3] ? a : a + Math.PI / 2, u = [Math.cos(t), Math.sin(t)], h = Math.max(B[2], B[3]) / 2, e = [Infinity, Infinity]; let thr = 0;
  const job = JSON.parse(await page.evaluate(async () => JSON.stringify(await window.__polecam.planJobNow()))), r = P1.T.build(N.SEED[0], job), shown = m.hidden ? P1.T.build(N.SEED[0], { ...job, hideKeep: true }) : r, cab = []; // (what is off the drawing is kept by the screen's plan, not shown)
  for (const x of P1.entsOf(r.text).values()) if (x.type === 'LWPOLYLINE' && /foc/i.test(String(P1.g1(x, 8)))) { const X = P1.gAll(x, 10).map(Number), Y = P1.gAll(x, 20).map(Number); cab.push(X.map((v, i) => [v, Y[i]])); }
  for (const L of cab) { for (const q of [L[0], L[L.length - 1]]) { const d = [q[0] - B[0], q[1] - B[1]], s = d[0] * u[0] + d[1] * u[1], w = Math.abs(-d[0] * u[1] + d[1] * u[0]); if (w < 0.6) { e[0] = Math.min(e[0], Math.abs(s + h)); e[1] = Math.min(e[1], Math.abs(s - h)); } }
    for (let i = 1; i < L.length; i++) { const A = L[i - 1], C = L[i], dx = C[0] - A[0], dy = C[1] - A[1], k = Math.max(0, Math.min(1, ((B[0] - A[0]) * dx + (B[1] - A[1]) * dy) / (dx * dx + dy * dy || 1e-9))); if (Math.hypot(B[0] - A[0] - k * dx, B[1] - A[1] - k * dy) < 0.6) thr++; } }
  return { at: [B[0], B[1]], deg: ((t * 180 / Math.PI) % 180 + 180) % 180, h, e, thr, hidden: m.hidden, same: await page.evaluate(({ t, rep }) => window.__polecam.planListHash(t, rep) === window.__polecam.drwPlanHash(), { t: shown.text, rep: JSON.parse(JSON.stringify(shown.report)) }) };
}
/** (a record put back: its IDs are written a moment later, and the plan made with them) */
async function look(page, id) { let b = await look1(page, id); for (let k = 0; k < 5 && !b.same; k++) { await settled(page); b = await look1(page, id); } return b; }
/** Until the plan made with the change is shown. */
const settled = async (page) => { await page.waitForTimeout(700); for (let i = 0; i < 150; i++) { if (await page.evaluate(() => { const s = window.__polecam.drwPlan(); return !!s && s.on && !s.busy && !s.pending; })) break; await page.waitForTimeout(100); } await page.waitForTimeout(250); };
/** Edit, the Drawing close in on a record, its box tapped until it is the one selected. */
async function select(page, r, id) {
  if (await page.evaluate(() => window.__polecam.drwMode().mode !== 'edit')) { await page.click('#drawModeEdit'); await page.waitForTimeout(500); }
  await page.evaluate(([la, lo]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.1, c.width * 0.5, c.height * 0.45); }, [r.lat, r.lon]); await page.waitForTimeout(700);
  for (let k = 0; k < 6; k++) { const [x, y, sel] = await page.evaluate((i) => { const M = window.__polecam.drwMv(), m = M.items.find((q) => q.id === i); return [m.x, m.y, M.sels]; }, id); if (sel.length === 1 && sel[0] === id) return; await page.mouse.click(x, y); await page.waitForTimeout(450); }
  throw new Error(`${id} not selected: ${JSON.stringify(await page.evaluate(() => window.__polecam.drwMv().sels))}`);
}
const tool = (page, a) => page.evaluate((x) => { const b = document.querySelector(`#drawTb [data-a="${x}"]`); if (!b) throw new Error(`${x}: not on the toolbar`); b.click(); }, a);
const par = (a, b) => { const o = ((a - b) % 180 + 180) % 180; return Math.min(o, 180 - o); };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a NAP turned, moved and deleted on the Drawing takes its cable; the clusters' and boundaries' names`, async () => {
  const P = 'DEMO V1 TURNED', L = V.toApp(P), meta = { ...L.meta, odn: { ...L.meta.odn, areas: AREAS } }, { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta } } });
  await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  try {
    await N.synced(page); await N.drawing(page); const id = `nap:${L.id('a4')}`, ok = (b, what) => { assert.ok(b.e[0] < 0.8 && b.e[1] < 0.8, `${what}: a cable at each end of the box (${b.e.map((v) => v.toFixed(2))} m off)`); assert.ok(b.same, `${what}: the Drawing shows it so (the plan on the screen is the one exported)`); };
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-1.png` });
    const b0 = await look(page, id); ok(b0, 'as made'); assert.ok(par(b0.deg, 90) < 0.5, `along its street (${b0.deg})`);
    // turned with the toolbar
    const rec = L.recs.find((r) => r.id === L.id('a4')); await select(page, rec, id); await tool(page, 'rot+'); await settled(page); await tool(page, 'rot+'); await settled(page); const b1 = await look(page, id); assert.ok(par(b1.deg, 120) < 0.5, `turned 30 degrees (${b1.deg})`); ok(b1, 'turned');
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-2.png` });
    // moved to the side of the street with the mouse or a finger
    const z = await page.evaluate((i) => { const m = window.__polecam.drwMv().items.find((x) => x.id === i); return [m.x, m.y, m.w]; }, id); await page.mouse.move(z[0], z[1]); await page.mouse.down(); await page.mouse.move(z[0] - 20, z[1] - 8, { steps: 4 }); await page.mouse.move(z[0] - 34, z[1] - 14, { steps: 4 }); await page.mouse.up(); await settled(page);
    const b2 = await look(page, id); assert.ok(b2.at[0] < b1.at[0] - 0.8, `moved (${b1.at} to ${b2.at})`); assert.ok(par(b2.deg, b1.deg) < 0.5, 'turned as it was'); ok(b2, 'moved'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-3.png` });
    // Undo, Undo: where it was, its cable with it
    for (let i = 0; i < 3; i++) { await page.click('#drawUndo'); await settled(page); } const b3 = await look(page, id); assert.ok(par(b3.deg, b0.deg) < 0.5 && Math.hypot(b3.at[0] - b0.at[0], b3.at[1] - b0.at[1]) < 0.1, 'undone'); ok(b3, 'undone');
    // hidden, then shown: the cable whole there, then at its ends again
    await select(page, rec, id); await tool(page, 'hide'); await settled(page); const b4 = await look(page, id); assert.ok(b4.hidden && b4.thr > 0 && b4.same, 'off the drawing: the cable whole there'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-4.png` });
    await page.click('#drawUndo'); await settled(page); ok(await look(page, id), 'shown again');
    // deleted (its Delete: off in its record): the cable whole where the box was; Undo: the box at its cable's ends again
    const past = async (at) => { const j = JSON.parse(await page.evaluate(async () => JSON.stringify(await window.__polecam.planJobNow()))), r = P1.T.build(N.SEED[0], j); let n = 0; for (const x of P1.entsOf(r.text).values()) if (x.type === 'LWPOLYLINE' && /foc/i.test(String(P1.g1(x, 8)))) { const X = P1.gAll(x, 10).map(Number), Y = P1.gAll(x, 20).map(Number); for (let i = 1; i < X.length; i++) { const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], k = Math.max(0, Math.min(1, ((at[0] - X[i - 1]) * dx + (at[1] - Y[i - 1]) * dy) / (dx * dx + dy * dy || 1e-9))); if (Math.hypot(at[0] - X[i - 1] - k * dx, at[1] - Y[i - 1] - k * dy) < 1.2) n++; } } return { n, same: await page.evaluate(({ t, rep }) => window.__polecam.planListHash(t, rep) === window.__polecam.drwPlanHash(), { t: r.text, rep: JSON.parse(JSON.stringify(r.report)) }) }; };
    await select(page, rec, id); await tool(page, 'del'); await page.waitForTimeout(400); const q0 = await R.asked(page, 600); if (q0) await R.press(page, q0.b[q0.b.length - 1]); await settled(page); assert.ok(!(await page.evaluate((i) => window.__polecam.drwMv().items.some((m) => m.id === i), id)), 'the box is gone'); assert.ok(!(await R.recsOf(page, P)).find((r) => r.id === rec.id).nap, 'off in its record');
    const g = await past(b0.at); assert.ok(g.n >= 1 && g.same, `deleted: the cable whole there, on the screen too (${JSON.stringify(g)})`); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-7.png` }); await page.click('#drawUndo'); await settled(page); ok(await look(page, id), 'its Delete undone');
    // the names, on the Drawing and on the map; off with Plan style's switch, and on again
    const words = async () => { const j = JSON.parse(await page.evaluate(async () => JSON.stringify(await window.__polecam.planJobNow()))), t = [...P1.entsOf(P1.T.build(N.SEED[0], j).text).values()].map((e) => String(e.text || '')); return ['CLUSTER1 - 40L', 'L901_N01 BOUNDARY'].map((w) => t.filter((x) => x.toUpperCase() === w).length); };
    const map = async (z) => { await R.closeAll(page); await page.evaluate(([c, k]) => window.__polecam.map.setView(c, k, { animate: false }), [[rec.lat, rec.lon], z]); await page.waitForTimeout(400); return page.evaluate(() => [...document.querySelectorAll('.leaflet-area-pane .ref-label, .leaflet-areaPane-pane .ref-label')].map((e) => e.textContent.toUpperCase()).sort()); };
    let w = await words(); assert.ok(w[0] >= 1 && w[1] >= 1, `the names on the Drawing: ${w}`); assert.deepEqual(await map(17), ['CLUSTER1 - 40L']); assert.deepEqual(await map(18), ['CLUSTER1 - 40L', 'L901_N01 BOUNDARY'], 'close in: both on the map'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-5.png` });
    await N.drawing(page); await N.openStyle(page); const sw = () => page.evaluate(() => { const o = document.querySelector('#stOdn'); if (o && !o.open) o.open = true; const e = document.getElementById('psArNames'); e.scrollIntoView({ block: 'center' }); const r = e.closest('label, .swi, .psrow').getBoundingClientRect(); return { on: e.checked, l: r.left, r: r.right, w: innerWidth }; });
    let q = await sw(); assert.ok(q.on && q.l >= 0 && q.r <= q.w + 0.5, JSON.stringify(q)); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}-6.png` }); await page.evaluate(() => document.getElementById('psArNames').click()); await page.waitForTimeout(300);
    assert.deepEqual(await words(), [0, 0], 'off: no name on the Drawing'); assert.deepEqual(await map(18), [], 'nor on the map'); await N.drawing(page); await N.openStyle(page); await sw(); await page.evaluate(() => document.getElementById('psArNames').click()); await page.waitForTimeout(300); w = await words(); assert.ok(w[0] >= 1 && w[1] >= 1, 'on again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
