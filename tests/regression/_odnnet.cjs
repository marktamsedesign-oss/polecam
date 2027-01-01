/* The made-up ODN network the ODN tests share (beta 7.72). Not a test itself (its name starts with "_"). Every name, number and place is made up.
     OLT ── FEEDER 1 (72C) ── CL-01 (closure) ── CL-02 (closure)
       CL-01 ── SUB-FEEDER 1 (12C): L901 on A2 (its N01), N02 on A3, L902 on A5 (its N01), N02 on A6, N03 on A7
       CL-02 ── SUB-FEEDER 2 (12C): L906 on B2 (its N01), N02 on B3
       A2 ── SUB-FEEDER 3 (12C), L901's second cable: N03 on D1, N04 on D2
   records and runs as the splicing details get them (modules/odn/odn.js tree); toApp(name): the same as a project of the app. */
'use strict';
const N = require('./_odn.cjs');
/** o.no: runs left out (fids); o.box(id, boq): a pole's boxes changed; o.pts: more records [id, x, y, more]. */
function net(o) {
  o = o || {}; const recs = [], P = (id, x, y, more) => recs.push({ id, element: 'Pole', poleId: `DP-${id.toUpperCase()}`, status: 'Proposed', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', x, y, boq: {}, ...(more || {}) });
  recs.push({ id: 'olt', element: 'Site', siteKind: 'OLT', poleId: 'DEMO OLT', status: 'Existing', x: 0, y: 0, boq: {} }, { id: 'odf', element: 'ODF', poleId: 'ODF-01', status: 'Proposed', x: 4, y: 3, boq: { odf: '144F', conn: 'APC' } });
  const lcpNap = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, clo = (id) => ({ closure: true, closureId: id, boq: { clo: '72C', cloSt: 'New' } });
  P('f1', 60, 0); P('f2', 120, 0, clo('CL-01')); P('f3', 180, 0); P('f4', 240, 0, clo('CL-02'));
  P('a1', 120, 60); P('a2', 120, 120, lcpNap); P('a3', 120, 180, nap); P('a4', 120, 240); P('a5', 120, 300, lcpNap); P('a6', 120, 360, nap); P('a7', 120, 420, nap);
  P('b1', 240, 60); P('b2', 240, 120, lcpNap); P('b3', 240, 180, nap); P('d1', 60, 120, nap); P('d2', 0, 120, nap);
  (o.pts || []).forEach((p) => P(...p)); if (o.box) recs.forEach((r) => { const b = o.box(r.id, r); if (b) Object.assign(r, b); });
  const run = (fid, n, size, path) => ({ fid, n, size, ex: false, cid: '', path });
  const runs = [run('r1', 1, 72, ['olt', 'f1', 'f2', 'f3', 'f4']), run('r2', 2, 12, ['f2', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']), run('r3', 3, 12, ['f4', 'b1', 'b2', 'b3']), run('r4', 4, 12, ['a2', 'd1', 'd2'])].concat(o.runs || []).filter((r) => !(o.no || []).includes(r.fid));
  recs.forEach((r) => Object.assign(r, N.at(r.x, r.y))); return { records: recs, runs };
}
/** The same network as a project of the app: { recs, meta } (cables 72C ADSS and 12C light, as Route draws them). */
function toApp(name, o) {
  const G = net(o), k = name.toLowerCase().replace(/\W/g, ''), id = (x) => `${k}${x}`, cab = { 72: 'CA72', 12: 'F12', 24: 'CA24' };
  const recs = G.records.map((r) => { const b = r.element === 'Pole' ? N.pole(name, id(r.id), r.poleId, r.x, r.y) : r.element === 'Site' ? N.site(name, id(r.id), r.poleId, 'OLT', r.x, r.y) : { ...N.site(name, id(r.id), r.poleId, '', r.x, r.y), element: r.element, siteKind: undefined, status: r.status };
    return { ...b, ...(r.nap ? { nap: true, napId: r.napId } : {}), ...(r.nap2 ? { nap2: true, nap2Id: r.nap2Id } : {}), ...(r.closure ? { closure: true, closureId: r.closureId } : {}), boq: { ...b.boq, ...r.boq } }; });
  const fibers = G.runs.map((r) => ({ n: r.n, fid: `${k}${r.fid}`, cab: cab[r.size], side: 'auto', ex: false, path: r.path.map(id), fromSt: '', toSt: '', o: 'Juan Dela Cruz', t: N.T0, ...(r.cid ? { cableId: r.cid } : {}) }));
  return { recs, id, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', net: 'odn', cables24: true, odn: { ver: 2, nap: 16 }, links: G.runs.flatMap((r) => r.path.slice(1).map((b, i) => [id(r.path[i]), id(b), cab[r.size]])), fibers, ...((o && o.meta) || {}) } };
}
module.exports = { net, toApp };
