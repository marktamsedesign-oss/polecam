/* What the owner asked (24 Dec 2026, photo 9): the clusters and NAP boundaries of Version 1 as in the company's plan (magenta with boxes; orange, a dash and two dots), and "allow user to change line style,
   line width and color". In the app, on a computer and a phone: the map, the Drawing and the plan's job draw them so; Plan style has each one's colour, line style and width in the row (nothing of it off the
   screen, big enough to tap); a change is seen at once, kept with the project, and leaves the other alone. (The lines themselves: odn-area-line-styles.test.cjs.)
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V = require('./_odnv1.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (L) => L.map(([x, y]) => { const q = N.at(x, y); return [q.lat, q.lon]; });
const AREAS = [{ id: 'n1', k: 'nap', nap: '', name: 'L901_N01', pts: ll([[90, 70], [150, 70], [150, 160], [90, 160]]) }, { id: 'n2', k: 'nap', nap: '', name: 'L902_N01', pts: ll([[150, 70], [230, 70], [230, 160], [150, 160]]) }, { id: 'c1', k: 'cluster', nap: '', name: 'cluster1 - 40L', pts: ll([[80, 60], [240, 60], [240, 170], [80, 170]]) }];
/** the paths of the areas on the map: colour, width, dashes, how many corners */
const paths = (page) => page.evaluate(() => [...document.querySelectorAll('.leaflet-area-pane path, .leaflet-areaPane-pane path')].map((p) => ({ c: p.getAttribute('stroke') || '', w: +p.getAttribute('stroke-width') || 0, d: p.getAttribute('stroke-dasharray') || '', n: (p.getAttribute('d') || '').split('M').length - 1 })));

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Version 1's cluster and NAP boundary lines, and each one's style, width and colour changed`, async () => {
  const P = 'DEMO V1 LINES', L = V.toApp(P), meta = { ...L.meta, odn: { ...L.meta.odn, areas: AREAS } }, { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta } } });
  try {
    await N.synced(page); await R.closeAll(page); await page.evaluate((c) => window.__polecam.map && window.__polecam.map.setView(c, 18, { animate: false }), AREAS[2].pts[0]).catch(() => {}); await page.waitForTimeout(400);
    let M = await paths(page); const of = (c) => M.filter((p) => p.c === c); assert.equal(of('#ff7f00').length, 2, 'two boundaries'); assert.ok(of('#ff7f00').every((p) => p.w > 5 && p.d.split(/[ ,]+/).length === 6), JSON.stringify(of('#ff7f00'))); assert.ok(of('#ff00ff').some((p) => p.n >= 5) && of('#ff00ff').every((p) => !p.d), 'the cluster: a line in parts, and boxes');
    const job = () => page.evaluate(async () => ((await window.__polecam.planJobNow()).areas || []).map((a) => [a.k, a.line, a.w, a.color, a.bx ? [a.bx.lines.length > 0, a.bx.boxes.length > 2] : null])); assert.deepEqual(await job(), [['nap', 'dashdot', 1, '#ff7f00', null], ['nap', 'dashdot', 1, '#ff7f00', [true, false]], ['cluster', 'boxes', 0.5, '#ff00ff', [true, true]]]);
    await N.drawing(page); await N.openStyle(page); await page.evaluate(() => { const o = document.querySelector('#stOdn'); if (o && !o.open) o.open = true; document.getElementById('psArNCol').scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(250);
    const B = await page.evaluate(() => ['N', 'C'].map((x) => ['Col', 'Line', 'W', 'On'].map((k) => { const e = document.getElementById(`psAr${x}${k}`), q = (k === 'On' ? e.closest('.swi') : e).getBoundingClientRect(); return { k, v: e.value, l: q.left, r: q.right, t: q.top, b: q.bottom, h: q.height }; })).concat([{ w: innerWidth }])); const vw = B.pop().w;
    assert.deepEqual(B.map((r) => r.slice(0, 3).map((q) => q.v)), [['#ff7f00', 'dashdot', '1'], ['#ff00ff', 'boxes', '0.5']]); B.forEach((r) => r.forEach((q, i) => { assert.ok(q.l >= 0 && q.r <= vw + 0.5, `${q.k} on the screen`); if (dn === 'phone' && q.k !== 'On') assert.ok(q.h >= 36, `${q.k} ${q.h}`); r.slice(0, i).forEach((z) => assert.ok(z.r <= q.l + 0.5 || z.b <= q.t + 0.5 || z.l >= q.r - 0.5 || z.t >= q.b - 0.5, `${z.k} and ${q.k} apart`)); }));
    const tw = await page.evaluate(() => [...document.querySelectorAll('.odnarset .t')].map((e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height])); assert.ok(tw.length === 3 && tw.every(([w, h]) => w > 110 && h < 90), `the words not squeezed: ${JSON.stringify(tw)}`); // (7.76.1: a third row laid out so, Space between cables: looked at as the two are)
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${dn}.png` });
    await page.selectOption('#psArNLine', 'solid'); await page.waitForTimeout(150); await page.selectOption('#psArCW', '1.4'); await page.waitForTimeout(150); await page.evaluate(() => { const e = document.getElementById('psArCCol'); e.value = '#0055ff'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(() => window.__polecam.S.meta[window.__polecam.S.project].odn.draw), { nap: { line: 'solid', w: 1 }, cluster: { w: 1.4, line: 'boxes', color: '#0055ff' } }); assert.deepEqual((await job()).map((x) => x.slice(1, 4)), [['solid', 1, '#ff7f00'], ['solid', 1, '#ff7f00'], ['boxes', 1.4, '#0055ff']]);
    M = await paths(page); assert.ok(of('#0055ff').some((p) => p.w > 7) && !of('#ff00ff').length && of('#ff7f00').every((p) => !p.d), 'the map with it'); if (process.env.SHOT) { await R.closeAll(page); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.SHOT}-map-${dn}.png` }); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
