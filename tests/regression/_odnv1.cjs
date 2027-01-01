/* The made-up ODN network of the Version 1 tests (beta 7.73). Not a test itself (its name starts with "_"). Every name, number and place is made up.
     OLT ── MAIN FEEDER 1 (72C) ── CL-01 ── CL-02
       CL-01 ── SUB-FEEDER 1 (12C): L901 on A2 (its N01, 16 ports; its N02 on D1, on BRANCH 1), L902 on A4 (N01) with its N02 on A5 on the leg itself, L903 on A6 (N01, 8 ports) with its N02
                (8 ports) on A7
         A5 ── SUB-FEEDER 1 BRANCH 2 (12C): L904 on C1 (N01), its N02 on C2 (the leg's own LCP, on the leg's own fibers)
       CL-02 ── SUB-FEEDER 2 (12C): L906 on B2 (N01), its N02 on B3
     (beta 7.75: 12C, the smallest cable there is; o.leg: 6 gives the network as it was drawn before, in 6C)
     (beta 7.83, on purpose: a Version 1 project has one 1:16 in a NAP 1x16 like Version 2; this network is one set on two 1:8s, sp: 2, as every Version 1 project was before. sp: 1 in a test's meta: as they are now) */
'use strict';
const N = require('./_odn.cjs'), path = require('node:path'), root = path.join(__dirname, '..', '..', 'app'), X = require(path.join(root, 'modules/odn/spl.js'));
/** o.no: runs left out; o.box(id, rec): a pole's boxes changed; o.pts, o.runs: more. */
function net(o) {
  o = o || {}; const recs = [], P = (id, x, y, more) => recs.push({ id, element: 'Pole', poleId: `DP-${id.toUpperCase()}`, status: 'Proposed', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', x, y, boq: {}, ...(more || {}) });
  recs.push({ id: 'olt', element: 'Site', siteKind: 'OLT', poleId: 'DEMO OLT', status: 'Existing', x: 0, y: 0, boq: {} }, { id: 'odf', element: 'ODF', poleId: 'ODF-01', status: 'Proposed', x: 4, y: 3, boq: { odf: '72F', conn: 'APC' } });
  const N1 = (t) => ({ nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: `NAP 1x${t || 16}`, nap2St: 'New' } }), N2 = (t) => ({ nap: true, boq: { napType: `NAP 1x${t || 16}`, napSt: 'New' } }), clo = (id) => ({ closure: true, closureId: id, boq: { clo: '72C', cloSt: 'New' } });
  P('f1', 60, 0); P('f2', 120, 0, clo('CL-01')); P('f3', 180, 0); P('f4', 260, 0, clo('CL-02'));
  P('a1', 120, 50); P('a2', 120, 100, N1()); P('a3', 120, 150); P('a4', 120, 200, N1()); P('a5', 120, 250, N2()); P('a6', 120, 300, N1(8)); P('a7', 120, 350, N2(8)); P('d1', 70, 100, N2()); P('c1', 170, 250, N1()); P('c2', 220, 250, N2());
  P('b1', 260, 50); P('b2', 260, 100, N1()); P('b3', 260, 150, N2());
  (o.pts || []).forEach((p) => P(...p)); if (o.box) recs.forEach((r) => { const b = o.box(r.id, r); if (b) Object.assign(r, b); });
  const LG = o.leg != null ? o.leg : 12, run = (fid, n, size, p) => ({ fid, n, size, ex: false, cid: '', path: p });
  const runs = [run('r1', 1, 72, ['olt', 'f1', 'f2', 'f3', 'f4']), run('r2', 2, LG, ['f2', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']), run('r3', 3, LG, ['f4', 'b1', 'b2', 'b3']), run('r4', 4, LG, ['a2', 'd1']), run('r5', 5, LG, ['a5', 'c1', 'c2'])].concat(o.runs || []).filter((r) => !(o.no || []).includes(r.fid));
  recs.forEach((r) => Object.assign(r, N.at(r.x, r.y))); return { records: recs, runs };
}
const project = (o) => { const G = net(o); return { records: G.records, runs: G.runs.map((r) => ({ ...r, segW: r.path.slice(1).map(() => 40), loopW: r.path.map(() => 0) })), title: { company: 'DEMO CONTRACTOR', project: 'DEMO FTTH', site: 'DEMO AREA', date: '2026-12-24', sign: [] } }; };
const run = (o, meta, A) => X.recompute(project(o), { odn: { ver: 1, sp: 2, ...(meta || {}) } }, { A: A || {} }), plan = (o, meta, A) => run(o, meta, A).plan;
/** An LCP's outputs in words: 'N02 F1 r4, N02 F2 r4, N01, N01' (the cable at the NAP). */
const outs = (B, key) => [1, 2, 3, 4].map((n) => { const x = B.lcp[key].outs[n], w = x.path[x.path.length - 1]; return x.cap ? 'cap' : B.nap[x.to].id.replace(/^.*_/, '') + (x.f ? ` F${x.f} ${w.fid}` : ''); }).join(', ');
const bad = (B) => B.issues.filter((x) => x.bad).map((x) => x.k);
function draw(o, views, meta, A) { require(path.join(root, 'modules/splice/splice.js')); const SP = globalThis.Splice, r = run(o, meta, A); return { SP, r, B: r.plan, sheets: SP.build(r.model, views).sheets }; }
const texts = (s) => s.prims.filter((p) => p.k === 'tx' && p.part !== 'title').map((p) => p.s);
/** The same network as a project of the app: { recs, id, meta } (72C ADSS and 12C light cable, as Route draws them; o.leg: 6 in 6C). */
function toApp(name, o) {
  const G = net(o), k = name.toLowerCase().replace(/\W/g, ''), id = (x) => `${k}${x}`, cab = { 72: 'CA72', 6: 'L6', 12: 'L12' };
  const recs = G.records.map((r) => { const b = r.element === 'Pole' ? N.pole(name, id(r.id), r.poleId, r.x, r.y) : r.element === 'Site' ? N.site(name, id(r.id), r.poleId, 'OLT', r.x, r.y) : { ...N.site(name, id(r.id), r.poleId, '', r.x, r.y), element: r.element, siteKind: undefined, status: r.status };
    return { ...b, ...(r.nap ? { nap: true, napId: r.napId } : {}), ...(r.nap2 ? { nap2: true, nap2Id: r.nap2Id } : {}), ...(r.closure ? { closure: true, closureId: r.closureId } : {}), boq: { ...b.boq, ...r.boq } }; });
  const fibers = G.runs.map((r) => ({ n: r.n, fid: `${k}${r.fid}`, cab: cab[r.size], side: 'auto', ex: false, path: r.path.map(id), fromSt: '', toSt: '', o: 'Juan Dela Cruz', t: N.T0 }));
  return { recs, id, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', net: 'odn', cables24: true, odn: { ver: 1, nap: 16, sp: 2 }, links: G.runs.flatMap((r) => r.path.slice(1).map((b, i) => [id(r.path[i]), id(b), cab[r.size]])), fibers, ...((o && o.meta) || {}) } };
}
module.exports = { X, net, project, run, plan, outs, bad, draw, texts, toApp, root };
