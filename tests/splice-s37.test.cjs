/* (stage 37) The splicing details follow the current plan, headless (modules/splice: ask.js, pipe.js, splice.js), on the made-up project
   (tests/splice-fixture.cjs: every name, ID, place and number is made up).
   Run: node --test tests/splice-s37.test.cjs
   - Item 141: a closure deleted on the plan is gone from the splicing details: a RUN through it is one piece again (no end there, no FDU);
     two RUNs that only meet there give a plain "cables meet here" note (no ODF, no splicing, no way through); a riser's pole the same. What
     the page kept for the closure (its splices, the fibers locked on its cables, its ID typed here, its type changed here) is kept, not shown,
     and comes back with it. What was added on the page stays (Add › closure, Add › ODF, a closure put where cables meet), and the CEF's
     closure on the riser pole stays.
   - Decision 5: the spare fibers the page spliced through at a CEF plan's closure (stage 36's carry-over, A.spl joins with cef) taken off
     (kept in A.spl[id].spares) and put back: the splice count and the BOQ, the drawings follow; nothing else changes.
   - Item 140: every fiber that runs end to end, site to site (spliced straight through, past a dummy NAP uncut, terminated at both ODFs), is
     named on every piece of the single line (both sides of the dummy NAP too) and on the ODF's line (P1-12 → SITE P1-12) and the detailed
     drawing's port rows; the connection's own fibers stay told apart in the FTP and the CONNECTIONS table (on a made-up chain built here).
   (The page: tests/splice-s37.spec.cjs.) */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

const cl = (o) => JSON.parse(JSON.stringify(o));
const words = (m, views) => SP.build(m, views).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
const tl = { tube: 'lowest' };
const answered = (P) => Object.assign(AK.freshAnswers(P), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } });
/** The made-up project as the app gives it: o.split, RUN 2 drawn as two RUNs meeting at CL-0820's pole (d7tn20); o.del, CL-0820 deleted on
    the plan (its pole a plain pole); o.riser, RIVERSIDE's UG cable from the site to TP-0731 (d7tp31, its riser pole) with RUN 1 cut there, no
    closure on it. */
function data(o) {
  o = o || {}; const d = F.hostData(), R2 = d.runs.find((r) => r.fid === 'd7f2'), i = R2.path.indexOf('d7tn20');
  if (o.split) { const p = R2.path; R2.path = p.slice(0, i + 1); d.runs.push(Object.assign({}, R2, { fid: 'd7f3', n: 3, path: p.slice(i) })); }
  if (o.del) { const q = d.records.find((r) => r.id === 'd7tn20'); q.closure = false; q.closureId = ''; q.boq = Object.assign({}, q.boq, { clo: '', cloSt: '' }); }
  if (o.riser) {
    const R1 = d.runs.find((r) => r.fid === 'd7f1'), k = R1.path.indexOf('d7tp31'); R1.path = R1.path.slice(0, k + 1);
    d.runs.push({ fid: 'd7ug', n: 4, ex: false, size: 72, cab: '', fam: '', notSet: false, fpt: 12, cid: '', meth: 'UG', len: 36.9, dec: true, path: ['d7site02', 'd7tp31'], sizes: [72] });
  }
  return d;
}
const run = (d, A, o) => { const P = AK.fromApp(d); return PIPE.recompute(P, { v: 2, A: A ? cl(A) : answered(P), set: tl }, Object.assign({ stage: 'plan' }, o)); };
const phantom = (r) => r.model.points.filter((p) => /^off:/.test(p.id));
const offs0 = phantom(run(data())).map((p) => p.id);

