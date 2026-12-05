/* A made-up splicing test project (every name, ID, place and number is made up), for tests/splice-pipe.test.cjs and tests/splice-page.spec.cjs.
   An As-Plan survey, Access OSP, about 2 km of new cable:
   - PINEWOOD EXCHANGE (DMO701): an existing ODF FDU_001, 72 ports. RIVERSIDE EXCHANGE (DMO702): an existing ODF FDU_001, 72 ports.
   - The existing 72C 72E-0701 (RUN 1): out of PINEWOOD underground through handhole HH-0701, then on existing poles TP-0701 … TP-0731
     (about 50 m apart) to RIVERSIDE. On it the existing closure CL-0712 (on TP-0712) and the proposed tap closure CL-0720 (on TP-0720).
   - A new 24C (RUN 2, no cable ID yet) from CL-0720 north on existing poles TP-0801 … TP-0820 (the proposed closure CL-0820 on the corner
     pole), then east on proposed poles PP-0001 … PP-0020 to the small cell SC-PINEWOOD-01, a dummy NAP on PP-0020.
   build(): the records and the project's meta as the app keeps them; hostData(): what the app hands the splicing page (spliceData). */
'use strict';

const NAME = 'SPLICE TEST SC-PINEWOOD-01';
const LAT0 = 12.4, LON0 = 122.3; // (a made-up spot)
const BY = 'DEMO SURVEYOR · DEMO CONTRACTOR';
const T0 = Date.UTC(2026, 11, 1, 1, 0, 0);
const iso = (k) => new Date(T0 + 60000 * k).toISOString();
const ll = (e, n) => [Math.round((LAT0 + n / 111320) * 1e7) / 1e7, Math.round((LON0 + e / 108730) * 1e7) / 1e7];

function build() {
  const recs = [];
  const rec = (id, element, poleId, status, e, n, boq, kw) => {
    const k = recs.length, [lat, lon] = ll(e, n);
    const r = { id, project: NAME, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: BY, element, status,
      details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [], ...(kw || {}) };
    if (element === 'Site') r.siteKind = 'Tower';
    recs.push(r); return r;
  };
  rec('d7site01', 'Site', 'PINEWOOD EXCHANGE / DMO701', 'Existing', 0, 0, null, { remarks: 'Exchange (made up).' });
  rec('d7odf01', 'ODF', 'FDU_001', 'Existing', 6, -8, { odf: '72F', conn: 'UPC' }, { remarks: '72 ports. Live ports 1-12, 25-30 (made up).' });
  const ER = 1650;
  rec('d7site02', 'Site', 'RIVERSIDE EXCHANGE / DMO702', 'Existing', ER, 0, null, { remarks: 'Exchange (made up).' });
  rec('d7odf02', 'ODF', 'FDU_001', 'Existing', ER + 6, -8, { odf: '72F', conn: 'UPC' }, { remarks: '72 ports. Live ports 1-8 (made up).' });
  rec('d7hh01', 'Handhole', 'HH-0701', 'Existing', 32, 0);
  const ex = [];
  for (let k = 1; k <= 31; k++) {
    const e = 70 + (k - 1) * 50 + (k % 3 === 1 ? 3 : k % 3 === 2 ? -2 : 0), n = k % 2 ? 1.5 : -1.0, boq = { owner: 'Electric', clamp: '8-10' }, kw = {};
    if (k === 12) { Object.assign(kw, { closure: true, closureId: 'CL-0712' }); Object.assign(boq, { clo: '72C', cloSt: 'Existing' }); }
    if (k === 20) { Object.assign(kw, { closure: true, closureId: 'CL-0720' }); Object.assign(boq, { clo: '72C', cloSt: 'New' }); }
    ex.push(rec(`d7tp${String(k).padStart(2, '0')}`, 'Pole', `TP-07${String(k).padStart(2, '0')}`, 'Existing', e, n, boq, kw));
  }
  const north = [48, 52, 50, 55, 45, 50, 50, 58, 42, 50, 50, 47, 53, 50, 50, 56, 44, 50, 52, 48], east = [50, 46, 54, 50, 52, 48, 50, 55, 45, 50, 50, 49, 51, 57, 43, 50, 50, 52, 48, 50];
  const ET = 70 + 19 * 50, route = [ex[19].id];
  let nn = 0;
  north.forEach((d, i) => { const k = i + 1; nn += d; const boq = { owner: 'Electric', clamp: '8-10' }, kw = {};
    if (k === 20) { Object.assign(kw, { closure: true, closureId: 'CL-0820' }); Object.assign(boq, { clo: '24C', cloSt: 'New', guy: 'Down guy' }); }
    route.push(rec(`d7tn${String(k).padStart(2, '0')}`, 'Pole', `TP-08${String(k).padStart(2, '0')}`, 'Existing', ET - 4 + (k % 2 ? 1.2 : -0.8), nn, boq, kw).id); });
  let ee = ET - 4;
  east.forEach((d, i) => { const k = i + 1; ee += d; const boq = { height: '9.14m', cls: '7A', clamp: '8-10' }, kw = {};
    if (k === 20) { Object.assign(kw, { nap: true, napId: 'SC-PINEWOOD-01' }); Object.assign(boq, { napType: 'Dummy NAP', napSt: 'New', guy: 'Down guy' }); }
    route.push(rec(`d7pp${String(k).padStart(2, '0')}`, 'Pole', `PP-${String(k).padStart(4, '0')}`, 'Proposed', ee, 1006 + (k % 2 ? 0.8 : -0.6), boq, kw).id); });
  const exPath = ['d7odf01', 'd7hh01', ...ex.map((p) => p.id), 'd7odf02'];
  const fibers = [
    { n: 1, fid: 'd7f1', cab: 'F72', side: 'auto', ex: true, cores: 72, path: exPath, fromSt: '', toSt: '', cableId: '72E-0701', o: 'demo surveyor', t: iso(200) },
    { n: 2, fid: 'd7f2', cab: 'F24', side: 'auto', ex: false, path: route, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(201) }];
  const links = route.slice(1).map((b, i) => [route[i], b, 'F24']);
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-01', site: 'DMO7-0701_SC-PINEWOOD-01_DEMO SMALL CELL LINK',
    siteFields: [['Project Name', 'DEMO SMALL CELL LINK'], ['Serial Number', 'DMO7-0701'], ['PLA ID', 'DMO7-PLA-0701'], ['Site name', 'SC-PINEWOOD-01'], ['Exchange', 'PINEWOOD EXCHANGE']],
    notes: 'Made-up test project for the splicing details.', cable: 'F24', links, fibers, linksAt: iso(202) };
  return { name: NAME, recs, meta };
}

