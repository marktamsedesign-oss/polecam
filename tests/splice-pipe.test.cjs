/* (beta 7.33) The splicing details' pipeline, headless (modules/splice/pipe.js: SplicePipe), on a made-up project (tests/splice-fixture.cjs):
   - it loads with no page (no document): the engine (splice.js), the Ask core (ask.js), then the pipe, as the app's own window loads them;
   - recompute(project, saved, opts): nothing answered: the questions still to answer (issues = left + fix); answered: nothing left, the
     A3 set (single line, then the detailed drawing's sheets), no fiber lines crossing on the detailed drawing, the BOQ (closures by size and
     state, the dummy NAP, the ODFs, splices per closure, terminations per ODF / dummy NAP) and the FTP's rows (a port each, where it goes);
   - what the app keeps: v2 ({ v: 2, A, D, E, title, set }) and a v1 ({ A, tube }) upgraded give the same; the page's own answers (joins,
     cable IDs, pigtails, canvas, cables added by hand) kept, the project given never changed;
   - cable names: one continuous cable one leg (L1) end to end, a RUN's own ID (its old -L2 left to the joins), an existing one's leg kept;
   - the app's piece keys (fid~a~b) and a made-up project's (fid.2); an export's lock (A locked, the same drawing after it);
   - renames the app could not write (D.rec) on the drawing; the FTP as CSV;
   - (beta 7.57, E7) "Fiber order: by number" kept with the work (set.lanesOff): the One PDF's recompute draws the page's detailed drawing.
   Run: node --test tests/splice-pipe.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;
const clone = (o) => JSON.parse(JSON.stringify(o));
/** The sheets as text, the engine's group numbers (a counter of its own) left out. */
const sheetsTxt = (m) => JSON.stringify(SP.build(m, ['sld', 'detailed']).sheets).replace(/"g":"g\d+"/g, '"g"');

/** The made-up project answered as a user would: the small cell to PINEWOOD, 2 fibers, the live ports and the buffers in use. */
function answered(P, more) {
  const A = AK.freshAnswers(P);
  Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
  return A;
}
const proj = (d) => AK.fromApp(d || F.hostData());

test('loads headless (no document) after splice.js and ask.js: SplicePipe and UIjoinCore, a CommonJS module too', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.equal(globalThis.SplicePipe, PIPE);
  assert.match(PIPE.version, /^pipe-/);
  for (const k of ['recompute', 'lock', 'open', 'compute', 'lockOf', 'fidOfKey', 'ftpCsv', 'boqOut', 'inject']) assert.equal(typeof PIPE[k], 'function', k);
  assert.equal(typeof globalThis.UIjoinCore.derive, 'function');
  assert.equal(AK.version, 'ask-4'); assert.equal(SP.version, 'splice-7.33');
});

test('nothing answered: the questions still to answer, nothing to fix; the points the project gives', () => {
  const r = PIPE.recompute(proj(), null, { stage: 'plan' });
  assert.ok(r.left > 0, 'questions left'); assert.equal(r.fix, 0); assert.equal(r.issues, r.left + r.fix);
  assert.equal(r.A.start, 'd7pp20', 'the work starts at the small cell');
  assert.deepEqual(r.model.points.map((p) => `${p.type} ${p.name}`), ['site PINEWOOD EXCHANGE', 'site RIVERSIDE EXCHANGE', 'closure CL-0712', 'closure CL-0720', 'closure CL-0820', 'dnap SC-PINEWOOD-01']);
  const mt = Object.fromEntries(r.model.points.filter((p) => p.mount).map((p) => [p.name, `${p.mount.kind}: ${p.mount.id}`]));
  assert.deepEqual(mt, { 'CL-0712': 'POLE: TP-0712', 'CL-0720': 'POLE: TP-0720', 'CL-0820': 'POLE: TP-0820', 'SC-PINEWOOD-01': 'POLE: PP-0020' }, 'each enclosure on its record\'s pole');
});

