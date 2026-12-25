/* A reference KMZ taken into an ODN project (Version 2) keeps the names its NAPs were given, also where the place alone would name them otherwise: N03 before N02 along the street, an LCP with no N02,
   and a NAP named for the LCP of a branch that stands past the place the branch leaves. That LCP feeds it (back over its branch, on a spare fiber), and the names stay after the project is opened again.
   Made-up KML files only.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });
const I0 = W.town({ nx: 2, ny: 2 }), at = (id) => { const p = W.pole(I0, id); return [p.lat, p.lon]; }, c = (q) => `${q[1]},${q[0]},0`, pin = (n, id) => `<Placemark><name>${n}</name><Point><coordinates>${c(at(id))}</coordinates></Point></Placemark>`, line = (n, L) => `<Placemark><name>${n}</name><LineString><coordinates>${L.map((id) => c(at(id))).join(' ')}</coordinates></LineString></Placemark>`, folder = (n, L) => `<Folder><name>${n}</name>${L.join('')}</Folder>`;
const S = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `s${s}_${a + i}`), M = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `m${a + i}`);
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO REF</name>${[
  folder('SITES', [pin('DEMO OLT', 'olt')]), folder('FEEDER', [line('72C FEEDER', ['olt', ...M(1, 8)])]),
  folder('L901', [pin('L901_N01', 's1_1'), pin('L901_N03', 's1_2'), pin('L901_N04', 's1_4'), line('12C', ['m4', ...S(1, 1, 7)])]),
  folder('L902', [pin('L902_N01', 's2_3'), pin('L902_N02', 's1_6'), line('12C', ['s1_3', 's2_3'])])].join('')}</Document></kml>`;
const net = (page) => page.evaluate(() => { const p = window.__polecam, T = p.odn.tree(), by = new Map(p.points.map((x) => [x.id, x])); return { notes: T.notes.map((n) => n.t), lcps: T.lcps.map((l) => [l.id, by.get(l.pole).poleId]), naps: Object.fromEntries(T.naps.map((n) => [n.id, by.get(n.pole).poleId])), cables: T.cables.map((x) => x.name) }; });
test('the NAPs keep the names the reference gives them, and the LCP named feeds them', async () => {
  const P = 'DEMO REF NAMES', L = W.toApp(I0, P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await page.setInputFiles('#refInput', { name: 'DEMO REF.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML) }); await page.waitForTimeout(2500);
    await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="kmz"]'); await page.waitForSelector('#askBox:not([hidden])'); await page.locator('#askBox .row button', { hasText: 'Take it in' }).click(); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); await page.waitForTimeout(600);
    const want = { L901_N01: 'DP-S1_1', L901_N03: 'DP-S1_2', L901_N04: 'DP-S1_4', L902_N01: 'DP-S2_3', L902_N02: 'DP-S1_6' }, X = await net(page);
    assert.deepEqual(X.naps, want); assert.deepEqual(X.lcps, [['L901', 'DP-S1_1'], ['L902', 'DP-S2_3']]); assert.deepEqual(X.cables, ['FEEDER 1', 'SUB-FEEDER 1', 'SUB-FEEDER 1 BRANCH 1']);
    /* L902 on its branch: its own fiber of the leg out (F3); its N02 back over the branch on a spare one (F7), then on along the leg */
    const key = await page.evaluate(() => window.__polecam.odn.tree().lcps.find((l) => l.id === 'L902').key), fr = await Q.openSplicing(page); assert.match(await Q.row(fr, key, 1), /^L902_N02 \| DP-S1_6 · 1:16 · F7 Red of SUB-FEEDER 1 BRANCH 1, SUB-FEEDER 1$/); await Q.saved(page, fr); await R.closeAll(page);
    /* opened again: the same names */
    await page.waitForTimeout(1500); await page.reload(); await N.synced(page); await page.waitForFunction(() => window.__polecam && window.__polecam.points.length > 10, null, { timeout: 20000 }); await page.waitForTimeout(800); assert.deepEqual((await net(page)).naps, want); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
