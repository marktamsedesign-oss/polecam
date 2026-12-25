/* Regression (beta 7.77; the owner: "is it possible that a link highlighter be seen also on the MAP and Drawing? and allow "x" or esc to cancel highlighter").
   - From a NAP's menu on the Map: its way from the ODF to it, along its cables' own poles, and the boxes it reaches clear, the others pale; the same way as the splicing page says it;
   - it is there on the Drawing too, along the cable as the plan draws it, and on the splicing page; one picked on the splicing page is on the Map;
   - ✕ and Esc take it off, on the Map and on the Drawing, which stays open;
   - the network changed under it: worked out again; another project: off. An ACCESS project's Drawing has no Highlight.
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), Q = require('./_odnpage.cjs'), V1 = require('./_odnv1.cjs'), V2 = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (L) => L.map(([x, y]) => { const q = N.at(x, y); return { lat: q.lat, lon: q.lon }; }), way = (id, name, L) => ({ type: 'way', id, tags: { highway: 'residential', name }, geometry: ll(L) });
const STREETS = { version: 0.6, elements: [way(1, 'DEMO MAIN ST', [[-40, -3.4], [300, -3.4]]), way(2, 'DEMO A ST', [[123.4, -3.4], [123.4, 380]])] };
const settled = async (page) => { await page.waitForTimeout(500); for (let i = 0; i < 150; i++) { if (await page.evaluate(() => { const s = window.__polecam.drwPlan(); return !!s && s.on && !s.busy && !s.pending; })) break; await page.waitForTimeout(100); } await page.waitForTimeout(250); };
const bar = (page) => page.evaluate(() => { const b = document.getElementById('lkBar'); return b.hidden ? null : { on: b.parentNode.id, name: document.getElementById('lkName').textContent, sub: document.getElementById('lkSub').textContent, seen: !!b.getClientRects().length }; });
const lit = (page) => page.evaluate(() => [...document.querySelectorAll('.nb.lit')].map((e) => e.dataset.k).sort());
/* the Map's highlighted lines, as the poles they pass: [[ids]] */
const mapWay = (page) => page.evaluate(() => { const V = window.__polecam, id = (q) => String((V.points.find((p) => Math.abs(p.lat - q.lat) < 1e-9 && Math.abs(p.lon - q.lng) < 1e-9) || {}).id), out = []; V.map.eachLayer((l) => { if (l.options && l.options.pane === 'lkPane' && l.getLatLngs && l.options.color === '#1f5fd6') out.push(l.getLatLngs().map(id)); }); return out; });
/* how blue the Drawing is at a point's place */
const blue = (page, lls) => page.evaluate((L) => L.map(([la, lo]) => { const V = window.__polecam, cv = document.getElementById('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, q = V.drwAtLL ? V.drwAtLL(la, lo) : null; if (!q) return -1; const x = Math.round((q[0] - r.left) * d), y = Math.round((q[1] - r.top) * d), w = Math.round(12 * d) /* (a pole stands beside its street, the cable along it) */, D = cv.getContext('2d').getImageData(x - w, y - w, 2 * w + 1, 2 * w + 1).data; let n = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 2] > D[i] + 60 && D[i + 2] > 170) n++; return n; }), lls);

for (const [ver, D] of [[1, V1], [2, V2]]) for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`Version ${ver}, ${dn}: from the Map to the Drawing and the splicing, ✕ and Esc`, async () => {
  const P = `DEMO LINK V${ver}`, L = D.toApp(P), phone = dn === 'phone', { page, ctx, errors } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); await ctx.route('https://overpass-api.de/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STREETS) }));
  try {
    await N.synced(page); const id = ver === 1 ? 'L902_N01' : 'L902_N02'; let fr = await Q.openSplicing(page);
    const T = await fr.evaluate((i) => { const B = window.AskPage.compute(), z = B.naps.find((x) => x.id === i), W = window.GeOdnTrace.of(B, { nap: z.key }), s = window.GeOdnTrace.say(B, { nap: z.key }, W); return { key: z.key, name: s.name, sub: s.sub, lcps: Object.keys(W.lcps), ids: [...new Set(W.segs.map((g) => JSON.stringify(B.cab[g.fid].ids.slice(Math.floor(g.i0), Math.ceil(g.i1) + 1).map(String))))].map((x) => JSON.parse(x)), other: B.naps.find((x) => x.key !== z.key && x.lcp !== z.lcp).key }; }, id);
    await fr.click('#doneBtn'); await page.waitForFunction(() => document.getElementById('spliceSheet').hidden); assert.equal(await bar(page), null, 'nothing yet');
    /* on the Map */
    const rec = T.key.replace(/:\d$/, ''); await page.evaluate((i) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i); V.map.setView([p.lat, p.lon], 19, { animate: false }); }, rec); await page.waitForTimeout(300); const box = page.locator(`.nb[data-k="${T.key}"] i`); if (phone) await box.tap(); else await box.click(); await page.click('#mapCtx [data-a="lk"]'); await page.waitForSelector('#lkBar:not([hidden])', { timeout: 12000 });
    assert.deepEqual(await bar(page), { on: 'app', name: T.name, sub: T.sub, seen: true }); const srt = (A) => A.map((x) => x.join()).sort(); assert.deepEqual(srt(await mapWay(page)), srt(T.ids), 'along its cables, pole by pole');
    await page.click('#lkAll'); await page.waitForTimeout(400); assert.deepEqual((await lit(page)).filter((k) => !T.lcps.includes(k)), [T.key], 'its NAP clear'); assert.ok(await page.evaluate(() => document.querySelectorAll('.nb.dim').length > 0), 'the others pale'); if (phone) assert.ok(await page.evaluate(() => ['lkAll', 'lkOff'].every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; })));
    /* on the Drawing: blue along the cable; Esc: off, the Drawing still open */
    await N.drawing(page); await settled(page); assert.equal((await bar(page)).on, 'drawWrap'); await page.click('#lkAll'); await page.waitForTimeout(500); const mid = await page.evaluate((I) => { const V = window.__polecam, by = new Map(V.points.map((p) => [String(p.id), p])); return I.flatMap((L0) => L0.map((i) => by.get(i))).filter(Boolean).map((p) => [p.lat, p.lon]); }, T.ids);
    const b1 = await blue(page, mid); assert.ok(b1.filter((n) => n > 12).length >= b1.length * 0.8, `blue along it: ${b1}`); await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal(await bar(page), null); assert.equal(await page.locator('#drawing').isHidden(), false); const b2 = await blue(page, mid); assert.ok(b2.every((n) => n < 5), `gone: ${b2}`);
    /* picked on the splicing page: on the Map; ✕ there */
    await page.evaluate(() => history.back()); await page.waitForFunction(() => document.getElementById('drawing').hidden); fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.evaluate((k) => window.AskPage.show(`nap:${k}`), T.other); await page.waitForTimeout(400); await fr.click('#doneBtn'); await page.waitForFunction(() => document.getElementById('spliceSheet').hidden); await page.waitForTimeout(300); const o = await bar(page); assert.ok(o && o.on === 'app' && o.name !== T.name, JSON.stringify(o));
    /* and the splicing page opened again: the same NAP picked */
    fr = await Q.openSplicing(page); await fr.waitForTimeout(250); assert.equal(await fr.evaluate(() => window.AskPage.state.at), `nap:${T.other}`); await fr.click('#doneBtn'); await page.waitForFunction(() => document.getElementById('spliceSheet').hidden); await page.waitForTimeout(200); await page.click('#lkOff'); assert.equal(await bar(page), null, '✕'); assert.deepEqual(await mapWay(page), []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('computer: Esc on the Map; the network changed under it; another project; ACCESS has none', async () => {
  const P = 'DEMO LINK C', L = V2.toApp(P), A = JSON.parse(JSON.stringify(L.recs)).map((r) => ({ ...r, id: `x${r.id}`, project: 'DEMO ACCESS' })), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, 'DEMO ACCESS': { recs: A, meta: { purpose: 'As-plan' } } } });
  try {
    await N.synced(page); const nap = await page.evaluate(() => { const p = window.__polecam.points.find((x) => x.nap2Id === 'L902_N01' || x.napId === 'L902_N01'); return { id: p.id }; }), on = async () => { await page.evaluate((i) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i); V.map.setView([p.lat, p.lon], 19, { animate: false }); }, String(nap.id)); await page.waitForTimeout(300); await page.locator(`.nb:not(.lcp)[data-k^="${nap.id}:"] i`).click(); await page.click('#mapCtx [data-a="lk"]'); await page.waitForSelector('#lkBar:not([hidden])', { timeout: 12000 }); };
    await on(); await page.keyboard.press('Escape'); assert.equal(await bar(page), null); await on(); const was = await mapWay(page); assert.ok(was.length);
    /* a cable on its way passes one pole less */
    await page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project], f = m.fibers.slice().sort((a, b) => b.path.length - a.path.length)[0], k = f.path.findIndex((x, i) => i > 0 && i < f.path.length - 1 && !V.points.some((p) => String(p.id) === String(x) && (p.nap || p.napId || p.closure))); if (k > 0) { m.fibers = m.fibers.map((g) => (g === f ? { ...g, path: g.path.filter((x, i) => i !== k) } : g)); window.__k = String(f.path[k]); } V.points.forEach((p) => { p.updated = '2030-01-01T00:00:00.000Z'; }); V.renderPoles(); }); await page.waitForTimeout(400);
    const now = await mapWay(page), gone = await page.evaluate(() => window.__k || ''); if (await bar(page)) { if (gone && was.some((w) => w.includes(gone))) assert.ok(!now.some((w) => w.includes(gone)), 'worked out again'); } else assert.deepEqual(now, []);
    await R.openProject(page, 'DEMO ACCESS'); await page.waitForTimeout(400); assert.equal(await bar(page), null, 'another project: off'); assert.deepEqual(await mapWay(page), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
