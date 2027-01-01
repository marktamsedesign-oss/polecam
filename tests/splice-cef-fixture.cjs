/* A made-up project with CEF plans, for the splicing details (stage 36, items 130 and 131; tests/splice-s36.test.cjs and
   tests/splice-s36.spec.cjs). Every name, ID, place and number is made up.
   An As-Plan survey, Access OSP: one new 24C cable (RUN 1) from MAPLE HILL (MPL01, a new tower site) on five poles to CEDAR POINT (CDR02,
   an existing tower site). No ODF record in the As-Plan: the CEF plans have the ODFs.
   - MAPLE HILL's CEF plan: two existing outdoor cabinets (ODC 1, ODC 2), a proposed 72F ODF in ODC 2, a proposed riser pole 14 m east of
     the tower (not a pole of the As-Plan: the RUN's first pole is 40 m away), the 72C DUCT UG cable from the ODF to the riser pole, the
     12C LIGHT aerial cable on from it: the CEF adds the closure on the riser pole (where the two meet).
   - CEDAR POINT's CEF plan: an existing cabin with an open rack and a proposed 48F ODF in it, a proposed riser pole where the As-Plan's
     last pole before the site stands (TP-1005), a proposed closure drawn on it, the 72C DUCT UG cable from the cabin to it.
   build(): { name, recs, meta } as the app keeps them (the CEF plans in meta.cef.plans, made with the CEF's own engine, modules/cef). */
'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const NAME = 'SPLICE TEST CEF MAPLE HILL';
const LAT0 = 12.6, LON0 = 122.5; // (a made-up spot)
const BY = 'DEMO SURVEYOR · DEMO CONTRACTOR';
const T0 = Date.UTC(2026, 11, 2, 1, 0, 0);
const iso = (k) => new Date(T0 + 60000 * k).toISOString();
const ll = (e, n) => [Math.round((LAT0 + n / 110600) * 1e7) / 1e7, Math.round((LON0 + e / 108600) * 1e7) / 1e7];

/** The CEF's engine in a context of its own (its sketches made as its editor makes them). */
function cefEngine() {
  const ctx = vm.createContext({ console, Math, Date, JSON }); ctx.self = ctx; ctx.window = ctx;
  for (const f of ['20_isokit.js', '30_core.js', '40_iso.js', '50_export.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'modules', 'cef', f), 'utf8'), ctx, { filename: f });
  return ctx;
}

function sketches(E, A, B) {
  const el = (t, x, y, o) => Object.assign(E.newEl(t, x, y), o || {});
  /* MAPLE HILL: the tower at the site pin (10, 10); east is +x, north +y */
  const a = E.blank(); Object.assign(a.site, { name: 'MAPLE HILL', id: 'MPL01', lat: String(A[0]), lon: String(A[1]), anchor: 'tower', bearing: 0, clo: 'yes' });
  a.els.push(el('t3', 10, 10, { id: 'mtw' }), el('odc', 5, 4, { id: 'modc1' }), el('odc', 7, 4, { id: 'modc2' }), el('odf', 7, 4, { id: 'modf', size: '72F', st: 'P', u: 9 }), el('rpole', 24, 10, { id: 'mrp', st: 'P' }));
  a.route.ae = { pts: [{ x: 40, y: 10, loop: 0 }, { x: 24, y: 10, loop: 0 }], cable: '12C LIGHT' };
  a.route.ug = { pts: [{ x: 24, y: 10 }, { x: 24, y: 5 }, { x: 7, y: 5 }, { x: 7, y: 4 }], legs: [{ type: 'auto' }, { type: 'auto' }, { type: 'auto' }], cable: '72C DUCT' };
  /* CEDAR POINT: the tower at the site pin (10, 10); the As-Plan's pole TP-1005 25 m west of it: (-15, 10) */
  const b = E.blank(); Object.assign(b.site, { name: 'CEDAR POINT', id: 'CDR02', lat: String(B[0]), lon: String(B[1]), anchor: 'tower', bearing: 0, clo: 'yes' });
  const cab = el('cabin', 3, 6, { id: 'ccab' }); cab.inside = E.newRoom(cab);
  cab.inside.els.push(el('orack', 0.6, 1.2, { id: 'crack', st: 'E', open: 2 }), el('odf', 0.6, 1.2, { id: 'codf', size: '48F', st: 'P', u: 30 }));
  b.els.push(el('mono', 10, 10, { id: 'ctw' }), cab, el('rpole', -15, 10, { id: 'crp', st: 'P' }), el('clo', -15, 10, { id: 'cclo', st: 'P' }));
  b.route.ae = { pts: [{ x: -15, y: 10, loop: 0 }, { x: -15, y: 10, loop: 0 }], cable: '12C LIGHT' };
  b.route.ug = { pts: [{ x: -15, y: 10 }, { x: -15, y: 6 }, { x: 1.5, y: 6 }], legs: [{ type: 'auto' }, { type: 'auto' }], cable: '72C DUCT' };
  return [JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))];
}

function build() {
  const recs = [];
  const rec = (id, element, poleId, status, e, n, boq, kw) => {
    const k = recs.length, [lat, lon] = ll(e, n);
    const r = { id, project: NAME, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: BY, element, status,
      details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [], ...(kw || {}) };
    if (element === 'Site') r.siteKind = 'Tower';
    recs.push(r); return r;
  };
  const A = rec('cfsite01', 'Site', 'MAPLE HILL / MPL01', 'New', 0, 0, null, { remarks: 'New tower site (made up).' });
  const P = [40, 90, 140, 190, 245].map((e, i) => rec(`cftp0${i + 1}`, 'Pole', `TP-100${i + 1}`, 'Existing', e, i % 2 ? 1 : -1, { owner: 'Electric', clamp: '8-10' }));
  const B = rec('cfsite02', 'Site', 'CEDAR POINT / CDR02', 'Existing', 270, 0, null, { remarks: 'Existing tower site (made up).' });
  const route = [A.id, ...P.map((p) => p.id), B.id];
  const fibers = [{ n: 1, fid: 'cff1', cab: 'F24', side: 'auto', ex: false, path: route, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(100) }];
  const links = route.slice(1).map((x, i) => [route[i], x, 'F24']);
  const [ska, skb] = sketches(cefEngine(), [A.lat, A.lon], [B.lat, B.lon]);
  const plan = (id, pin, sk, k) => ({ id, pin, sk, at: iso(110 + k), by: 'DEMO SURVEYOR', o: 'demo surveyor', made: iso(110 + k) });
  const meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-02', site: 'DMO8-0801_MAPLE HILL_DEMO SITE LINK',
    siteFields: [['Project Name', 'DEMO SITE LINK'], ['Serial Number', 'DMO8-0801'], ['PLA ID', 'DMO8-PLA-0801'], ['Site name', 'MAPLE HILL'], ['Exchange', 'MAPLE HILL']],
    notes: 'Made-up test project for the splicing details with CEF plans.', cable: 'F24', links, fibers, linksAt: iso(102),
    cef: { plans: [plan('cefmpl01', A.id, ska, 0), plan('cefcdr02', B.id, skb, 1)], gone: {} } };
  return { name: NAME, recs, meta };
}

module.exports = { NAME, build, cefEngine };
