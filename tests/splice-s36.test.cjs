/* (stage 36) A site's CEF plan in the splicing details, headless (vendor/splice: ask.js, pipe.js, splice.js; vendor/cef: the CEF's engine), on
   made-up projects (tests/splice-fixture.cjs, tests/splice-cef-fixture.cjs: every name, ID, place and number is made up).
   Run: node --test tests/splice-s36.test.cjs
   - Item 130: a site whose ODF is its CEF plan's (the app gives it as a record of its own, cef { plan, el, label }): its ports, new or existing
     as the CEF has the ODF (a proposed ODF in an existing site: a new FDU), and its line as the CEF names it under the FDU ID, on both drawings.
     A site with an ODF record of the survey: as before. The CEF names an ODF with its FDU ID once the splicing details gave it one (el.fdu).
   - Item 131: a cable's length given to 0.1 m (the CEF's UG cable) printed so (36.9m); whole metres as before otherwise. The made-up CEF plans
     as the CEF's engine reads them: the closure it adds on MAPLE HILL's riser pole (not a pole of the As-Plan) and the one drawn on CEDAR
     POINT's (TP-1005 of the As-Plan), their UG cables' lengths.
   (The app's part, the CEF plans put into what the page is given, and the page's writes: tests/splice-s36.spec.cjs.) */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');
const CF = require('./splice-cef-fixture.cjs');