test('item 141: a RUN through a closure deleted on the plan: one piece again, no end there, no FDU; its locked fibers carried and back with the closure', () => {
  const r0 = run(data(), null, { lock: true }), A0 = r0.A;
  assert.deepEqual(AK.bridge(AK.fromApp(data())).pieces.filter((p) => p.fid === 'd7f2').map((p) => p.key).sort(), ['d7f2~d7pp20~d7tn20', 'd7f2~d7tn20~d7tp20']);
  const r1 = run(data({ del: true }), A0), B1 = AK.bridge(AK.fromApp(data({ del: true })));
  assert.deepEqual(B1.pieces.filter((p) => p.fid === 'd7f2').map((p) => p.key), ['d7f2~d7pp20~d7tp20'], 'one piece from the dummy NAP to the next closure');
  assert.ok(!r1.model.points.some((p) => p.id === 'd7tn20' || p.id === 'off:d7tn20'), 'no point at the pole');
  assert.deepEqual(phantom(r1).map((p) => p.id), offs0, 'no new "NOT NAMED YET" end');
  assert.equal(r1.issues, 0);
  /* the fibers the export locked: on the joined piece as on its two old pieces, the old pieces' kept (not used) */
  const L = r1.A.legs['g-d7site01'].fix;
  assert.equal(L['d7f2~d7pp20~d7tp20'], 'F1-2'); assert.equal(L['d7f2~d7pp20~d7tn20'], 'F1-2'); assert.equal(L['d7f2~d7tn20~d7tp20'], 'F1-2');
  const c1 = r1.ctx.J.conns.find((c) => c.end === 'd7site01'); assert.equal(SP.fmtRanges(c1.pieces[0].list, 'F'), 'F1-2');
  /* the closure back on the plan: as it was */
  const r2 = run(data(), r1.A), c2 = r2.ctx.J.conns.find((c) => c.end === 'd7site01');
  assert.deepEqual(c2.pieces.slice(0, 2).map((p) => SP.fmtRanges(p.list, 'F')), ['F1-2', 'F1-2']);
  assert.ok(r2.model.points.some((p) => p.id === 'd7tn20' && p.type === 'closure' && !p.meet));
});

test('item 141: two RUNs meeting where a closure was deleted: a plain "cables meet here" note, not an ODF; no fiber through; its splices kept and back with it', () => {
  const r0 = run(data({ split: true })), A0 = cl(r0.A);
  assert.ok(r0.model.points.some((p) => p.id === 'd7tn20' && p.type === 'closure' && !p.meet), 'with the closure: a closure');
  A0.spl = { d7tn20: { joins: [{ a: { k: 'd7f2~d7tn20~d7tp20', f: 24 }, b: { k: 'd7f3~d7pp20~d7tn20', f: 24 } }] } };
  const r1 = run(data({ split: true, del: true }), A0), m = r1.model.points.find((p) => p.id === 'd7tn20');
  assert.ok(m && m.meet && m.type === 'closure', 'a point of its own where they meet');
  assert.ok(!r1.model.points.some((p) => p.id === 'off:d7tn20'), 'no existing ODF there');
  assert.deepEqual(phantom(r1).map((p) => p.id), offs0, 'no new "NOT NAMED YET" end');
  const B1 = AK.bridge(AK.fromApp(data({ split: true, del: true })));
  assert.equal(B1.ptBy.d7tn20.type, 'meet');
  assert.deepEqual(B1.pieces.filter((p) => p.from === 'd7tn20' || p.to === 'd7tn20').map((p) => p.key).sort(), ['d7f2~d7tn20~d7tp20', 'd7f3~d7pp20~d7tn20'], 'the same keys as with the closure');
  for (const v of ['sld', 'detailed']) {
    const w = words(r1.model, [v]);
    assert.ok(w.some((s) => /CABLES MEET HERE/.test(s)), v + ': the note');
    assert.equal(w.filter((s) => s === 'NOT NAMED YET').length, words(r0.model, [v]).filter((s) => s === 'NOT NAMED YET').length, v + ': no FDU added');
  }
  /* no splicing there and no way through: the connections stop (homings not reached), said */
  assert.ok(!r1.ctx.J.conns.some((c) => (c.via || []).indexOf('d7tn20') >= 0), 'no connection through it');
  assert.ok(r1.issues > 0, 'what to fix is said');
  assert.deepEqual(r1.A.spl, A0.spl, 'its splices kept (not shown)');
  /* the closure back: its splices with it */
  const r2 = run(data({ split: true }), r1.A); assert.deepEqual(r2.A.spl, A0.spl);
  assert.ok(r2.model.points.some((p) => p.id === 'd7tn20' && !p.meet));
  assert.equal(r2.issues, run(data({ split: true }), A0).issues, 'as before it was deleted');
});

