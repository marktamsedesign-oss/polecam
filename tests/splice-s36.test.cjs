/* (stage 36) A site's CEF plan in the splicing details, headless (modules/splice: ask.js, pipe.js, splice.js; modules/cef: the CEF's engine), on
   made-up projects (tests/splice-fixture.cjs, tests/splice-cef-fixture.cjs: every name, ID, place and number is made up).
   Run: node --test tests/splice-s36.test.cjs
   - Item 130: a site whose ODF is its CEF plan's (the app gives it as a record of its own, cef { plan, el, label }): its ports, new or existing
     as the CEF has the ODF (a proposed ODF in an existing site: a new FDU), and its line as the CEF names it under the FDU ID, on both drawings.
     A site with an ODF record of the survey: as before. The CEF names an ODF with its FDU ID once the splicing details gave it one (el.fdu).
   - Item 131: a cable's length given to 0.1 m (the CEF's UG cable) printed so (36.9m); whole metres as before otherwise. The made-up CEF plans
     as the CEF's engine reads them: the closure it adds on MAPLE HILL's riser pole (not a pole of the As-Plan) and the one drawn on CEDAR
     POINT's (TP-1005 of the As-Plan), their UG cables' lengths.
   - Item 131, follow-up: a site's splicing answers carried over once, when the chain first gains its CEF plan's closure (the RUN's fibers
     that reached the site straight onto the UG cable's at the closure; the terminations, a TBF, the fibers an export locked, a line moved
     by hand: onto the UG cable or the RUN's piece on from the closure), each ODF port on the same outside fiber end to end; what a smaller
     UG cable cannot take kept and said, to check, until Checked; a closure the chain had already; an existing ODF.
   (The app's part, the CEF plans put into what the page is given, and the page's writes: tests/splice-s36.spec.cjs.) */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');
