/* Regression: the reference KMZ's polygons are taken into an ODN project: clusters by their name, NAP boundaries by their NAP; what is left is said, with why.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's session 6: "Add Take into the project for polygons … Say what was taken and what was left"; "drawn
   into the plan DXF and PDF".
   Changed on purpose in beta 7.75: a line's style and its width are two choices now (thin, thick, dashed before); the plan's default lines are as they were.
   Changed on purpose in beta 7.76: a boundary has its name on the plan too, its NAP's or the one it came with (the owner's photo 4); before, none.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with a made-up KML: from the ODN network page and from Reference on the plan; one not matched given its NAP there; Undo; the plan
   draws both on their layers, Plan style's switch, colour and line work, the BOQ has the clusters' lines; a CORE project's reference sheet has no such button. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const poly = (name, x0, y0, x1, y1) => { const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => { const q = N.at(x, y); return `${q.lon},${q.lat},0`; }).join(' '); return `<Placemark><name>${name}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${c}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`; };
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HLD</name><Folder><name>CLUSTERS</name>${poly('cluster1 - 40L', 60, 90, 200, 210)}${poly('cluster2 - 24L', 60, 260, 200, 440)}${poly('corner lot', 300, 0, 320, 20)}</Folder><Folder><name>NAPS</name>${poly('L901N2', 90, 160, 150, 205)}${poly('L950_N01', 200, 100, 280, 150)}${poly('L902_N01', 140, 195, 170, 320)}</Folder></Document></kml>`;
const load = async (page) => { await page.setInputFiles('#refInput', { name: 'DEMO HLD.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML) }); for (let i = 0; i < 60; i++) { await page.waitForTimeout(200); if ((await R.said(page)).some((t) => /^Reference loaded/.test(t))) return; } assert.fail('the reference KMZ not loaded'); };
const areas = (page) => page.evaluate(() => window.__polecam.odn.areas());

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: taken, left with its reason, matched by hand, Undo, on the plan and in the BOQ`, async () => {
  const P = 'DEMO ODN KMZ', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await load(page); await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); await page.click('.artake'); await page.waitForTimeout(600);
    let A = await areas(page); assert.deepEqual(A.map((a) => [a.k, a.name, a.nap, a.pts.length]), [['cluster', 'cluster1 - 40L', '', 4], ['cluster', 'cluster2 - 24L', '', 4], ['nap', 'L901N2', L.id('a3') + ':1', 4], ['nap', 'L950_N01', '', 4]]);
    const T = await page.textContent('.odnareas'); assert.match(T, /2 clusters and 2 NAP boundaries taken from the reference KMZ, 1 of the boundaries with no NAP of that name yet\./); assert.match(T, /2 left in the reference/); assert.match(T, /corner lot: not a cluster/); assert.match(T, /L902_N01: overlaps the boundary L901N2 by \d+ m\u00b2/); assert.match(T, /2 clusters, 64 lines/); assert.match(T, /L950_N01 \u00b7 no NAP yet/);
    await page.locator('.odnarea', { hasText: 'L950_N01' }).locator('button', { hasText: 'Which NAP' }).click(); await page.waitForSelector('#askBox:not([hidden])'); const O = await page.evaluate(() => [...document.querySelectorAll('#askBox button')].map((b) => b.textContent)); assert.match(O[0], /^L906_N01 \(inside it\)$/); assert.ok(!O.some((t) => /L901_N02/.test(t)), 'one with a boundary is not offered');
    await page.locator('#askBox button', { hasText: 'L906_N01' }).click(); await page.waitForTimeout(300); assert.equal((await areas(page))[3].nap, L.id('b2') + ':2'); await page.click('.arundo'); await page.waitForTimeout(200); await page.click('.arundo'); await page.waitForTimeout(200); assert.equal((await areas(page)).length, 0, 'Undo, twice: as before');
    await R.closeAll(page); await page.evaluate(() => document.getElementById('rmPick').click()); await page.waitForSelector('#refPick:not([hidden])'); await page.click('#rpTake'); await page.waitForTimeout(900); A = await areas(page); assert.equal(A.length, 4, 'from Reference on the plan'); assert.ok(await page.evaluate(() => !document.getElementById('odnNet').hidden), 'the page says what was taken');
    assert.match(await page.evaluate(() => JSON.stringify(window.__polecam.boqRows())), /"In clusters"[^\]]*40[^\]]*\]|40[^\]]*"In clusters"|In clusters/);
    const job = () => page.evaluate(async () => ((await window.__polecam.planJobNow()).areas || []).map((a) => [a.k, a.name, a.line, a.color, a.pts.length]));
    assert.deepEqual(await job(), [['cluster', 'cluster1 - 40L', 'solid', '#9c36b5', 4], ['cluster', 'cluster2 - 24L', 'solid', '#9c36b5', 4], ['nap', 'L901_N02 boundary', 'dashed', '#2f9e44', 4], ['nap', 'L950_N01 boundary', 'dashed', '#2f9e44', 4]]);
    await N.drawing(page); const tx = await page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0])); assert.ok(tx.includes('CLUSTER1 - 40L') && tx.includes('CLUSTER2 - 24L'), 'on the plan, by name');
    await N.openStyle(page); await page.evaluate(() => { const o = document.querySelector('#stOdn'); if (o && !o.open) o.open = true; const c = document.getElementById('psArNOn'); c.closest('label,.swi').click(); if (c.checked) c.click(); }); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => window.__polecam.S.meta[window.__polecam.S.project].odn.draw.nap.on), false); await page.selectOption('#psArCLine', 'dashed'); await page.waitForTimeout(200); await page.selectOption('#psArCW', '0.25'); await page.waitForTimeout(200); assert.deepEqual((await job()).map((x) => x.slice(0, 3)), [['cluster', 'cluster1 - 40L', 'dashed'], ['cluster', 'cluster2 - 24L', 'dashed']], 'boundaries switched off, the line dashed');
    assert.deepEqual(await page.evaluate(() => window.__polecam.S.meta[window.__polecam.S.project].odn.draw), { nap: { on: false }, cluster: { line: 'dashed', w: 0.25 } }); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a CORE project: the reference as before, nothing to take', async () => {
  const P = 'DEMO CORE KMZ', L = N.lineProject(P, 'L48', 0.5, {}), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: L } });
  try { await load(page); await R.closeAll(page); await page.evaluate(() => document.getElementById('rmPick').click()); await page.waitForSelector('#refPick:not([hidden])'); assert.equal(await page.isHidden('#rpTake'), true); assert.equal(await page.evaluate(() => 'odn' in window.__polecam.S.meta[window.__polecam.S.project]), false); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