test('item 141: a survey closure left out on this page (Remove, A.hide) where one RUN starts and another passes: the same note, no FDU; Bring back: the closure again', () => {
  const r0 = run(data()), A1 = Object.assign(cl(r0.A), { hide: { d7tp20: true } });
  const r1 = run(data(), A1);
  assert.ok(r1.model.points.some((p) => p.id === 'd7tp20' && p.meet), 'where they meet: a note');
  assert.deepEqual(phantom(r1).map((p) => p.id), offs0, 'no new "NOT NAMED YET" end');
  assert.ok(!r1.ctx.J.conns.some((c) => (c.via || []).indexOf('d7tp20') >= 0), 'no way through');
  const r2 = run(data(), Object.assign(cl(r1.A), { hide: {} }));
  assert.ok(r2.model.points.some((p) => p.id === 'd7tp20' && p.type === 'closure' && !p.meet), 'brought back: the closure');
  assert.equal(r2.issues, r0.issues);
});

test('item 141: a riser\'s pole where the AE and UG cables meet with no closure: the same note, no FDU there', () => {
  const r = run(data({ riser: true })), m = r.model.points.find((p) => p.id === 'd7tp31');
  assert.ok(m && m.meet, 'where they meet: ' + JSON.stringify(r.model.points.map((p) => p.id)));
  assert.ok(!r.model.points.some((p) => p.id === 'off:d7tp31'));
  assert.ok(words(r.model, ['sld']).some((s) => s === 'CABLES MEET HERE'));
  assert.equal(words(r.model, ['sld']).filter((s) => s === 'NOT NAMED YET').length, words(run(data()).model, ['sld']).filter((s) => s === 'NOT NAMED YET').length);
});

test('item 141: the closure\'s ID typed here, or its type changed here, on a closure the plan no longer has: kept, not shown; back with it', () => {
  const D = { rec: { d7tn20: { closureId: 'MY-CLO-9' } } };
  const P1 = AK.fromApp(data({ del: true })); PIPE.inject(P1, {}, D); delete P1._B;
  assert.ok(!AK.bridge(P1).ptBy.d7tn20, 'its ID kept: not a closure again');
  const P2 = AK.fromApp(data()); PIPE.inject(P2, {}, D); delete P2._B;
  assert.equal(AK.bridge(P2).ptBy.d7tn20.name, 'MY-CLO-9', 'with the closure back: its ID');
  for (const to of ['dnap', 'closure']) {
    const A = { encType: { d7tn20: { to, name: 'DN-77' } } }, P3 = AK.fromApp(data({ split: true, del: true })); PIPE.inject(P3, A, {}); delete P3._B;
    assert.equal(AK.bridge(P3).ptBy.d7tn20.type, 'meet', to + ': not made one again');
    const P4 = AK.fromApp(data({ split: true })); PIPE.inject(P4, A, {}); delete P4._B;
    assert.equal(AK.bridge(P4).ptBy.d7tn20.type, to, to + ': with the closure back, as changed here');
  }
});

