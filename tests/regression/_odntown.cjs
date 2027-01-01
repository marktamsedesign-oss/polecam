/* A made-up town for the ODN linking and auto design tests (beta 7.72, session 10). Not a test itself (its name starts with "_"). Every street, pole and place is made up.
     An OLT at the west end of a main street (poles on its north side), nx side streets going north from it (poles on their west side), ny cross streets with no poles.
   town(o): { records, runs, spans, roads, lines, areas } as modules/odn/link.js takes them; pole(I, id); nap(I, ids): 1:16 NAPs on those poles; osm(I): the roads as Overpass
   gives them; toApp(I, name): the same as a project of the app ({ recs, meta, id }). */
'use strict';
const N = require('./_odn.cjs');
const ll = (x, y) => { const q = N.at(x, y); return [q.lat, q.lon]; };
const road = (pts, name, hw) => ({ coords: pts.map(([x, y]) => ll(x, y)), name, hw: hw || 'residential' });
const rec = (id, x, y, more) => ({ id, element: 'Pole', poleId: `DP-${id.toUpperCase()}`, status: 'Existing', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', boq: {}, x, y, ...N.at(x, y), ...(more || {}) });
const olt = (x, y) => ({ ...rec('olt', x, y), element: 'Site', siteKind: 'OLT', poleId: 'DEMO OLT' });
/** o: { nx, ny side and cross streets, step: metres between them }. Poles m1, m2 … on the main street; s<street>_<n> on the side streets. */
function town(o) {
  o = o || {}; const nx = o.nx || 3, ny = o.ny || 2, step = o.step || 160, R = [olt(-20, 12)], roads = []; const cut = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i));
  roads.push(road(cut(nx * 4, (i) => [i * step / 4, 0]), 'Demo Main Street', 'secondary')); let k = 0; for (let x = 10; x < nx * step; x += 40) R.push(rec(`m${++k}`, x, 7));
  for (let i = 1; i <= nx; i++) { roads.push(road(cut(ny * 4, (j) => [i * step, j * step / 4]), `Demo Street ${i}`)); let n = 0; for (let y = 45; y <= ny * step; y += 40) R.push(rec(`s${i}_${++n}`, i * step - 5, y)); }
  for (let j = 1; j <= ny; j++) roads.push(road(cut(nx * 4, (i) => [i * step / 4, j * step]), `Demo Cross ${j}`));
  return { records: R, runs: [], spans: [], roads, lines: [], areas: [] };
}
const pole = (I, id) => I.records.find((r) => r.id === id);
function nap(I, ids, type) { ids.forEach((id) => { const r = pole(I, id); if (!r) throw new Error(`no pole ${id}`); r.nap = true; r.boq = { ...r.boq, napType: type || 'NAP 1x16', napSt: 'New' }; }); return I; }
const osm = (I) => ({ elements: I.roads.map((r, i) => ({ type: 'way', id: 900001 + i, tags: { highway: r.hw, name: r.name }, geometry: r.coords.map(([lat, lon]) => ({ lat, lon })) })) });
function toApp(I, name) {
  const k = name.toLowerCase().replace(/\W/g, ''), id = (x) => `${k}${x}`; const recs = I.records.map((r) => { const b = r.element === 'Site' ? N.site(name, id(r.id), r.poleId, 'OLT', r.x, r.y) : N.pole(name, id(r.id), r.poleId, r.x, r.y, { status: 'Existing' }); return { ...b, ...(r.nap ? { nap: true, napId: r.napId } : {}), boq: { ...b.boq, ...r.boq } }; });
  return { recs, id, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', net: 'odn', cables24: true, odn: { ver: 2, nap: 16, ...(I.areas.length ? { areas: I.areas } : {}) }, links: [], fibers: [] } };
}
module.exports = { town, pole, nap, osm, toApp, road, rec, olt, ll };