function hav(a, b) {
  const t = Math.PI / 180, dla = (b.lat - a.lat) * t, dlo = (b.lon - a.lon) * t;
  const s = Math.sin(dla / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dlo / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/** What the app hands the page (window.__spliceHost.data()): the records slimmed, the cables (RUNs) with their paths, the title block. */
function hostData(b) {
  b = b || build(); const by = Object.fromEntries(b.recs.map((r) => [r.id, r]));
  const slim = (p) => { const q = p.boq || {};
    return { id: p.id, element: p.element, poleId: p.poleId || '', status: p.status || '', siteKind: p.siteKind || '', closure: !!p.closure, closureId: p.closureId || '', nap: !!p.nap, napId: p.napId || '',
      nap2: false, nap2Id: '', lat: +p.lat, lon: +p.lon, boq: { odf: q.odf || '', conn: q.conn || '', clo: q.clo || '', cloSt: q.cloSt || '', cloAuto: false, napType: q.napType || '', napSt: q.napSt || '', nap2Type: '', nap2St: '' } }; };
  const runs = b.meta.fibers.map((f) => ({ fid: f.fid, n: f.n, ex: !!f.ex, size: f.ex ? f.cores : 24, cab: f.ex ? '' : f.cab, fam: f.ex ? '' : 'Figure 8', notSet: false, fpt: 12, cid: String(f.cableId || ''),
    len: Math.round(f.path.slice(1).reduce((t, id, i) => t + hav(by[f.path[i]], by[id]), 0)), path: f.path.slice(), sizes: f.ex ? [12, 24, 48, 72, 96, 144] : [12, 24, 48, 72, 96, 144] }));
  return { id: b.name, name: b.name, site: 'SC-PINEWOOD-01', refNames: [],
    title: { company: 'DEMO CONTRACTOR', project: 'DEMO SMALL CELL LINK', planId: 'DMO7-PLA-0701', site: 'SC-PINEWOOD-01', exchange: 'PINEWOOD EXCHANGE', dwgNo: '', date: '2026-12-01', note: '',
      sign: [{ name: 'DEMO SURVEYOR', role: 'PREPARED BY' }, { name: '', role: 'CHECKED BY' }, { name: '', role: 'APPROVED BY' }] },
    records: b.recs.map(slim), runs };
}

module.exports = { NAME, build, hostData, hav };
