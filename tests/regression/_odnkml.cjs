/* Shared by the data link tests of the reference KMZ (link-odn-revised-reference-replaces-cluster, link-odn-undo-clears-reference-numbers, link-odn-reference-cable-ids-taken; beta 7.76). Not a test itself
   (its name starts with "_"). The made-up reference of odn-kmz-import.spec.cjs, with its cluster, NAP names and feeder's name to choose; every name, number and place is made up. */
'use strict';
const assert = require('node:assert/strict'), R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs');
const I0 = W.town({ nx: 2, ny: 2 }), at = (id) => { const p = W.pole(I0, id); return [p.lat, p.lon]; }, c = (q) => `${q[1]},${q[0]},0`;
const pin = (n, q) => `<Placemark><name>${n}</name><Point><coordinates>${c(q)}</coordinates></Point></Placemark>`, line = (n, L) => `<Placemark><name>${n}</name><LineString><coordinates>${L.map(c).join(' ')}</coordinates></LineString></Placemark>`;
const poly = (n, L) => `<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${L.concat([L[0]]).map(([x, y]) => c(W.ll(x, y))).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`, folder = (n, L) => `<Folder><name>${n}</name>${L.join('')}</Folder>`;
const S = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`s${s}_${a + i}`)), M = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`m${a + i}`)), BOX = [[100, 30], [200, 30], [200, 310], [100, 310]];
/** o: cluster (its name), ring (its corners, in metres), names (the four NAPs of the first sub-feeder, in order along it), feeder (the feeder's name). */
const kml = (o) => { o = o || {}; const n = o.names || ['L901N1', 'L901N2', 'L901N3', 'L901N4']; return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HLD</name>${[
  folder('SITES', [pin('DEMO OLT', at('olt')), pin('POI 1', at('m4'))]), folder('FEEDER', [line(o.feeder || '72C FEEDER', [at('olt'), ...M(1, 8)])]), folder('SUB-FEEDER 1 *4', [...n.map((x, i) => pin(x, at(`s1_${1 + 2 * i}`))), line('12C', [at('m4'), ...S(1, 1, 7)])]),
  folder('SUB-FEEDER 2 *3', [pin('L906_N01', at('s2_2')), pin('L906_N02', at('s2_4')), pin('L906_N03 1:8', at('s2_6')), line('12C', [at('m8'), ...S(2, 1, 6)])]), folder('AREAS', [poly(o.cluster || 'cluster1 - 40L', o.ring || BOX), poly('L901N1', [[120, 30], [190, 30], [190, 80], [120, 80]])])].join('')}</Document></kml>`; };
/** The file loaded as the project's reference KMZ (said by the app). */
const load = async (page, text, name) => { await R.closeAll(page); await page.evaluate(() => { window.__said.push('~'); }); const was = (await R.said(page)).filter((t) => /^Reference loaded/.test(t)).length; await page.setInputFiles('#refInput', { name: name || 'DEMO HLD.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(text) });
  for (let i = 0; i < 100; i++) { await page.waitForTimeout(200); const b = await page.evaluate(() => { const a = document.getElementById('askBox'); if (a.hidden) return ''; const L = [...a.querySelectorAll('.row button')].map((x) => x.textContent.trim()); return L.find((t) => /^Replace|^Load|^Use/.test(t)) || `? ${a.innerText}`; }); if (b.startsWith('?')) throw new Error(b); if (b) await R.press(page, b); if ((await R.said(page)).filter((t) => /^Reference loaded/.test(t)).length > was) { await R.settled(page); return; } } throw new Error('not loaded'); };
/** The project of the reference's own poles, nothing else on them. */
const project = (P) => { const L = W.toApp(I0, P); return { recs: L.recs, meta: L.meta, L }; };
/** Take the reference's network, on the ODN network page: up to its question. */
const go = async (page) => { await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="kmz"]'); await page.waitForTimeout(400); };
const asks = (page) => page.evaluate(() => { const a = document.getElementById('askBox'); return a.hidden ? null : { t: document.getElementById('askTitle').textContent, text: document.getElementById('askText').innerText, b: [...a.querySelectorAll('.row button')].map((x) => x.textContent.trim()) }; });
const press = async (page, t) => { await R.press(page, t); await page.waitForTimeout(300); }, done = async (page) => { await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 20000 }); await R.settled(page); };
const undo = async (page) => { await page.evaluate(() => document.querySelector('#cloBar [data-clo="odlundo"]').click()); await page.waitForTimeout(900); await R.settled(page); };
const take = async (page) => { await go(page); const a = await asks(page); assert.ok(a, 'asked first'); await press(page, 'Take it in'); await done(page); return a; };
const odn = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.S.meta[window.__polecam.S.project].odn || {})));
module.exports = { I0, BOX, kml, load, project, go, asks, press, done, undo, take, odn, synced: N.synced };
