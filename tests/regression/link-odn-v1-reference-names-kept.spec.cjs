/* Regression test (data link 22; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: on a Version 1 project the names a reference KMZ gives its NAPs were written on
   the records but not kept for the network: the record said L901_N03 and the splicing L901_N02.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: the reference's names are kept on Version 1 as on Version 2: the record, the splicing and the KMZ written again have the same name. Names kept before this say no version: they are
   the project's own version's.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odntown.cjs).
   Run: node --test tests/regression/link-odn-v1-reference-names-kept.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const I0 = W.town({ nx: 2, ny: 2 }), at = (id) => { const p = W.pole(I0, id); return [p.lat, p.lon]; }, c = (q) => `${q[1]},${q[0]},0`, pin = (n, id) => `<Placemark><name>${n}</name><Point><coordinates>${c(at(id))}</coordinates></Point></Placemark>`, line = (n, L) => `<Placemark><name>${n}</name><LineString><coordinates>${L.map(c).join(' ')}</coordinates></LineString></Placemark>`, folder = (n, L) => `<Folder><name>${n}</name>${L.join('')}</Folder>`;
const S = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`s${s}_${a + i}`)), M = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`m${a + i}`));
/* the names of the pins L901N2 and L901N3 changed round: N03 stands before N02 along the street */
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HLD</name>${[folder('SITES', [pin('DEMO OLT', 'olt'), pin('POI 1', 'm4')]), folder('FEEDER', [line('72C FEEDER', [at('olt'), ...M(1, 8)])]),
  folder('SUB-FEEDER 1 *4', [pin('L901N1', 's1_1'), pin('L901N3', 's1_3'), pin('L901N2', 's1_5'), pin('L901N4', 's1_7'), line('12C', [at('m4'), ...S(1, 1, 7)])]), folder('SUB-FEEDER 2 *3', [pin('L906_N01', 's2_2'), pin('L906_N02', 's2_4'), pin('L906_N03 1:8', 's2_6'), line('12C', S(2, 4, 6).reverse()), line('12C', [at('s2_4'), at('s2_3'), at('s2_2'), at('s2_1'), at('m8')])])].join('')}</Document></kml>`;
const WANT = { 'DP-S1_1': 'L901_N01', 'DP-S1_3': 'L901_N03', 'DP-S1_5': 'L901_N02', 'DP-S1_7': 'L901_N04', 'DP-S2_2': 'L906_N01', 'DP-S2_4': 'L906_N02', 'DP-S2_6': 'L906_N03' };

test('Version 1: each NAP has the reference\'s name on its record, in the splicing and in the KMZ written again; also when it was kept with no version', { timeout: 180000 }, async () => {
  const P = 'DEMO LINK V1 REF', L = W.toApp(I0, P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, odn: { ver: 1, nap: 16 } } } } });
  const look = async (say) => {
    const rec = await page.evaluate(() => { const X = window.__polecam, o = {}; X.points.filter((p) => p.project === X.S.project && p.nap).forEach((p) => { const two = /LCP/.test((p.boq || {}).napType); o[p.poleId] = two ? p.nap2Id : p.napId; }); return o; }); assert.deepEqual(rec, WANT, `${say}: the records`);
    const net = await page.evaluate(() => { const X = window.__polecam, by = new Map(X.points.map((p) => [String(p.id), p.poleId])); return Object.fromEntries(X.odn.tree().naps.map((z) => [by.get(z.pole), z.id])); }); assert.deepEqual(net, WANT, `${say}: the network`);
    const kml = await page.evaluate(() => window.__polecam.xc.kmz()), K0 = {}; kml.split('<Placemark>').slice(1).map((p) => p.split('</Placemark>')[0]).forEach((p) => { const v = (k) => (new RegExp(`<Data name="${k}"><value>([^<]*)</value>`).exec(p) || [])[1], a = v('on_pole'), n = v('nap'); if (a && n) K0[a] = n; }); assert.deepEqual(K0, WANT, `${say}: the KMZ written again`);
    const fr = await Q.openSplicing(page), Z = await fr.evaluate(() => Object.fromEntries(window.AskPage.state.B.naps.map((z) => [z.at, z.id]))); assert.deepEqual(Z, WANT, `${say}: the splicing`); await fr.click('#doneBtn'); await page.waitForTimeout(400);
  };
  try {
    await N.synced(page); await page.setInputFiles('#refInput', { name: 'DEMO HLD.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML) }); await page.waitForTimeout(2500); await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="kmz"]'); await page.waitForSelector('#askBox:not([hidden])'); await page.locator('#askBox .row button', { hasText: 'Take it in' }).click(); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); await page.waitForTimeout(600); await R.closeAll(page); await N.synced(page);
    await look('taken in'); const k = await page.evaluate((p) => window.__polecam.S.meta[p].odn.lock, P); assert.equal(k.ver, 1, 'its version kept with the names');
    /* as Beta 7.73 to 7.75 kept them: no version */
    await page.evaluate((p) => { const X = window.__polecam, m = X.S.meta[p], { ver, ...lock } = m.odn.lock; X.S.meta[p] = { ...m, odn: { ...m.odn, lock } }; X.persist(); }, P); await look('kept with no version'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
