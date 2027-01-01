/* ODN session 11 (D20, D3): the KMZ of an ODN project has a folder for its feeder and for each sub-feeder ("SUB-FEEDER 1 *4": its 4 NAPs and its cable), one for the clusters and one for the NAP
   boundaries, before the folders every KMZ has. A made-up town. Without them (CORE, ACCESS) the KMZ is written as it was.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   (beta 7.73) changed on purpose: Version 1 has its own folders too (odn-v1-kmz.test.cjs), so the app makes them on every ODN project.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const C = require('../../app/core.js'), K = require('../../app/modules/odn/kmz.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs');
const folders = (kml) => [...kml.matchAll(/<Folder><name>([^<]*)<\/name>/g)].map((m) => m[1]), inside = (kml, f) => { const i = kml.indexOf(`<Folder><name>${f}</name>`); assert.ok(i >= 0, f); return [...kml.slice(i, kml.indexOf('</Folder>', i)).matchAll(/<Placemark><name>([^<]*)<\/name>/g)].map((m) => m[1]); };
const rows = (R) => R.map((r) => ({ ...r, details: [], poleType: '', takenAt: '', statusLabel: r.status }));
const I = W.nap(W.town({ nx: 2, ny: 5 }), ['s1_1', 's1_3', 's1_5', 's1_7', 's1_9', 's1_11', 's2_2', 's2_4']), HAND = ['s1_1', 's1_9', 's2_2'].map((id) => { const r = W.pole(I, id); r.nap2 = true; r.boq = { ...r.boq, nap2Type: 'LCP 1x4', nap2St: 'New' }; return id; }) /* (beta 7.81: its three LCPs put by hand, so the network stays the one this test is about: Auto design alone uses two now) */, span = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${p}${a + i}`), RUN = (n, size, path) => ({ fid: `new0-${n}`, n: 999 + n, ex: false, size, cid: '', path, own: true }),
  /* (changed on purpose in beta 7.82: Auto design puts no second cable any more; the network with one that this test is about is drawn here, cable by cable, as Auto design made it until 7.81) */
  D = (() => { const records = I.records.map((r) => (r.id === 'm4' ? { ...r, closure: true, boq: { ...r.boq, cloSt: 'New' } } : r)), P = { records, runs: [RUN(1, 72, ['olt', ...span('m', 1, 4)]), RUN(2, 12, ['m4', ...span('s1_', 1, 11)]), RUN(3, 12, span('s1_', 1, 7)), RUN(4, 12, [...span('m', 4, 8), ...span('s2_', 1, 4)])] }; return { P, T: O.tree(P) }; })(), T = D.T, by = new Map(D.P.records.map((r) => [r.id, r]));
const cables = Object.fromEntries(D.P.runs.map((r) => { const c = T.cables.find((x) => x.fid === r.fid); return [r.fid, { n: r.n, name: `PROPOSED ${c.cores}C AE ${c.name}`, len: 100, color: '#1f5fd6', pts: r.path.map((id) => by.get(id)) }]; }));
const areas = [{ k: 'cluster', name: 'cluster1 - 96L', pts: [[100, 30], [200, 30], [200, 810], [100, 810]].map(([x, y]) => W.ll(x, y)) }, { k: 'nap', name: 'L901N1', label: 'L901_N01', pts: [[120, 30], [190, 30], [190, 80], [120, 80]].map(([x, y]) => W.ll(x, y)) }];
const net = (o) => K.folders(D.P, T, { cables, areas, ...(o || {}) }), kml = (extra) => C.buildKml(rows(D.P.records), { project: 'DEMO TOWN', spans: [], fibers: [], ...(extra ? { extra } : {}) });

test('a folder for the feeder and each sub-feeder, with how many NAPs, their pins and the cable by its name; the clusters; the boundaries', () => {
  const X = kml(net()), F = folders(X); assert.deepEqual(T.notes, []); assert.deepEqual(F.slice(0, 6), ['FEEDER 1', 'SUB-FEEDER 1 *4', 'SUB-FEEDER 2 *2', 'SUB-FEEDER 3 *2', 'CLUSTERS (1)', 'NAP BOUNDARIES (1)']);
  assert.deepEqual(inside(X, 'FEEDER 1'), ['PROPOSED 72C AE FEEDER 1']); assert.deepEqual(inside(X, 'SUB-FEEDER 1 *4'), ['L901_N01', 'L901_N02', 'L902_N01', 'L902_N02', 'PROPOSED 12C AE SUB-FEEDER 1']); assert.deepEqual(inside(X, 'SUB-FEEDER 3 *2'), ['L901_N03', 'L901_N04', 'PROPOSED 12C AE SUB-FEEDER 3'], 'the second cable of the first LCP: its own number and folder');
  assert.deepEqual(inside(X, 'CLUSTERS (1)'), ['cluster1 - 96L']); assert.deepEqual(inside(X, 'NAP BOUNDARIES (1)'), ['L901_N01']); assert.match(X, /LCP L901 1:4 \+ NAP 1:16/);
  /* each boundary closed; each cable as long as its poles; the tags closed */
  for (const m of X.matchAll(/<LinearRing><coordinates>([^<]*)</g)) { const c = m[1].split(' '); assert.equal(c[0], c[c.length - 1]); assert.equal(c.length, 5); } const n = (t) => (X.match(new RegExp(`<${t}[ >]`, 'g')) || []).length - (X.match(new RegExp(`</${t}>`, 'g')) || []).length; ['Folder', 'Placemark', 'Style', 'ExtendedData', 'Polygon', 'LineString', 'description'].forEach((t) => assert.equal(n(t), 0, t));
  /* the styles it names are there */
  const st = new Set([...X.matchAll(/<Style id="([^"]+)"/g)].map((m) => m[1])); for (const m of X.matchAll(/<styleUrl>#([^<]+)</g)) assert.ok(st.has(m[1]), m[1]);
});
test('a name with & or < is written safely; a NAP whose record is not exported has no pin; a typed ID is the one written', () => {
  const T2 = JSON.parse(JSON.stringify(T)); T2.naps[0].typed = 'L950_N01'; const P = { ...D.P, records: D.P.records.filter((r) => r.id !== T.naps[1].rec) }, X = kml(K.folders(P, T2, { cables, areas: [{ ...areas[0], name: 'A & B <c> - 40L' }] })); assert.match(X, /A &amp; B &lt;c&gt; - 40L/); assert.ok(folders(X).includes('SUB-FEEDER 1 *3')); assert.ok(inside(X, 'SUB-FEEDER 1 *3').includes('L950_N01'));
});
test('read back by the import: the same NAPs, LCPs and cables', () => {
  const geo = { points: T.naps.map((z) => ({ n: z.id, f: 'SUB-FEEDER 1 *4', c: [by.get(z.pole).lat, by.get(z.pole).lon] })), lines: D.P.runs.map((r) => ({ n: cables[r.fid].name, f: '', c: r.path.map((id) => [by.get(id).lat, by.get(id).lon]) })), polys: [] }, bare = I.records.map((r) => ({ ...r, nap: false, nap2: false, boq: {} })), R = K.take(geo, { records: bare, runs: [] });
  assert.deepEqual(R.naps.map((z) => [z.id, z.rec, z.how]).sort(), T.naps.map((z) => [z.id, z.rec, 'box']).sort()); assert.deepEqual(R.lcps.map((l) => [l.id, l.rec]).sort(), T.lcps.map((l) => [l.id, l.rec]).sort()); assert.deepEqual(R.runs.map((r) => [r.cores, r.path]).sort(), D.P.runs.map((r) => [r.size, r.path]).sort()); assert.deepEqual(R.left, []);
});
test('CORE and ACCESS: written as before, with no such folder; the app makes them on ODN projects only', () => {
  const X = kml(null); assert.deepEqual(folders(X), ['Poles', 'Sites']); assert.equal(kml(undefined), X); assert.equal(X, kml(net()).replace(net().kml, '').replace('\n' + net().styles.join('\n'), ''), 'nothing else in it changes');
  const app = fs.readFileSync(path.join(__dirname, '../../app/app.js'), 'utf8'); assert.match(app, /function odnKmzNet\(rows\) \{\s*if \(!isOdn\(\) \|\| !odkLib\(\)\) return null;/); assert.ok(O.NETS.some((n) => n[0] === 'core'));
});