test('answered: nothing left; the A3 set; no fiber lines crossing; the BOQ and the FTP', () => {
  const P = proj(), r = PIPE.recompute(P, { v: 2, A: answered(P), set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.equal(r.issues, 0, 'nothing left to answer or fix');
  const b = SP.build(r.model, ['sld', 'detailed']);
  assert.equal(b.sheets[0].label, 'Single line'); assert.ok(b.sheets.length >= 2, 'the single line, then the detailed drawing');
  assert.ok(!b.sheets.some((s) => /FTP/.test(s.label || '')), 'the FTP is not in the A3 set (its own export)');
  const det = SP.build(Object.assign({}, r.model, { grid: false }), ['detailed']).sheets[0];
  assert.deepEqual(PIPE.crossings(det.prims), [], 'no fiber lines crossing');
  assert.deepEqual(r.boq.closures.map((c) => `${c.n} x ${c.size} ${c.st}`).sort(), ['1 x 24C New', '1 x 72C Existing', '1 x 72C New']);
  assert.equal(r.boq.dnaps, 1);
  assert.deepEqual(r.boq.odfs.map((o) => `${o.name} ${o.size} ${o.st}`), ['PINEWOOD EXCHANGE 72 Existing', 'RIVERSIDE EXCHANGE 72 Existing']);
  assert.deepEqual(r.boq.splices.map((s) => `${s.name} ${s.n}`), ['CL-0720 2', 'SC-PINEWOOD-01 2'], 'the 2 fibers spliced at the tap closure (the main passes CL-0820 uncut); the dummy NAP\'s 2 pigtails, as its page counts them');
  assert.deepEqual(r.boq.terminations.map((t) => `${t.name} ${t.n}`), ['PINEWOOD EXCHANGE 2', 'SC-PINEWOOD-01 2']);
  assert.equal(r.boq.patchCords, 0);
  const mine = r.ftp.filter((x) => x.far && (/SC-PINEWOOD/.test(x.far) || x.site === 'SC-PINEWOOD-01'));
  assert.equal(r.ftp.filter((x) => x.site === 'SC-PINEWOOD-01').length, 2, 'the dummy NAP\'s ports are its pigtails only (as used: P1-2), not its 24');
  assert.deepEqual(mine.map((x) => `${x.fdu} P${x.port} F${x.fiber} ${x.cable} -> ${x.far} ${x.state}`), [
    'DMO701_FDU_001 P13 F13 72E-0701 -> SC-PINEWOOD-01 P1 PLANNED', 'DMO701_FDU_001 P14 F14 72E-0701 -> SC-PINEWOOD-01 P2 PLANNED',
    'SCPINEWOOD01_DNAP P1 F1 TBF -> PINEWOOD EXCH. P13 PLANNED', 'SCPINEWOOD01_DNAP P2 F2 TBF -> PINEWOOD EXCH. P14 PLANNED']);
  for (const x of r.ftp) for (const k of ['port', 'fdu', 'fiber', 'cable', 'far', 'state', 'otdr', 'opm', 'date']) assert.ok(k in x, k);
  const csv = PIPE.ftpCsv(r.ftp).trim().split('\r\n');
  assert.equal(csv.length, r.ftp.length + 1); assert.equal(csv[0], 'Site,ODF (FDU ID),Port,Fiber,Cable ID / leg,"Goes to (site, port)",State,OTDR,OPM,Date,Reserved for (site),Site ID / PLA ID,Project,Reserve date,Break at (m),Remarks,"Cable (size, AE / UG)"', '(stage 35, items 116, 125) the reserve and broken details at the end: older readers keep their columns');
});

/** The text on a set of sheets. */
const words = (m, views) => SP.build(m, views || ['sld', 'detailed']).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));

