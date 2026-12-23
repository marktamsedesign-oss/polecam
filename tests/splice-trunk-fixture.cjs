/* A made-up trunk project in the shape of the one the owner sent on 23 Dec 2026 ("details splicing is a mess. i cannot see where the wires is going"): a new
   48F ODF at a new site, a short 72C underground lead to a riser closure, 72C on poles through two closures to a third, and from the first of those a 12C of its
   own beside it (two cables between the same two closures) that goes on alone for about 10 km through four dummy NAPs, a closure and 21 NAP boxes of several
   kinds to an existing 12F ODF; from the middle closure a 144C underground to an existing closure in a handhole. Every name, ID, place and number is made up.
   trunk({ naps }): the records and the project's meta as the app keeps them (as splice-fixture's build()); hostData(b): what the app hands the splicing page.
   A helper, not a test. */
'use strict';
const F = require('./splice-fixture.cjs');
const NAME = 'SPLICE TEST TRUNK';
const LAT0 = 12.4, LON0 = 122.3, T0 = Date.UTC(2026, 11, 1, 1, 0, 0);
const iso = (k) => new Date(T0 + 60000 * k).toISOString();
const ll = (e, n) => [Math.round((LAT0 + n / 111320) * 1e7) / 1e7, Math.round((LON0 + e / 108730) * 1e7) / 1e7];
const KINDS = ['NAP 1x8', 'NAP 1x8', 'NAP 1x8', 'NAP 1x8', 'NAP 1x16', 'NAP 1x8', 'NAP changed to 1:16', 'NAP 1x8', 'NAP 1x8', 'NAP 1x16', 'LCP 1x4', 'NAP 1x8', 'NAP 1x8', 'NAP 1x8', 'NAP 1x16', 'NAP 1x8', 'NAP 1x8', 'NAP 1x8', 'NAP 1x8', 'NAP 1x16', 'NAP 1x8'];

function trunk(o) {
  o = Object.assign({ naps: 21 }, o || {});
  const recs = [], rec = (id, element, poleId, status, e, n, boq, kw) => { const k = recs.length, [lat, lon] = ll(e, n);
    const r = Object.assign({ id, project: NAME, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: 'DEMO SURVEYOR · DEMO CONTRACTOR', element, status,
      details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [] }, kw || {}); if (element === 'Site') r.siteKind = 'Tower'; recs.push(r); return r; };
  const pole = (id, no, e, n, boq, kw) => rec(id, 'Pole', no, 'Existing', e, n, Object.assign({ owner: 'Electric', clamp: '8-10' }, boq || {}), kw);
  rec('tksite1', 'Site', 'CEDAR (DMO901)', 'Proposed', 0, 0); rec('tkodf1', 'ODF', 'DMO901_FDU_001', 'Proposed', 6, -4, { odf: '48F', conn: 'UPC' });
  rec('tkhh1', 'Handhole', 'HH-9001', 'Proposed', 27, 0, { clo: '72C', cloSt: 'New' }, { closure: true });
  pole('tkc3', 'CC-9106', 60, 2, { clo: '72C', cloSt: 'New' }, { closure: true }); pole('tkc2', 'GT-9107', 121, 0, { clo: '144C', cloSt: 'New' }, { closure: true });
  rec('tkhh2', 'Handhole', 'HH-9003', 'Existing', 121, -59, { clo: '144C', cloSt: 'Existing' }, { closure: true, closureId: 'HH-9003' });
  pole('tkc1', 'CC-9160', 600, 1, { clo: '72C', cloSt: 'New' }, { closure: true });
  /* the 12C's own way after the third closure: [what, metres on] */
  const main = ['tkc3', 'tkc2', 'tkc1'], seg = [['d', 1950], ['c', 1800], ['d', 1950], ['n', 1320], ['n', 227], ['n', 222], ['d', 207], ['n', 60], ['n', 227], ['n', 195], ['n', 218], ['n', 209], ['n', 200], ['n', 229], ['n', 216], ['d', 52], ['n', 179], ['n', 229], ['n', 200], ['n', 198], ['n', 221], ['n', 278], ['n', 180], ['n', 235], ['n', 206], ['d', 59], ['n', 108]];
  let e = 600, d = 0, nn = 0; for (const [k, m] of seg) { if (k === 'n' && nn >= o.naps) continue; e += m;
    if (k === 'd') { d++; pole('tkd' + d, 'CC-92' + String(d).padStart(2, '0'), e, 0, { napType: 'Dummy NAP', napSt: 'New' }, { nap: true, napId: 'DN-901' + d }); main.push('tkd' + d); }
    else if (k === 'c') { pole('tkcl', 'GT-9235', e, 0, { clo: '24C', cloSt: 'New' }, { closure: true, closureId: 'CL-9001' }); main.push('tkcl'); }
    else { nn++; const id = 'tkn' + String(nn).padStart(2, '0'); pole(id, 'CC-93' + String(nn).padStart(2, '0'), e, nn % 2 ? 1 : -1, { napType: KINDS[(nn - 1) % KINDS.length], napSt: nn === 11 ? 'Existing' : 'New' }, { nap: true, napId: 'NAP-90' + String(nn).padStart(2, '0') }); main.push(id); } }
  rec('tksite2', 'Site', 'BIRCH (DMO902)', 'Existing', e + 14, 0); rec('tkodf2', 'ODF', 'FDU_001', 'Existing', e + 10, -4, { odf: '12F', conn: 'UPC' }); main.push('tkodf2');
  const fb = (n, cab, path, kw) => Object.assign({ n, fid: 'tkf' + n, cab, side: 'auto', ex: false, path, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(400 + n) }, kw || {});
  const fibers = [fb(1, 'F72', ['tkc3', 'tkc2', 'tkc1']), fb(2, 'F12', main), fb(3, 'F144', ['tkc2', 'tkhh2'], { ug: true }), fb(4, 'F72', ['tkodf1', 'tkhh1'], { ug: true }), fb(5, 'F72', ['tkhh1', 'tkc3'])];
  const links = fibers.flatMap((f) => f.path.slice(1).map((b, i) => [f.path[i], b, f.cab]));
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-01', site: 'DMO9-0901_CEDAR TRUNK', siteFields: [['Project Name', 'CEDAR TRUNK'], ['PLA ID', 'DMO9-PLA-0901']], notes: 'Made-up trunk for the splicing details.', cable: 'F72', links, fibers, linksAt: iso(410) };
  return { name: NAME, recs, meta };
}
const SIZE = { F12: 12, F72: 72, F144: 144 };
function hostData(b) {
  b = b || trunk(); const d = F.hostData(b); d.site = ''; d.title = Object.assign({}, d.title, { project: 'CEDAR TRUNK_AS-PLAN', planId: '', site: '', exchange: '' });
  d.runs.forEach((r, i) => { r.size = SIZE[b.meta.fibers[i].cab]; r.cid = '9A001-L' + [1, 2, 3, 4, 1][i]; if (b.meta.fibers[i].ug) r.meth = 'UG'; });
  return d;
}
module.exports = { NAME, trunk, hostData };