test('item 141: what was added on the page stays: a closure put where cables meet, Add › closure on a cable, Add › ODF; the CEF\'s riser closure', () => {
  /* a closure put where cables meet (its page: Put a closure here): a closure, spliced as any */
  const P0 = AK.fromApp(data({ split: true, del: true })), A = answered(P0); A.encType = { d7tn20: { to: 'closure', name: 'C1', from: 'pole' } };
  const r = PIPE.recompute(P0, { v: 2, A, set: tl }, { stage: 'plan' }), p = r.model.points.find((q) => q.id === 'd7tn20');
  assert.ok(p && p.type === 'closure' && !p.meet && p.name === 'C1', JSON.stringify(p));
  assert.equal(r.issues, run(data({ split: true })).issues, 'as with the plan\'s closure');
  /* Add › closure on a survey cable, Add › ODF (a site of its own): kept */
  const P1 = AK.fromApp(data({ del: true })), A1 = answered(P1), R2 = P1.runs.find((x) => x.fid === 'd7f2');
  const mid = R2.path[1], a = P1.records.find((x) => x.id === mid);
  A1.canvas = { recs: [{ id: 'cc1', element: 'Pole', poleId: 'P-CC1', status: 'Existing', closure: true, closureId: 'C9', boq: { clo: '24C', cloSt: 'New' }, lat: a.lat + 0.0001, lon: a.lon },
    { id: 'cs1', element: 'Site', poleId: 'SITE 1', status: 'New', siteKind: 'Tower', boq: {}, lat: a.lat + 0.002, lon: a.lon, _odf: 'cs1o' }, { id: 'cs1o', element: 'ODF', poleId: 'FDU_001', status: 'New', boq: { odf: '48F' }, lat: a.lat + 0.002, lon: a.lon + 0.0001 }],
  runs: [], ins: [{ fid: 'd7f2', after: mid, id: 'cc1' }] };
  const r1 = PIPE.recompute(P1, { v: 2, A: A1, set: tl }, { stage: 'plan' });
  assert.ok(r1.model.points.some((q) => q.id === 'cc1' && q.type === 'closure'), 'Add › closure');
  assert.ok(r1.model.points.some((q) => q.id === 'cs1'), 'Add › ODF');
  /* the CEF's closure on the riser pole (the plan has none there): stays */
  const d = data({ riser: true }), q = d.records.find((x) => x.id === 'd7tp31'); q.closure = true; q.boq = Object.assign({}, q.boq, { clo: '72C', cloSt: 'New', cloAuto: true }); q.cef = { plan: 'p2', el: '' };
  const r2 = run(d); assert.ok(r2.model.points.some((x) => x.id === 'd7tp31' && x.type === 'closure' && !x.meet));
});

test('item 141: a cable that only leaves the map at a plain pole is as before (an existing FDU, named there); a name given there is kept while cables meet there', () => {
  const d = data({ split: true, del: true }); d.runs = d.runs.filter((x) => x.fid !== 'd7f3');
  const r = run(d), o = r.model.points.find((p) => p.id === 'off:d7tn20');
  assert.ok(o && o.type === 'site' && o.status === 'existing', 'one cable ends there: it leaves the map (an existing FDU), as before');
  assert.ok(!r.model.points.some((p) => p.meet));
  const P = AK.fromApp(data({ split: true, del: true })), A = answered(P); A.off = { d7tn20: { name: 'X', fdu: 'X_FDU' } };
  const r1 = PIPE.recompute(P, { v: 2, A, set: tl }, { stage: 'plan' }); assert.deepEqual(r1.A.off, A.off);
});

/* ---------- decision 5 ---------- */
/* (as tests/splice-s36.test.cjs: RIVERSIDE's CEF closure on TP-0731 and its UG cable, the answers made before it carried over) */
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


test('decision 5: the spares spliced through at a CEF plan\'s closure taken off (kept) and put back: the splice count, the BOQ and the drawings follow', () => {
  const b = before(), P1 = AK.fromApp(cutData()), r1 = PIPE.recompute(P1, cl(b.saved), { stage: 'plan' }), A = cl(r1.A);
  const s = A.spl.d7tp31; assert.equal(s.joins.filter((j) => j.cef).length, 70);
  s.spares = s.joins.filter((j) => j.cef); s.joins = s.joins.filter((j) => !j.cef);
  const r2 = PIPE.recompute(P1, { v: 2, A, set: tl }, { stage: 'plan' });
  assert.deepEqual(r2.boq.splices.find((q) => q.enc === 'd7tp31'), { enc: 'd7tp31', name: 'C1', n: 2 }, 'the BOQ: this work\'s two');
  assert.deepEqual(r2.A.spl.d7tp31.spares.length, 70, 'kept');
  assert.equal(r2.issues, r1.issues); assert.deepEqual(r2.ctx.J.conns.map((c) => c.label), r1.ctx.J.conns.map((c) => c.label));
  assert.deepEqual(rows(r2, 'd7site02'), rows(r1, 'd7site02'), 'the FTP: the same rows (a spare port names no far end)');
  const d1 = words(r1.model, ['detailed']), d2 = words(r2.model, ['detailed']);
  assert.ok(!d1.some((x) => /→ C1 \(NOT SPLICED\)/.test(x)) && d2.some((x) => /→ C1 \(NOT SPLICED\)/.test(x)), 'the detailed drawing: the far ODF\'s ports on them end at C1');
  const s1 = words(r1.model, ['sld']), s2 = words(r2.model, ['sld']); assert.ok(s1.includes('F1-72') && !s2.includes('F1-72'), 'the single line: C1\'s F1-72 gone');
  /* put back */
  const A3 = cl(r2.A); A3.spl.d7tp31.joins = A3.spl.d7tp31.joins.concat(A3.spl.d7tp31.spares); delete A3.spl.d7tp31.spares;
  const r3 = PIPE.recompute(P1, { v: 2, A: A3, set: tl }, { stage: 'plan' });
  assert.deepEqual(r3.boq.splices, r1.boq.splices); assert.deepEqual(words(r3.model, ['detailed']).sort(), d1.slice().sort());
});