const V = path.resolve(__dirname, '..', 'vendor', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

const words = (m, views) => SP.build(m, views).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
const LABEL = 'PROPOSED 72F ODF @EXISTING ODC 2';
/** The made-up project as the app gives it, RIVERSIDE's ODF its CEF plan's (cef) when asked, and a UG cable of the CEF to 0.1 m when asked. */
function hostData(o) {
  const d = F.hostData(); o = o || {};
  if (o.cef) {
    const s = d.records.find((r) => r.id === 'd7site02');
    d.records.push({ id: 'cefodf-p2', element: 'ODF', poleId: 'FDU_005', status: 'Proposed', siteKind: '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat: s.lat, lon: s.lon,
      boq: { odf: '72F', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' }, cef: { plan: 'p2', el: 'e1', label: LABEL } });
    s._odf = 'cefodf-p2';
  }
  if (o.ug) {
    const s = d.records.find((r) => r.id === 'd7site02'), t = d.records.find((r) => r.id === 'd7tp31');
    d.runs.push({ fid: 'cefug-p2', n: 0, ex: false, size: 72, cab: '', fam: '', notSet: false, fpt: 12, cid: '', meth: 'UG', len: 36.94, dec: true, path: [s.id, t.id], sizes: [72], cef: 'p2', cable: '72C DUCT' });
  }
  return d;
}
const answered = (P) => Object.assign(AK.freshAnswers(P), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } });

test('item 130: a site\'s ODF from its CEF plan: its ports, new or existing as the CEF has it, and its line as the CEF names it, on both drawings', () => {
  const P0 = AK.fromApp(hostData()), P1 = AK.fromApp(hostData({ cef: true }));
  const b0 = AK.bridge(P0).ptBy.d7site02, b1 = AK.bridge(P1).ptBy.d7site02;
  assert.deepEqual([b0.status, b0.ports, b0.odf, b0.odfAt, b0.fdu], ['existing', 72, 'd7odf02', '', 'DMO702_FDU_001'], 'its survey ODF record: as before');
  assert.deepEqual([b1.status, b1.ports, b1.odf, b1.odfAt, b1.fdu], ['new', 72, 'cefodf-p2', LABEL, 'DMO702_FDU_005'], 'its CEF plan\'s: a proposed ODF in an existing site, a new FDU');
  const r1 = PIPE.recompute(P1, { v: 2, A: answered(P1), set: { tube: 'lowest' } }, { stage: 'plan' }), r0 = PIPE.recompute(P0, { v: 2, A: answered(P0), set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.equal(r1.model.points.find((p) => p.id === 'd7site02').odfAt, LABEL, 'in the model');
  for (const v of ['sld', 'detailed']) {
    const w1 = words(r1.model, [v]), w0 = words(r0.model, [v]), i = w1.indexOf(LABEL);
    assert.ok(i > 0 && w1[i - 1] === 'DMO702_FDU_005', `${v}: the CEF's line under its FDU ID`);
    assert.ok(!w0.some((s) => /@EXISTING/.test(s)), `${v}: none for a site with an ODF record`);
  }
  /* (A.st: New or Existing set on its page stays the page's, as for any record) */
  const r2 = PIPE.recompute(P1, { v: 2, A: Object.assign(answered(P1), { st: { d7site02: 'Existing' } }), set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.equal(r2.model.points.find((p) => p.id === 'd7site02').status, 'existing');
});

test('item 131: a cable\'s length to 0.1 m (a CEF plan\'s UG cable) printed so; whole metres as before otherwise', () => {
  const P = AK.fromApp(hostData({ cef: true, ug: true })), B = AK.bridge(P);
  const ug = B.pieces.find((c) => c.fid === 'cefug-p2'); assert.ok(ug, 'the UG cable a piece of its own');
  assert.equal(ug.len, 36.9); assert.equal(ug.status, 'new'); assert.equal(ug.meth, 'UG');
  assert.ok(B.pieces.filter((c) => c.fid !== 'cefug-p2').every((c) => Number.isInteger(c.len)), 'the others in whole metres');
  const r = PIPE.recompute(P, { v: 2, A: answered(P), set: { tube: 'lowest' } }, { stage: 'plan' });
  const sld = words(r.model, ['sld']), det = words(r.model, ['detailed']);
  assert.ok(sld.includes('36.9m'), 'the single line: ' + sld.filter((s) => /m$/.test(s)).join(' | '));
  assert.ok(det.some((s) => /· 36\.9m$/.test(s)), 'the detailed drawing');
  assert.ok(sld.some((s) => /^\d{1,3}(,\d{3})*m$/.test(s) && s !== '36.9m'), 'whole metres for the RUNs');
  assert.equal(SP.build(Object.assign({}, r.model, { readings: {} }), ['sld']).sheets.length > 0, true);
});

test('items 130 and 131: the made-up CEF plans as the CEF\'s engine reads them (the closures on the riser poles, the UG cables, the ODFs), and an ODF named with its FDU ID', () => {
  const b = CF.build(), W = CF.cefEngine(); W.setAllowPct(10); W.setLoopM(15);
  const [pa, pb] = b.meta.cef.plans.map((p) => W.JSON.parse(JSON.stringify(p.sk)));
  const ra = W.routeGeom(pa), rb = W.routeGeom(pb), ja = ra.parts[0].join, jb = rb.parts[0].join;
  assert.deepEqual([ja.auto, ja.none, ja.pole.id, ra.parts[0].sum.ugt], [true, false, 'mrp', 36.9], 'MAPLE HILL: the closure the CEF adds on its riser pole, its UG cable');
  assert.deepEqual([jb.auto, jb.pole.id, rb.parts[0].sum.ugt], [false, 'crp', 33.6], 'CEDAR POINT: the closure drawn on its riser pole, its UG cable');
  assert.ok(pb.els.some((e) => e.t === 'clo' && Math.hypot(e.x - jb.pole.x, e.y - jb.pole.y) < 0.6));
  /* where the riser poles stand: MAPLE HILL's 14 m from the site, 26 m from TP-1001 (a pole of its own); CEDAR POINT's at TP-1005 */
  const near = (sk, x, y) => { const q = W.geo(sk).ll(x, y), p = { lat: q[0], lon: q[1] }; return b.recs.map((r) => [r.poleId, Math.round(F.hav(p, r))]).sort((u, v) => u[1] - v[1])[0]; };
  assert.deepEqual(near(pa, ja.pole.x, ja.pole.y), ['MAPLE HILL / MPL01', 14]);
  assert.deepEqual(near(pb, jb.pole.x, jb.pole.y), ['TP-1005', 1]);
  /* the ODFs as the CEF names them; with an FDU ID (el.fdu) once the splicing details gave one; an existing one too */
  const oa = pa.els.find((e) => e.t === 'odf'), cab = pb.els.find((e) => e.t === 'cabin'), ob = cab.inside.els.find((e) => e.t === 'odf');
  assert.equal(W.elLabel(pa, oa), 'PROPOSED 72F ODF @EXISTING ODC 2');
  assert.equal(W.elLabel(cab.inside, ob), 'PROPOSED 48F ODF @EXISTING 2-POST OPEN RACK');
  oa.fdu = 'mpl01_fdu_007'; ob.fdu = 'CDR02_FDU_009';
  assert.equal(W.elLabel(pa, oa), 'PROPOSED 72F ODF MPL01_FDU_007 @EXISTING ODC 2');
  assert.equal(W.elLabel(cab.inside, ob), 'PROPOSED 48F ODF CDR02_FDU_009 @EXISTING 2-POST OPEN RACK');
  oa.st = 'E'; assert.equal(W.elLabel(pa, oa), 'ODF MPL01_FDU_007', 'an existing ODF');
  delete oa.fdu; assert.equal(W.elLabel(pa, oa), 'ODF', 'none: as before');
  oa.name = 'MY ODF'; oa.fdu = 'X'; assert.equal(W.elLabel(pa, oa), 'MY ODF', 'words typed for it: as typed');
});
