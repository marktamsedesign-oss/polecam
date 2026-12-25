/* Regression (beta 7.77; the owner: "under drawing and MAP, can you add a NAP bounday or cluster id polygon to be draw by the user?").
   - The Map and the Drawing each have a button that draws a NAP boundary or a cluster (on a phone the Drawing's is among its folded tools);
   - the corners tapped are seen as they are tapped, over the plan too (before 7.77 nothing showed there while the plan was shown);
   - a boundary drawn round one NAP is that NAP's; round several: asked which; a cluster asks its ID;
   - Cancel and Esc keep nothing; ACCESS and an approved plan have no such button.
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V2 = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (L) => L.map(([x, y]) => { const q = N.at(x, y); return { lat: q.lat, lon: q.lon }; }), way = (id, name, L) => ({ type: 'way', id, tags: { highway: 'residential', name }, geometry: ll(L) });
const STREETS = { version: 0.6, elements: [way(1, 'DEMO MAIN ST', [[-40, -3.4], [300, -3.4]]), way(2, 'DEMO A ST', [[123.4, -3.4], [123.4, 380]])] };
const settled = async (page) => { await page.waitForTimeout(500); for (let i = 0; i < 150; i++) { if (await page.evaluate(() => { const s = window.__polecam.drwPlan(); return !!s && s.on && !s.busy && !s.pending; })) break; await page.waitForTimeout(100); } await page.waitForTimeout(250); };
const areas = (page) => page.evaluate(() => { const V = window.__polecam; return ((V.S.meta[V.S.project].odn || {}).areas || []).map((a) => ({ k: a.k, name: a.name, nap: a.nap || '', n: a.pts.length })); });
const recOf = (page, id) => page.evaluate((i) => { const p = window.__polecam.points.find((x) => x.napId === i || x.nap2Id === i); return p ? { id: p.id, lat: p.lat, lon: p.lon } : null; }, id);
const placeM = (page, id) => page.evaluate((i) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i), c = V.map.getContainer().getBoundingClientRect(), q = V.map.latLngToContainerPoint([p.lat, p.lon]); return [q.x + c.left, q.y + c.top]; }, String(id));
const placeD = (page, id) => page.evaluate((i) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i); return V.drwAtLL(p.lat, p.lon); }, String(id));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: drawn on the Map and on the Drawing`, async () => {
  const P = 'DEMO AREAS', L = V2.toApp(P), phone = dn === 'phone', { page, ctx, errors } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  const tap = async (x, y) => { if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(phone ? 320 : 90); }, square = async (c, s) => { for (const [a, b] of [[-s, -s], [s, -s], [s, s], [-s, s]]) await tap(c[0] + a, c[1] + b); };
  try {
    await N.synced(page); const one = await recOf(page, 'L902_N03'), two = await recOf(page, 'L902_N02'); assert.ok(one && two);
    /* the Map: round one NAP */
    const map = async (r, z) => { await page.evaluate(([i, q]) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i); V.map.setView([p.lat, p.lon], q, { animate: false }); }, [String(r.id), z]); await page.waitForTimeout(300); }; await map(one, 19); await page.click('#areaBtn'); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#mapCtx button')].map((b) => b.dataset.a)), ['abnap', 'abclu']); await page.click('#mapCtx [data-a="abnap"]'); await page.waitForSelector('#arBar:not([hidden])'); assert.match(await page.textContent('#arBarT'), /^NAP boundary: tap its first corner/);
    await square(await placeM(page, one.id), 55); await page.click('#arBarDone'); await page.waitForTimeout(400); let A = await areas(page); assert.deepEqual(A.map((a) => [a.k, a.name, a.n]), [['nap', 'L902_N03', 4]]); assert.ok(A[0].nap.startsWith(`${one.id}:`));
    /* a cluster: its ID asked; Esc on the way keeps nothing */
    await map(two, 18); await page.click('#areaBtn'); await page.click('#mapCtx [data-a="abclu"]'); await tap(...(await placeM(page, two.id)).map((v, i) => v + (i ? 60 : -80))); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.equal(await page.locator('#arBar').isHidden(), true); assert.equal((await areas(page)).length, 1);
    await page.click('#areaBtn'); await page.click('#mapCtx [data-a="abclu"]'); await square(await placeM(page, two.id), 90); await page.click('#arBarDone'); await page.waitForSelector('#promptBox:not([hidden])'); await page.fill('#promptInput', 'cluster1 - 40L'); await page.click('#promptYes'); await page.waitForTimeout(400); A = await areas(page); assert.deepEqual(A.map((a) => [a.k, a.name]), [['nap', 'L902_N03'], ['cluster', 'cluster1 - 40L']]);
    /* the Drawing: the corners seen over the plan; that NAP's */
    await N.drawing(page); await settled(page); if (phone) await page.click('#drawToolsBtn'); await page.evaluate(([la, lo]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.12, c.width * 0.45, c.height * 0.55); }, [two.lat, two.lon]); await page.waitForTimeout(500); await page.click('#drawAreaBtn'); await page.click('#mapCtx [data-a="abnap"]'); await page.waitForSelector('#arBar:not([hidden])');
    const c = await placeD(page, two.id), s = 40, px = (q) => page.evaluate(([x, y]) => { const cv = document.getElementById('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; return [...cv.getContext('2d').getImageData(Math.round((x - r.left) * d), Math.round((y - r.top) * d), 1, 1).data].slice(0, 3); }, q), edge = [c[0], c[1] - s], b0 = await px(edge); await square(c, s); const b1 = await px(edge); assert.notDeepEqual(b1, b0, 'the side drawn is seen over the plan'); assert.ok(b1[1] > b1[0] + 40, `in the boundary’s green: ${b1}`);
    await page.click('#arBarDone'); await page.waitForTimeout(500); A = await areas(page); assert.deepEqual(A.map((a) => a.name).sort(), ['L902_N02', 'L902_N03', 'cluster1 - 40L']); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('computer: round two NAPs it asks which; none on ACCESS or an approved plan', async () => {
  const P = 'DEMO AREAS 2', L = V2.toApp(P), A0 = JSON.parse(JSON.stringify(L.recs)).map((r) => ({ ...r, id: `x${r.id}`, project: 'DEMO ACCESS' })), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, 'DEMO ACCESS': { recs: A0, meta: { purpose: 'As-plan' } } } });
  try {
    await N.synced(page); const a = await recOf(page, 'L902_N03'), b = await recOf(page, 'L902_N02'); await page.evaluate(([p, q]) => { const V = window.__polecam, f = (i) => V.points.find((x) => String(x.id) === i), u = f(p), v = f(q); V.map.setView([(u.lat + v.lat) / 2, (u.lon + v.lon) / 2], 18, { animate: false }); }, [String(a.id), String(b.id)]); await page.waitForTimeout(300);
    const u = await placeM(page, a.id), v = await placeM(page, b.id), x0 = Math.min(u[0], v[0]) - 40, x1 = Math.max(u[0], v[0]) + 40, y0 = Math.min(u[1], v[1]) - 40, y1 = Math.max(u[1], v[1]) + 40; await page.click('#areaBtn'); await page.click('#mapCtx [data-a="abnap"]'); for (const q of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { await page.mouse.click(q[0], q[1]); await page.waitForTimeout(90); }
    await page.click('#arBarDone'); await page.waitForSelector('#askBox:not([hidden])'); const T = await page.textContent('#askBox'); assert.match(T, /L902_N02 \(inside it\)/); assert.match(T, /L902_N03 \(inside it\)/); await page.click('#askBox button:has-text("L902_N02")'); await page.waitForTimeout(300); assert.ok((await areas(page))[0].nap.startsWith(`${b.id}:`));
    await R.openProject(page, 'DEMO ACCESS'); await page.waitForTimeout(400); assert.equal(await page.locator('#areaBtn').isHidden(), true); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