test('a dummy NAP\'s pigtails (Beta 7.33): CAPACITY · ODF PORTS P1-Pn · SPLICES as the page counts; its ports only its pigtails; the spare ones SPARE', () => {
  const P = proj(), E = PIPE.enc;
  for (const [pig, used] of [[null, 2], [8, 2], [2, 2]]) {
    const A = answered(P, pig == null ? {} : { pig: { d7pp20: pig } }), r = PIPE.recompute(P, { v: 2, A, set: { tube: 'lowest' } }, { stage: 'plan' }), n = pig == null ? used : pig;
    const K = { A: r.A, ctx: r.ctx }, pt = r.model.points.find((p) => p.id === 'd7pp20');
    assert.equal(E.pigN(K, 'd7pp20'), n, 'the page\'s pigtails'); assert.equal(pt.pig, n, 'the model\'s (the One PDF\'s) pigtails are the page\'s');
    assert.equal(pt.splN, E.count(K, 'd7pp20'), 'its splices as the page counts them');
    const T = words(r.model), lab = `CAPACITY: ${n} · ODF PORTS: P1-P${n} · SPLICES: ${E.count(K, 'd7pp20')}`;
    assert.equal(T.filter((t) => t === lab).length, 2, `${lab}: on the single line and the detailed drawing`);
    assert.ok(!T.some((t) => /PIGTAILS\)|P1-24|SPLICING ONLY/.test(t)), 'no 24 ports, no SPLICING ONLY');
    assert.ok(!T.some((t) => new RegExp('^P' + (n + 1) + '\\b').test(t)), 'no port past its pigtails');
    const sp = n > used ? SP.fmtRanges(Array.from({ length: n - used }, (_, i) => used + 1 + i), 'P') + ' SPARE' : null;
    if (sp) assert.equal(T.filter((t) => t === sp).length, 2, `${sp}: its unused pigtails, on both drawings`); else assert.ok(!T.some((t) => /^P\d+(-\d+)? SPARE$/.test(t)), 'no spare pigtail');
    const ftp = r.ftp.filter((x) => x.at === 'd7pp20');
    assert.deepEqual(ftp.map((x) => x.port), Array.from({ length: n }, (_, i) => i + 1), 'the FTP: a row per pigtail');
    assert.equal(ftp.filter((x) => x.state === 'SPARE').length, n - used, 'the FTP: the unused ones SPARE');
    assert.equal(r.boq.terminations.find((t) => t.at === 'd7pp20').n, n, 'the BOQ: its pigtails terminated');
    assert.equal(r.boq.splices.find((t) => t.enc === 'd7pp20').n, E.count(K, 'd7pp20'), 'the BOQ: its splices as the page counts them');
  }
  /* one no fiber ends on, no pigtails: a splice point, its title DUMMY NAP (Beta 7.33, the owner: "just remove splicing only") */
  const r0 = PIPE.recompute(P, { v: 2, A: answered(P, { pig: { d7pp20: 0 } }), set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.ok(!words(r0.model).some((t) => /SPLICING ONLY/.test(t)), 'no SPLICING ONLY');
  const m1 = clone(r0.model); m1.points.find((p) => p.id === 'd7pp20').pig = 0; m1.links = []; m1.spares = [];
  const T1 = words(m1, ['sld']);
  assert.ok(T1.includes('DUMMY NAP') && !T1.some((t) => /SPLICING ONLY|ODF PORTS/.test(t)), 'a dummy NAP as a closure: DUMMY NAP');
});

test('what the app keeps: v2 and a v1 upgraded give the same drawing; the page\'s own answers kept; the project given never changed', () => {
  const d = F.hostData(), P = proj(d), mine = () => JSON.stringify({ r: P.records, u: P.runs, b: P._base || null }), before = mine(), A = answered(P);
  const v1 = PIPE.recompute(proj(d), { A: clone(A), tube: 'lowest' }, { stage: 'plan' }), v2 = PIPE.recompute(P, { v: 2, A: clone(A), D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.equal(sheetsTxt(v1.model), sheetsTxt(v2.model), 'the same sheets');
  const A2 = answered(P, { pig: { d7pp20: 4 }, cid: { d7f2: '24N-0001' }, texts: [{ id: 't1', s: 'MADE-UP NOTE', x: 10, y: 10 }],
    xcab: [{ id: 'x1', at: 'd7tn20', size: 12, len: 300, used: '1-4' }], canvas: { recs: [{ id: 'cv1', element: 'Pole', poleId: 'PP-9001', status: 'Proposed', closure: true, closureId: 'CL-9001', boq: { clo: '24C', cloSt: 'New' }, lat: 12.41, lon: 122.31 }], runs: [] } });
  const r = PIPE.recompute(P, { v: 2, A: A2, set: { tube: 'lowest' } }, { stage: 'plan' });
  for (const k of ['pig', 'cid', 'texts', 'xcab', 'canvas']) assert.deepEqual(r.A[k], A2[k], k);
  assert.equal(mine(), before, 'the project given unchanged (its records and cables)');
  assert.ok(r.model.points.some((p) => p.id === 'cv1' && p.loose), 'a point placed on the canvas, no cable yet');
  assert.ok(r.model.cables.some((c) => c.fid === 'x1' && c.status === 'existing'), 'an existing cable added by hand');
  assert.equal(r.model.points.find((p) => p.id === 'd7pp20').pig, 4, 'the dummy NAP\'s pigtails');
});

test('cable names: L1 end to end; a RUN\'s own ID (its old -L leg left to the joins); an existing cable\'s leg kept', () => {
  const nameOf = (r, fid) => [...new Set(r.model.cables.filter((c) => c.fid === fid).map((c) => c.name))];
  let P = proj(), r = PIPE.recompute(P, { v: 2, A: answered(P, { cid: { d7f2: '24n-0001' } }) }, {});
  assert.deepEqual(nameOf(r, 'd7f2'), ['24N-0001-L1'], 'one continuous cable: one leg, through CL-0820');
  assert.deepEqual(nameOf(r, 'd7f1'), ['72E-0701'], 'the existing cable as recorded');
  const d = F.hostData(); d.runs[1].cid = '24N-0002-L3'; d.runs[0].cid = '72E-0701-L2'; P = proj(d); r = PIPE.recompute(P, { v: 2, A: answered(P) }, {});
  assert.deepEqual(nameOf(r, 'd7f2'), ['24N-0002-L1']); assert.deepEqual(nameOf(r, 'd7f1'), ['72E-0701-L2']);
  r = PIPE.recompute(P, { v: 2, A: answered(P, { cid: { d7f2: '24N-0003' }, cleg: { d7f1: '4' } }) }, {});
  assert.deepEqual(nameOf(r, 'd7f2'), ['24N-0003-L1'], 'typed on the page: first'); assert.deepEqual(nameOf(r, 'd7f1'), ['72E-0701-L4']);
});

test('piece keys: the app\'s (fid~a~b) and a made-up project\'s (fid.2)', () => {
  assert.equal(PIPE.fidOfKey('d7f2~d7pp20~d7tn20'), 'd7f2'); assert.equal(PIPE.fidOfKey('d7f2~a~b~2'), 'd7f2');
  assert.equal(PIPE.fidOfKey('f102.2'), 'f102'); assert.equal(PIPE.fidOfKey('L3-abc'), 'L3-abc');
  const r = PIPE.recompute(proj(), null, {});
  assert.ok(r.ctx.B.pieces.every((p) => PIPE.fidOfKey(p.key) === p.fid));
});

test('an export\'s lock: A locked, each leg\'s fibers fixed; the same drawing after it', () => {
  const P = proj(), A = answered(P), r0 = PIPE.recompute(P, { v: 2, A }, {}), r = PIPE.recompute(P, { v: 2, A }, { lock: true });
  assert.equal(A.locked, false, 'the answers given unchanged'); assert.equal(r.A.locked, true); assert.ok(r.locked > 0, 'fibers locked');
  assert.ok(Object.values(r.A.legs).some((l) => l.fix && Object.keys(l.fix).length), 'a leg\'s fibers fixed');
  assert.equal(sheetsTxt(r.model), sheetsTxt(r0.model));
  assert.equal(PIPE.recompute(P, { v: 2, A: r.A }, { lock: true }).locked, 0, 'locked once');
});

test('the app\'s calls: saved2 without v ({ A, D, E, title, set }), opts.app; lock(result) as the One PDF locks', () => {
  const P = proj(), A = answered(P), E = { sld: { 'sym:d7tp20': { dx: 4 } }, det: {} };
  const r = PIPE.recompute(P, { A, D: { rec: { d7tn20: { closureId: 'CL-0821' } } }, E, title: { note: 'MADE UP' }, set: { tube: 'fresh', detOne: true } }, { stage: 'built', app: true });
  assert.equal(r.set.stage, 'built'); assert.equal(r.set.tube, 'fresh'); assert.equal(r.set.detOne, true, 'read as v2: its set');
  assert.deepEqual(r.E.sld, E.sld, 'its edits'); assert.equal(r.title.note, 'MADE UP'); assert.ok(r.model.points.some((p) => p.name === 'CL-0821'), 'its D');
  const v1 = PIPE.recompute(P, { A, D: {}, E: {}, title: {}, set: { tube: 'lowest' } }, { stage: 'plan', app: true }); // (the app's v1 copy as it hands it)
  assert.equal(v1.issues, 0); assert.equal(typeof PIPE.version, 'string');
  const L = PIPE.lock(r); assert.notEqual(L.A, r.A, 'a copy'); assert.equal(L.A.locked, true); assert.ok(L.add > 0); assert.equal(r.A.locked, false, 'the result unchanged');
  const r2 = PIPE.recompute(P, { A: L.A, set: { tube: 'fresh' } }, { app: true }), L2 = PIPE.lock(r2);
  assert.equal(L2.add, 0); assert.equal(L2.A, r2.A, 'nothing more to lock: the same answers');
  assert.deepEqual(PIPE.lock(null), { A: null, add: 0 });
});

test('renames the app could not write (D.rec) show on the drawing; D checked', () => {
  const P = proj(), r = PIPE.recompute(P, { v: 2, A: answered(P), D: { rec: { d7tn20: { closureId: 'CL-0821', bad: 'x' }, d7odf01: { poleId: 'FDU_009' }, zz: 5 }, odf: { d7odf01: 96 } } }, {});
  assert.deepEqual(r.D.rec, { d7tn20: { closureId: 'CL-0821' }, d7odf01: { poleId: 'FDU_009' } });
  assert.ok(r.model.points.some((p) => p.name === 'CL-0821'));
  assert.equal(r.model.points.find((p) => p.id === 'd7site01').fdu, 'DMO701_FDU_009');
  assert.equal(r.boq.odfs.find((o) => o.id === 'd7site01').size, 96, 'a size the page knew (D.odf)');
});

test('"Fiber order: by number" is kept with the work (beta 7.57, E7): set.lanesOff, read by open and compute; a recompute (the One PDF) draws the page\'s detailed drawing', () => {
  const P = proj(), A = answered(P, { to: ['d7site01', 'd7site02'], count: 3 }), det = (m) => JSON.stringify(SP.build(m, ['detailed']).sheets).replace(/"g":"g\d+"/g, '"g"');
  const sv = (more) => ({ v: 2, A: clone(A), D: {}, E: { sld: {}, det: {} }, title: {}, set: Object.assign({ tube: 'lowest', ek: 2 }, more) });
  const off = PIPE.recompute(proj(), sv({ lanesOff: true }), { stage: 'plan', app: true }), on = PIPE.recompute(proj(), sv(), { stage: 'plan', app: true });
  assert.equal(off.set.lanesOff, true, 'kept in the settings'); assert.equal(off.model.noLanes, true); assert.equal(on.set.lanesOff, undefined); assert.ok(!on.model.noLanes);
  assert.notEqual(det(off.model), det(on.model), 'by number is another drawing than fewer crossings');
  const st = PIPE.open(proj(), sv({ lanesOff: true }), { stage: 'plan' }), page = PIPE.compute(st.P, st.A, st.D, st.set, { E: st.E, title: st.title }); // (the page's way: open, then compute)
  assert.equal(det(page.model), det(off.model), 'the page\'s detailed drawing and the One PDF\'s: the same');
});