/* ---------- item 140: every fiber that runs end to end, site to site, named on every piece ---------- */
/* a made-up chain: SITE EAST (48F ODF) — 72C UG — closure CX-01 — 12C AE — dummy NAP DN-EAST (passed uncut) — 12C AE — closure CX-02 — 72C UG — SITE WEST (48F ODF) */
function chainData() {
  const recs = [], ll = (e) => [13.1, Math.round((121.9 + e / 108600) * 1e7) / 1e7];
  const R = (id, element, poleId, e, x) => { const [lat, lon] = ll(e); recs.push(Object.assign({ id, element, poleId, status: 'Proposed', siteKind: element === 'Site' ? 'Tower' : '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat, lon,
    boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' } }, x || {})); };
  R('x7se', 'Site', 'SITE EAST / XE01', 0); R('x7seo', 'ODF', 'FDU_001', 5, { boq: { odf: '48F', conn: 'UPC' } });
  R('x7p1', 'Pole', 'XP-0001', 30, { closure: true, closureId: 'CX-01', boq: { clo: '72C', cloSt: 'New' } });
  R('x7p2', 'Pole', 'XP-0002', 90); R('x7p3', 'Pole', 'XP-0003', 150, { nap: true, napId: 'DN-EAST', boq: { napType: 'Dummy NAP', napSt: 'New' } });
  R('x7p4', 'Pole', 'XP-0004', 190); R('x7p5', 'Pole', 'XP-0005', 230, { closure: true, closureId: 'CX-02', boq: { clo: '72C', cloSt: 'New' } });
  R('x7sw', 'Site', 'SITE WEST / XW01', 260); R('x7swo', 'ODF', 'FDU_001', 265, { boq: { odf: '48F', conn: 'UPC' } });
  const run = (fid, n, size, p, meth, cid) => ({ fid, n, ex: false, size, cab: 'F' + size, fam: 'Figure 8', notSet: false, fpt: 12, cid, meth, len: 0, path: p, sizes: [12, 24, 48, 72, 96, 144] });
  return { id: 'CHAIN TEST', name: 'CHAIN TEST', site: 'SITE EAST', refNames: [], title: { company: 'DEMO CONTRACTOR', project: 'DEMO CHAIN', planId: 'X7-PLA', site: 'SITE EAST', exchange: '', dwgNo: '', date: '2026-12-01', note: '', sign: [] }, records: recs,
    runs: [run('x7u1', 1, 72, ['x7se', 'x7p1'], 'UG', 'U72-001'), run('x7a1', 2, 12, ['x7p1', 'x7p2', 'x7p3', 'x7p4', 'x7p5'], 'AE', 'A12-001'), run('x7u2', 3, 72, ['x7p5', 'x7sw'], 'UG', 'U72-002')] };
}
/* the connection: 6 fibers (F1-6) SITE WEST to SITE EAST; F1-12 terminated on P1-12 at both ODFs; F7-12 spliced through at both closures (the page's carry-over) */
function chain() {
  const P = AK.fromApp(chainData()), seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const r0 = PIPE.recompute(P, { v: 2, A: Object.assign(AK.freshAnswers(P), { start: 'x7sw', started: true, to: ['x7se'], toDone: true, count: 6, countDone: true }), set: tl }, { stage: 'plan' });
  const KU1 = 'x7u1~x7p1~x7se', KA1 = 'x7a1~x7p1~x7p3', KA2 = 'x7a1~x7p3~x7p5', KU2 = 'x7u2~x7p5~x7sw', A = cl(r0.A);
  A.term = { x7se: { mode: 'free', map: seq(1, 12).map((f) => ({ k: KU1, f, p: f })) }, x7sw: { mode: 'free', map: seq(1, 12).map((f) => ({ k: KU2, f, p: f })) } };
  A.spl = { x7p1: { joins: seq(1, 12).map((f) => ({ a: { k: KU1, f }, b: { k: KA1, f }, st: 'planned', cef: f > 6 ? 1 : undefined })), cut: [] },
    x7p5: { joins: seq(1, 12).map((f) => ({ a: { k: KA2, f }, b: { k: KU2, f }, st: 'planned', cef: f > 6 ? 1 : undefined })), cut: [] } };
  return PIPE.recompute(P, { v: 2, A, set: tl }, { stage: 'plan' });
}

test('item 140: the fibers that run end to end (spliced straight through, past the dummy NAP uncut, terminated at both ODFs) are named on every piece: F1-12, not F1-6', () => {
  const r = chain(), off = Object.assign({}, r.model, { noE2e: true });
  assert.equal(r.issues, 0); assert.deepEqual(r.ctx.J.conns.map((c) => c.pieces.map((p) => SP.fmtRanges(p.list, 'F'))), [['F1-6', 'F1-6', 'F1-6', 'F1-6']], 'the connection: its own 6 fibers');
  const s1 = words(r.model, ['sld']), s0 = words(off, ['sld']);
  assert.deepEqual(s1.filter((x) => /^F\d/.test(x)), ['F1-12', 'F1-12', 'F1-12', 'F1-12', 'F1-12', 'F1-12'], 'the single line: F1-12 at both closures and on both sides of the dummy NAP');
  assert.deepEqual(s0.filter((x) => /^F\d/.test(x)), ['F1-6,', 'F7-12', 'F1-12', 'F1-6', 'F1-6', 'F1-12', 'F1-6,', 'F7-12'], 'before: the dummy NAP\'s sides F1-6, the closures F1-6, F7-12');
  assert.ok(s1.includes('P1-12 → SITE WEST P1-12') && s1.includes('P1-12 → SITE EAST P1-12'), 'the ODF line: P1-12');
  assert.ok(s0.includes('P1-6 → SITE WEST P1-6') && !s0.includes('P1-12 → SITE WEST P1-12'), 'before: P1-6');
  assert.ok(s1.includes('SITE WEST P1-6') && s1.includes('SITE EAST P1-6'), 'the CONNECTIONS table: still the connection\'s own P1-6');
  assert.ok(s1.includes('Terminated Ports: P1-12') && s1.includes('     F1-12 (U72-001-L1)'), 'the terminated ports and fibers: as before');
  const d1 = words(r.model, ['detailed']), d0 = words(off, ['detailed']);
  for (const p of [1, 6, 7, 12]) assert.ok(d1.includes('P' + p + ' → SITE WEST P' + p) && d1.includes('P' + p + ' → SITE EAST P' + p), 'the detailed drawing: P' + p + ' named to the far site');
  assert.ok(!d0.includes('P7 → SITE WEST P7') && d0.includes('P6 → SITE WEST P6'), 'before: P7-12 not named');
  assert.ok(d1.includes('P13-48 UNTERMINATED') && d1.includes('NO SPLICES · PASS-THROUGH'), 'the rest as before');
  const ftp = (m) => SP.ftp(SP.assign(m));
  assert.deepEqual(ftp(r.model), ftp(off), 'the FTP: the same (P7-12 SPARE: the connection\'s own fibers stay told apart)');
  assert.deepEqual(r.ftp.filter((x) => x.at === 'x7se' && x.port <= 7).map((x) => [x.port, x.far, x.state]), [[1, 'SITE WEST P1', 'PLANNED'], [2, 'SITE WEST P2', 'PLANNED'], [3, 'SITE WEST P3', 'PLANNED'], [4, 'SITE WEST P4', 'PLANNED'], [5, 'SITE WEST P5', 'PLANNED'], [6, 'SITE WEST P6', 'PLANNED'], [7, '', 'SPARE']]);
});

test('item 140: a fiber that stops on the way (not spliced at a closure) is not named end to end; nor one terminated at one ODF only', () => {
  const r = chain(), A = cl(r.A), P = AK.fromApp(chainData());
  A.spl.x7p5.joins = A.spl.x7p5.joins.filter((j) => j.a.f < 10); A.term.x7sw.map = A.term.x7sw.map.filter((e) => e.f !== 8);
  const r2 = PIPE.recompute(P, { v: 2, A, set: tl }, { stage: 'plan' }), s = words(r2.model, ['sld']), d = words(r2.model, ['detailed']);
  assert.ok(s.includes('P1-7, P9 → SITE WEST P1-7, P9') && s.includes('P1-7, P9 → SITE EAST P1-7, P9'), 'the ODF lines: P1-7 and P9 only: ' + s.filter((x) => /→/.test(x)).join(' | '));
  assert.ok(d.includes('P9 → SITE WEST P9') && !d.includes('P8 → SITE WEST P8') && !d.includes('P10 → SITE WEST P10'), 'the detailed drawing: P8 (no port at the far end) and P10-12 (not spliced at CX-02) not named');
});

/* ---------- item 139: the ODF's fibers taken off their ports (unterminated) and put on others: what follows them ---------- */
test('item 139: F7-12 unterminated at one ODF (A.term map): the terminated ports and fibers, the FTP, the end-to-end words follow; put on P25-30 instead: the same', () => {
  const r = chain(), P = AK.fromApp(chainData()), A = cl(r.A);
  A.term.x7se.map = A.term.x7se.map.filter((e) => e.f <= 6);
  const r2 = PIPE.recompute(P, { v: 2, A, set: tl }, { stage: 'plan' }), s2 = words(r2.model, ['sld']);
  assert.equal(r2.issues, 0); assert.deepEqual(r2.ctx.J.conns.map((c) => c.label), r.ctx.J.conns.map((c) => c.label), 'the connection as it was');
  assert.ok(s2.includes('Terminated Ports: P1-6') && s2.includes('     F1-6 (U72-001-L1)'), 'the single line: P1-6 and F1-6 terminated at SITE EAST');
  assert.ok(s2.includes('P1-6 → SITE WEST P1-6') && s2.includes('P1-6 → SITE EAST P1-6'), 'the ODF lines: only P1-6 reach the far site now');
  assert.deepEqual(r2.ftp.filter((x) => x.at === 'x7se' && x.port >= 6 && x.port <= 8).map((x) => [x.port, x.state]), [[6, 'PLANNED'], [7, 'UNTERMINATED'], [8, 'UNTERMINATED']], 'the FTP: P7-12 unterminated');
  assert.deepEqual(r2.boq.terminations, r.boq.terminations, 'the BOQ: the connection\'s terminations as they were');
  const A3 = cl(A); A3.term.x7se.map = A3.term.x7se.map.concat([7, 8, 9, 10, 11, 12].map((f) => ({ k: 'x7u1~x7p1~x7se', f, p: f + 18 })));
  const r3 = PIPE.recompute(P, { v: 2, A: A3, set: tl }, { stage: 'plan' }), s3 = words(r3.model, ['sld']), d3 = words(r3.model, ['detailed']);
  assert.ok(s3.includes('Terminated Ports: P1-6, P25-30') && s3.includes('P1-6, P25-30 → SITE WEST P1-12'), 'F7-12 on P25-30: terminated there, and they still reach SITE WEST: ' + s3.filter((x) => /→|Terminated Ports/.test(x)).join(' | '));
  assert.ok(d3.includes('P25 → SITE WEST P7'), 'the detailed drawing: P25 → SITE WEST P7');
  assert.ok(d3.includes('P7 → SITE EAST P25') || words(r3.model, ['detailed']).some((x) => x === 'P7 → SITE EAST P25'), 'and the other way');
  /* a connection's fibers taken off at SITE EAST: the BOQ's terminations there follow */
  const A4 = cl(A); A4.term.x7se.map = [];
  const r4 = PIPE.recompute(P, { v: 2, A: A4, set: tl }, { stage: 'plan' }), t = (rr) => (rr.boq.terminations.find((x) => x.at === 'x7se') || { n: 0 }).n;
  assert.ok(t(r4) < t(r), 'the BOQ: fewer terminations at SITE EAST (' + t(r) + ' → ' + t(r4) + ')');
});
