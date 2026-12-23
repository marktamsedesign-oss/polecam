/* A made-up long splicing project (Beta 7.70, the owner's "it takes up too many sheet"): a new 72C loop of about 10 km between two made-up exchanges on 200
   poles 50 m apart, a NAP box about every 330 m (1x8, 1x16, changed to 1:16, an LCP now and then) and a splice closure about every 1.4 km. Every name, ID,
   place and number is made up. loop({ poles, nap, clo, branch }): the records and the project's meta as the app keeps them (as splice-fixture's build());
   branch: a short second cable north from the middle closure to a small cell. hostData(b): what the app hands the splicing page. A helper, not a test. */
'use strict';
const F = require('./splice-fixture.cjs');
const NAME = 'SPLICE TEST LONG LOOP';
const LAT0 = 12.4, LON0 = 122.3, T0 = Date.UTC(2026, 11, 1, 1, 0, 0);
const iso = (k) => new Date(T0 + 60000 * k).toISOString();
const ll = (e, n) => [Math.round((LAT0 + n / 111320) * 1e7) / 1e7, Math.round((LON0 + e / 108730) * 1e7) / 1e7];
const KINDS = ['NAP 1x8', 'NAP 1x16', 'NAP changed to 1:16', 'NAP 1x8', 'LCP 1x4', 'NAP 1x16'];

function loop(o) {
  o = Object.assign({ poles: 200, nap: 6.6, clo: 28, branch: false }, o || {});
  const recs = [], rec = (id, element, poleId, status, e, n, boq, kw) => { const k = recs.length, [lat, lon] = ll(e, n);
    const r = Object.assign({ id, project: NAME, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: 'DEMO SURVEYOR · DEMO CONTRACTOR', element, status,
      details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [] }, kw || {}); if (element === 'Site') r.siteKind = 'Tower'; recs.push(r); return r; };
  const at = (k) => { const s = k * 50; return s < 3000 ? [s, 0] : s < 6000 ? [3000, s - 3000] : [3000 - (s - 6000), 3000]; }; // (three sides of a square)
  rec('lpsite1', 'Site', 'MAPLE EXCHANGE / DMO801', 'Existing', -40, 0); rec('lpodf1', 'ODF', 'FDU_001', 'Existing', -34, -8, { odf: '72F', conn: 'UPC' });
  const E = at(o.poles + 1); rec('lpsite2', 'Site', 'WALNUT EXCHANGE / DMO802', 'Existing', E[0], E[1]); rec('lpodf2', 'ODF', 'FDU_001', 'Existing', E[0] + 6, E[1] - 8, { odf: '72F', conn: 'UPC' });
  const route = ['lpodf1']; let naps = 0, clos = 0, mid = null;
  for (let k = 1; k <= o.poles; k++) {
    const [e, n] = at(k), id = 'lpp' + String(k).padStart(3, '0'), boq = { owner: 'Electric', clamp: '8-10' }, kw = {};
    if (k % o.clo === 0) { clos++; Object.assign(kw, { closure: true, closureId: 'CL-90' + String(clos).padStart(2, '0') }); Object.assign(boq, { clo: '72C', cloSt: 'New' }); if (!mid && k >= o.poles / 2) mid = id; }
    else if (Math.floor(k / o.nap) !== Math.floor((k - 1) / o.nap)) { naps++; Object.assign(kw, { nap: true, napId: 'NAP-90' + String(naps).padStart(2, '0') }); Object.assign(boq, { napType: KINDS[naps % KINDS.length], napSt: naps % 3 ? 'New' : 'Existing' }); }
    rec(id, 'Pole', 'TP-9' + String(k).padStart(3, '0'), 'Existing', e, n + (k % 2 ? 1 : -1), boq, kw); route.push(id);
  }
  route.push('lpodf2');
  const fibers = [{ n: 1, fid: 'lpf1', cab: 'F72', side: 'auto', ex: false, path: route, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(400) }];
  let links = route.slice(1).map((b, i) => [route[i], b, 'F72']);
  if (o.branch && mid) { const m = recs.find((r) => r.id === mid), B = [mid]; for (let k = 1; k <= 8; k++) { const id = 'lpb' + k; const r = rec(id, 'Pole', 'PP-95' + String(k).padStart(2, '0'), 'Proposed', 0, 0, { height: '9.14m', cls: '7A' }, k === 8 ? { nap: true, napId: 'SC-MAPLE-01' } : {}); r.lat = m.lat + k * 0.00045; r.lon = m.lon + 0.0005; if (k === 8) Object.assign(r.boq, { napType: 'Dummy NAP', napSt: 'New' }); B.push(id); }
    fibers.push({ n: 2, fid: 'lpf2', cab: 'F24', side: 'auto', ex: false, path: B, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(401) }); links = links.concat(B.slice(1).map((b, i) => [B[i], b, 'F24'])); }
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-01', site: 'DMO8-0801_MAPLE TO WALNUT LOOP', siteFields: [['Project Name', 'MAPLE TO WALNUT LOOP'], ['PLA ID', 'DMO8-PLA-0801']], notes: 'Made-up long loop for the splicing details.', cable: 'F72', links, fibers, linksAt: iso(402) };
  return { name: NAME, recs, meta };
}
function hostData(b) {
  const d = F.hostData(b || loop()); d.site = ''; d.title = Object.assign({}, d.title, { project: 'MAPLE TO WALNUT LOOP', planId: 'DMO8-PLA-0801', site: 'MAPLE EXCHANGE', exchange: '' });
  d.runs.forEach((r, i) => { if (i === 0) r.size = 72; }); return d;
}
module.exports = { NAME, loop, hostData };