const CF = require('./splice-cef-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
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

/* (item 131, follow-up) RIVERSIDE's CEF plan as the app gives it once its closure is on the chain: a proposed 72F ODF (a new FDU), its closure
   on TP-0731 (the As-Plan's last pole before the site: RUN 1 cut there) and its UG cable (cores) from the site to it; cefWas: what those
   records and RUN 1 were before. PINEWOOD's, at.d7tp12: its closure on CL-0712 (a closure of the chain already), odf: a CEF ODF there. */
const cl = (o) => JSON.parse(JSON.stringify(o));
function cutData(o) {
  o = o || {}; const d = F.hostData(), was = { recs: {}, runs: {} }, R1 = d.runs.find((r) => r.fid === 'd7f1');
  was.runs.d7f1 = cl({ path: R1.path, len: R1.len });
  const at = o.pine ? { site: 'd7site01', clo: 'd7tp12', plan: 'p1' } : { site: 'd7site02', clo: 'd7tp31', plan: 'p2' };
  const s = d.records.find((r) => r.id === at.site), q = d.records.find((r) => r.id === at.clo), cores = o.cores || 72;
  was.recs[q.id] = cl(q);
  if (o.odf !== false) {
    was.recs[s.id] = cl(s); was.recs[`cefodf-${at.plan}`] = null; s._odf = `cefodf-${at.plan}`;
    d.records.push({ id: `cefodf-${at.plan}`, element: 'ODF', poleId: 'FDU_002', status: 'Proposed', siteKind: '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat: s.lat, lon: s.lon,
      boq: { odf: '72F', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' }, cef: { plan: at.plan, el: 'o1', label: 'PROPOSED 72F ODF' } });
  }
  if (!(q.closure || q.closureId)) { q.closure = true; q.boq = Object.assign({}, q.boq, { clo: '72C', cloSt: 'New', cloAuto: true }); }
  q.cef = { plan: at.plan, el: '' };
  const i = R1.path.indexOf(at.clo); R1.path = o.pine ? R1.path.slice(i) : R1.path.slice(0, i + 1);
  d.runs.push({ fid: `cefug-${at.plan}`, n: 0, ex: false, size: cores, cab: '', fam: '', notSet: false, fpt: 12, cid: '', meth: 'UG', len: 36.9, dec: true, path: [s.id, q.id], sizes: [cores],
    cef: at.plan, cable: `${cores}C DUCT`, cut: { run: 'd7f1', site: s.id, clo: q.id } });
  d.cefWas = was; return d;
}
const tl = { tube: 'lowest' };
const rows = (r, at) => r.ftp.filter((x) => x.at === at).map((x) => ({ port: x.port, fiber: x.fiber, far: x.far, state: x.state, res: [x.resSite, x.resSiteId, x.resProject, x.resDate, x.breakM, x.breakRem].join('|'), cable: x.cableType }));
const K0 = 'd7f1~d7site02~d7tp20', K1 = 'd7f1~d7tp20~d7tp31', KU = 'cefug-p2~d7site02~d7tp31';
/** The answers made before the CEF closure (the 4bf8e8b path): RIVERSIDE's terminations set on its page (all 72 as the app had them, a
    reserve and a broken port with their notes), a TBF there, the fibers locked by an export, the cable's words moved by hand. */
function before() {
  const P0 = AK.fromApp(F.hostData()), A = answered(P0);
  let r = PIPE.recompute(P0, { v: 2, A, set: tl }, { stage: 'plan', lock: true }); const st = r.ctx.plan.sites.get('d7site02'), map = [];
  st.term.forEach((w) => w.fibers.forEach((f, i) => map.push({ k: w.c.key, f, p: w.ports[i] })));
  const A1 = cl(r.A); A1.term = { d7site02: { mode: 'free', map, pst: { 21: 'reserve', 22: 'broken' }, pn: { 21: { site: 'DEMO RESERVE SITE', siteId: 'DMO-0021', project: 'DEMO', date: '2026-12-01' }, 22: { m: '120', rem: 'made-up break' } } } };
  A1.ctbf = { [`d7site02|${K0}`]: { kind: 'spare', n: 2 } };
  const saved = { v: 2, A: A1, E: { sld: { [`clbl:${K0}`]: { dx: 4, dy: -3 } }, det: {} }, set: tl };
  r = PIPE.recompute(P0, saved, { stage: 'plan' }); return { P0, saved, r };
}

test('item 131, follow-up: a site\'s answers carried over when its CEF closure comes in: each ODF port on the same outside fiber, the RUN spliced straight onto the UG cable', () => {
  const b = before(), P1 = AK.fromApp(cutData()), r1 = PIPE.recompute(P1, cl(b.saved), { stage: 'plan' }), A = r1.A, x = A.cefIn && A.cefIn['cefug-p2'];
  assert.ok(P1.cefOld && P1.cefOld.runs.find((R) => R.fid === 'd7f1').path.includes('d7site02'), 'the chain as it was, from the app');
  assert.deepEqual([x.from, x.ug, x.to, x.n, x.held.length], [K0, KU, K1, 72, 0], 'carried once: K0 onto the UG cable and the RUN from the closure, 72 splices');
  assert.ok(x.was['term:d7site02'].map.every((m) => m.k === K0) && x.was[`ctbf:d7site02|${K0}`], 'each answer as it was, kept');
  /* the FTP: RIVERSIDE's ports on the same fibers to the same far ends, in the same states (the reserve's and the break's notes too); only the cable is the UG cable */
  const o = rows(b.r, 'd7site02'), n = rows(r1, 'd7site02');
  assert.ok(o.length >= 4 && o.some((q) => q.far) && o.some((q) => q.state === 'RESERVE') && o.some((q) => q.state === 'BROKEN'));
  o.forEach((q) => { const z = n.find((y) => y.port === q.port); assert.ok(z, `P${q.port} there`); assert.deepEqual([z.fiber, z.far, z.state, z.res], [q.fiber, q.far, q.state, q.res], `P${q.port}`); assert.equal(z.cable, '72C FOC UG'); });
  for (const at of ['d7site01', 'd7pp20']) assert.deepEqual(rows(r1, at), rows(b.r, at), `${at}: as before`);
  assert.equal(r1.issues, 0, JSON.stringify(r1.ctx.J.conf.map((q) => q.text)));
  /* the closure: F1-72 of RUN 1 straight onto the UG cable's; the work's two are its connection's, the rest spares (no connection of this work) */
  const sp = A.spl.d7tp31.joins; assert.equal(sp.length, 72); assert.ok(sp.every((j) => j.a.k === K1 && j.b.k === KU && j.a.f === j.b.f));
  assert.deepEqual(sp.filter((j) => !j.cef).map((j) => j.a.f), [13, 14]);
  const c2 = r1.ctx.J.conns.find((c) => c.end === 'd7site02'); assert.deepEqual(c2.pieces.slice(-2).map((p) => [p.k, SP.fmtRanges(p.list, 'F')]), [[K1, 'F13-14'], [KU, 'F13-14']]);
  assert.equal(r1.ctx.J.conns.length, b.r.ctx.J.conns.length, 'no other connection');
  assert.deepEqual(r1.boq.splices.find((q) => q.enc === 'd7tp31'), { enc: 'd7tp31', name: 'C1', n: 72 });
  /* the TBF, the locked fibers (on the RUN from the closure and on the UG cable), the words moved by hand */
  assert.deepEqual(A.ctbf, { [`d7site02|${KU}`]: { kind: 'spare', n: 2 } });
  assert.deepEqual([A.legs['g-d7site02'].fix[K0], A.legs['g-d7site02'].fix[K1], A.legs['g-d7site02'].fix[KU]], [undefined, 'F13-14', 'F13-14']);
  const st = PIPE.open(P1, cl(b.saved), { stage: 'plan' }); assert.deepEqual(st.E.sld, { [`clbl:${K1}`]: { dx: 4, dy: -3 } });
  /* saved and opened again: nothing carried again; the same */
  const r2 = PIPE.recompute(P1, { v: 2, A: cl(A), E: st.E, set: tl }, { stage: 'plan' });
  assert.equal(JSON.stringify(r2.A), JSON.stringify(A)); assert.deepEqual(rows(r2, 'd7site02'), n);
  /* no answer names the RUN's piece at the site: nothing to carry (the app's choice at the closure, as at any new closure) */
  const P0 = AK.fromApp(F.hostData()), r3 = PIPE.recompute(P1, { v: 2, A: answered(P0), set: tl }, { stage: 'plan' });
  assert.equal(r3.A.cefIn, undefined); assert.equal((r3.A.spl || {}).d7tp31, undefined);
});

test('item 131, follow-up: a UG cable with fewer fibers: what it cannot take is kept and said on the ODF\'s page, to check, until Checked', () => {
  const b = before(), P1 = AK.fromApp(cutData({ cores: 24 })), r1 = PIPE.recompute(P1, cl(b.saved), { stage: 'plan' }), x = r1.A.cefIn['cefug-p2'];
  assert.equal(x.n, 24); assert.equal(r1.A.spl.d7tp31.joins.length, 24);
  assert.deepEqual(SP.fmtRanges(x.held.filter((h) => h.kind === 'term').map((h) => h.p), 'P'), 'P25-72', 'the ports past the UG cable\'s 24 fibers');
  assert.equal(x.was['term:d7site02'].map.length, 72, 'their terminations kept as they were');
  const q = r1.ctx.J.conf.filter((c) => c.kind === 'cef'); assert.equal(q.length, 1); assert.equal(r1.fix, 1);
  assert.deepEqual([q[0].at, q[0].go, q[0].ug, q[0].title], ['d7site02', 'fdu:d7site02', 'cefug-p2', 'Check at RIVERSIDE EXCHANGE']);
  assert.match(q[0].text, /24 fibers.*P25-72 \(they were on F25-72\).*Checked/);
  /* the work's ports and the reserve and broken ones (all under 25) as before */
  const o = rows(b.r, 'd7site02'), n = rows(r1, 'd7site02'); o.forEach((q2) => { const z = n.find((y) => y.port === q2.port); assert.deepEqual([z.fiber, z.far, z.state, z.res], [q2.fiber, q2.far, q2.state, q2.res]); });
  /* Checked: no longer said; what was kept stays kept */
  const A2 = cl(r1.A); A2.cefIn['cefug-p2'].ok = true; const r2 = PIPE.recompute(P1, { v: 2, A: A2, set: tl }, { stage: 'plan' });
  assert.equal(r2.ctx.J.conf.filter((c) => c.kind === 'cef').length, 0); assert.equal(r2.A.cefIn['cefug-p2'].held.length, 48); assert.ok(r2.A.cefIn['cefug-p2'].was);
});

test('item 131, follow-up: the CEF closure on a closure the chain had already (CL-0712): its joins as they were, the RUN\'s fibers that passed it spliced straight; at an existing ODF the app\'s ports', () => {
  const P0 = AK.fromApp(F.hostData()), A0 = answered(P0), k0 = 'd7f1~d7site01~d7tp12', ku = 'cefug-p1~d7site01~d7tp12', kn = 'd7f1~d7tp12~d7tp20';
  A0.ctbf = { [`d7tp12|${k0}`]: { kind: 'active' } }; /* (an answer that names K0: a TBF at CL-0712) */
  const r0 = PIPE.recompute(P0, { v: 2, A: A0, set: tl }, { stage: 'plan' }), o = rows(r0, 'd7site01');
  /* a CEF ODF (new): every fiber of RUN 1 the ODF had (F1-72) spliced straight at CL-0712, the ports as before */
  let r1 = PIPE.recompute(AK.fromApp(cutData({ pine: true })), { v: 2, A: cl(A0), set: tl }, { stage: 'plan' }), sp = r1.A.spl.d7tp12;
  assert.equal(sp.joins.length, 72); assert.ok(sp.joins.every((j) => j.a.k === ku && j.b.k === kn && j.a.f === j.b.f)); assert.deepEqual(sp.cut, []);
  assert.deepEqual(r1.A.ctbf, { [`d7tp12|${ku}`]: { kind: 'active' } });
  let n = rows(r1, 'd7site01'); o.forEach((q) => { const z = n.find((y) => y.port === q.port); assert.deepEqual([z.fiber, z.far, z.state], [q.fiber, q.far, q.state]); });
  assert.equal(r1.issues, 0);
  /* its survey ODF (existing): a new cable takes its vacant ports as the app sets them (from F1): the same ports and far ends, nothing forced at the closure */
  r1 = PIPE.recompute(AK.fromApp(cutData({ pine: true, odf: false })), { v: 2, A: cl(A0), set: tl }, { stage: 'plan' });
  assert.equal((r1.A.spl || {}).d7tp12, undefined); assert.equal(r1.A.cefIn['cefug-p1'].exOdf, 1);
  n = rows(r1, 'd7site01'); assert.deepEqual(n.map((q) => [q.port, q.far, q.state]), o.map((q) => [q.port, q.far, q.state])); assert.deepEqual(n.map((q) => q.fiber), [1, 2]);
  assert.equal(r1.issues, 0);
  for (const at of ['d7site02', 'd7pp20']) assert.deepEqual(rows(r1, at), rows(r0, at));
});
