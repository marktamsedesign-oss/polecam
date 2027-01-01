/* (stage 35) The splicing details' pipeline, headless (modules/splice/pipe.js), on a made-up project (tests/splice-fixture.cjs: every name, ID,
   place and number is made up). Run: node --test tests/splice-s35.test.cjs
   - Item 126: an ODF placed on the page (A.canvas) takes the size picked on its page (D.odf), with or without a cable (it stayed 48, or 12
     with no cable).
   - Item 116: a reserve port's site, site ID / PLA ID, project and reserve date, a broken port's break and remarks, on its FTP row: the rows,
     the CSV (new columns at the end) and the FTP sheets (a NOTES column when a row has one).
   - Item 125: a cable's AE (aerial) or UG (underground), as the app sends it (meth) or as set on its page (A.cmeth, when the app does not
     know): after FOC on the single line (EXISTING 72 FOC UG, 24C FOC AE), on the detailed drawing's cable ID line (72E-0701 · UG), in the FTP (its
     cable cell and the CSV's last column); AE/UG for both; nothing when not known; words typed over a cable's words stay as typed.
   - The tester's check after item 125 (engine [E64] to [E66]), on a made-up model of two exchanges, a closure with a dummy NAP and
     bypasses: the compact detailed drawing has a cable's AE or UG on its ID's line (TBF · AE), as wide as without; where no spacing clears
     every meeting of words and lines it takes the one with the fewest, no longer the widest tried (far wider, more meetings); the sheets'
     edges laid by the app are moved off its lines of words too (a line an edge runs through prints past its sheet's frame), none left
     past every sheet that prints. model.noFewest, model.noWordDodge: as before. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

/** The made-up project answered: the small cell to PINEWOOD, 2 fibers, the live ports and the buffers in use. */
function answered(P, more) {
  const A = AK.freshAnswers(P);
  Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
  return A;
}
const proj = () => AK.fromApp(F.hostData());
const at = (r, e, n) => { r.lat = +(12.4 + n / 111320).toFixed(6); r.lon = +(122.3 + e / 108730).toFixed(6); return r; };
/** A site placed on the page (Add › ODF): its Site record and its ODF record (48 ports), as the page makes them; with a cable to d7tp12 when asked. */
const canvas = (cable) => ({ recs: [at({ id: 'cs1', element: 'Site', poleId: 'SITE 1', status: 'New', siteKind: 'Tower', boq: {}, _odf: 'cs1o' }, 0, 0), at({ id: 'cs1o', element: 'ODF', poleId: 'FDU_001', status: 'New', boq: { odf: '48F' } }, 12, -18)],
  runs: cable ? [{ fid: 'cv1', n: 50, size: 12, ex: false, path: ['cs1', 'd7tp12'], len: 300 }] : [], ins: [] });

test('item 126: an ODF placed on the page takes the size picked on its page (D.odf), with or without a cable', () => {
  const P = proj();
  for (const cable of [false, true]) {
    const A = answered(P, { canvas: canvas(cable) });
    for (const [D, n] of [[{}, 48], [{ odf: { cs1o: 24 } }, 24], [{ odf: { cs1o: 144 } }, 144]]) {
      const r = PIPE.recompute(P, { v: 2, A, D, set: { tube: 'lowest' } }, { stage: 'plan' });
      assert.equal(r.ctx.B.ptBy.cs1.ports, n, `its ports (${cable ? 'a cable' : 'no cable'}, ${JSON.stringify(D)})`);
      const f = (r.ctx.plan.fdus || []).find((x) => x.id === 'cs1'); assert.ok(f, 'on the drawing');
      assert.equal(f.cap, n, `its capacity, as its page and the drawing show it (${cable ? 'a cable' : 'no cable: not 12'})`);
    }
  }
});

test('item 116: a reserve port\'s site, site ID, project and reserve date, a broken port\'s break and remarks, on its FTP row, the CSV (at the end) and the FTP sheets (NOTES)', () => {
  const P = proj(), R = { site: 'Sample Site', siteId: 'PLA-0000', project: 'Sample Project', date: '2026-12-08' };
  const A = answered(P, { term: { d7site01: { pst: { 40: 'reserve', 41: 'reserve', 45: 'broken', 46: 'reserve' }, pn: { 40: R, 41: R, 45: { m: 1250, rem: 'Cut near pole 12' }, 46: { site: 'Old Site', proj: 'Old Project' } } } } });
  const r = PIPE.recompute(P, { v: 2, A, set: { tube: 'lowest' } }, { stage: 'plan' });
  const row = (q) => r.ftp.find((x) => x.at === 'd7site01' && x.port === q);
  const pick = (x) => [x.state, x.resSite, x.resSiteId, x.resProject, x.resDate, x.breakM, x.breakRem];
  assert.deepEqual(pick(row(40)), ['RESERVE', 'SAMPLE SITE', 'PLA-0000', 'SAMPLE PROJECT', '2026-12-08', '', '']);
  assert.deepEqual(pick(row(45)), ['BROKEN', '', '', '', '', '1250', 'CUT NEAR POLE 12']);
  assert.deepEqual(pick(row(46)), ['RESERVE', 'OLD SITE', '', 'OLD PROJECT', '', '', ''], 'an older note: its project read');
  const other = r.ftp.find((x) => !/RESERVE|BROKEN/.test(x.state)); assert.ok(other);
  assert.deepEqual(pick(other).slice(1), ['', '', '', '', '', ''], 'another port: none');
  for (const x of r.ftp) for (const k of ['resSite', 'resSiteId', 'resProject', 'resDate', 'breakM', 'breakRem']) assert.ok(k in x, k);
  // the CSV: the older ten columns as they were, the details after them
  const csv = PIPE.ftpCsv(r.ftp).trim().split('\r\n');
  assert.equal(csv[0], 'Site,ODF (FDU ID),Port,Fiber,Cable ID / leg,"Goes to (site, port)",State,OTDR,OPM,Date,Reserved for (site),Site ID / PLA ID,Project,Reserve date,Break at (m),Remarks,"Cable (size, AE / UG)"');
  const line = (q) => csv.find((l) => l.split(',')[1] === 'DMO701_FDU_001' && l.split(',')[2] === 'P' + q).split(',');
  assert.deepEqual(line(40).slice(6, 16), ['RESERVE', '', '', '', 'SAMPLE SITE', 'PLA-0000', 'SAMPLE PROJECT', '2026-12-08', '', '']);
  assert.deepEqual(line(45).slice(6, 16), ['BROKEN', '', '', '', '', '', '', '', '1250', 'CUT NEAR POLE 12']);
  assert.ok(csv.every((l) => l.split(',').length >= 17), 'every row its 17 columns');
  // the FTP sheets: a NOTES column, each row's details in it; the PORT NOTES on the detailed drawing as they were
  const sh = SP.build(r.model, ['ftp']).sheets, T = sh.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
  assert.ok(T.includes('NOTES (RESERVE / BREAK)'), 'its heading');
  assert.ok(T.includes('SAMPLE SITE (PLA-0000) / SAMPLE PROJECT · RESERVED') && T.includes('2026-12-08'), 'a reserve port\'s, on two lines: ' + T.filter((t) => /SAMPLE|2026/.test(t)).join(' | '));
  assert.ok(T.includes('BREAK AT 1,250 m · CUT NEAR POLE 12'));
  assert.ok(T.includes('OLD SITE / OLD PROJECT'));
  const det = SP.build(r.model, ['detailed']).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
  /* ((beta 7.57, E22) each note wrapped to its box's width: its lines read together, each one a note's start (P…) or the rest of the one before) */
  const pnJoin = (L) => L.reduce((o, t) => { if (o.length && !/^(PORT NOTES|P\d)/.test(t)) o[o.length - 1] += ' ' + t; else o.push(t); return o; }, []);
  const pnL = pnJoin(SP.build(r.model, ['detailed']).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx' && /:pn$/.test(p.part || '')).map((p) => String(p.s))));
  assert.ok(det.includes('PORT NOTES') && pnL.includes('P40-41 RESERVED 2026-12-08: SAMPLE SITE (PLA-0000) / SAMPLE PROJECT'), 'the PORT NOTES kept: ' + pnL.join(' | '));
  // no details: no NOTES column (the sheets as before)
  const r0 = PIPE.recompute(P, { v: 2, A: answered(P), set: { tube: 'lowest' } }, { stage: 'plan' });
  assert.ok(!SP.build(r0.model, ['ftp']).sheets.some((s) => s.prims.some((p) => p.s === 'NOTES (RESERVE / BREAK)')));
});

/** The words of a set of sheets. */
const words = (m, views) => SP.build(m, views).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));

test('item 125: AE or UG after FOC on the single line, the detailed drawing and the FTP; AE/UG for both; none when not known; set on its page when the app does not know; typed words kept', () => {
  const run = (meth, more) => { const d = F.hostData(); d.runs.forEach((R) => { if (meth[R.fid] !== undefined) R.meth = meth[R.fid]; }); const P = AK.fromApp(d); return PIPE.recompute(P, Object.assign({ v: 2, A: answered(P, more && more.A), set: { tube: 'lowest' } }, more && more.E ? { E: more.E } : {}), { stage: 'plan' }); };
  // the app's: the existing cable UG, the new one AE
  let r = run({ d7f1: 'UG', d7f2: 'AE' }), S1 = words(r.model, ['sld']), D1 = words(r.model, ['detailed']);
  assert.ok(S1.includes('EXISTING 72 FOC UG') && S1.includes('24C FOC AE'), 'the single line: ' + S1.filter((t) => /FOC/.test(t)).join(' | '));
  /* (the detailed drawing, compact: on the cable's ID's line, [E64]) */
  assert.ok(D1.includes('72E-0701 · UG') && D1.includes('72C EXISTING') && D1.some((t) => / · AE$/.test(t)) && !D1.some((t) => /C (NEW|EXISTING) (AE|UG)/.test(t)), 'the detailed drawing: ' + D1.filter((t) => / · (AE|UG)$|C (NEW|EXISTING)/.test(t)).slice(0, 6).join(' | '));
  const row = r.ftp.find((x) => x.cable === '72E-0701'); assert.equal(row.cableType, '72C FOC UG');
  assert.ok(PIPE.ftpCsv(r.ftp).split('\r\n')[1].endsWith(',72C FOC UG'), 'the CSV\'s last column');
  assert.ok(words(r.model, ['ftp']).includes('72E-0701 · 72C FOC UG'), 'the FTP sheet\'s cable cell');
  // both on its way
  r = run({ d7f1: 'AE/UG' }); assert.ok(words(r.model, ['sld']).includes('EXISTING 72 FOC AE/UG'));
  // not known: as before; set on its page (A.cmeth): its words; the app's wins over it
  r = run({}); S1 = words(r.model, ['sld']);
  assert.ok(S1.includes('EXISTING 72 FOC') && S1.includes('24C FOC') && !S1.some((t) => /FOC (AE|UG)/.test(t)), 'not known: nothing added');
  assert.ok(words(r.model, ['ftp']).includes('72E-0701'), 'its FTP cell as before');
  r = run({ d7f2: 'AE' }, { A: { cmeth: { d7f1: 'UG', d7f2: 'UG' } } }); S1 = words(r.model, ['sld']);
  assert.ok(S1.includes('EXISTING 72 FOC UG') && S1.includes('24C FOC AE'), 'A.cmeth where the app does not know; the app\'s where it does');
  // words typed over a cable's words: kept as typed
  const k = r.model.cables.find((c) => c.fid === 'd7f1').id;
  r = run({ d7f1: 'UG' }, { E: { sld: { ['clbl:' + k]: { text: ['MY OWN WORDS'] } }, det: {} } }); S1 = words(r.model, ['sld']);
  assert.ok(S1.includes('MY OWN WORDS'), 'typed: ' + S1.filter((t) => /OWN|FOC/.test(t)).join(' | '));
});

/** A made-up model: two exchanges, a closure on the 48C between them with a dummy NAP, a bypass with a 24C to each (big: two bypasses more
    and their cables); meth: AE or UG on the three survey cables. */
function bypassModel(big, meth) {
  const site = (id, nm, code) => ({ id, type: 'site', name: nm, code, status: 'existing', fdu: code + '_FDU_001', ports: 48, active: '?' });
  const byp = (n, e) => ({ id: 'tb' + n, type: 'closure', name: 'BYPASS ' + n, code: '', status: 'existing', coords: '12.400000, ' + e, bypass: true, odfs: [1, 2].map((k) => ({ id: 'tb' + n + 'o' + k, name: 'ODF' + k, ports: 48, status: 'existing', fdu: 'BYPASS' + n + '_FDU_00' + k, label: '' })) });
  const cab = (id, name, from, to, size, length, m) => Object.assign({ id, fid: id.split('~')[0], name, from, to, size, fpt: 12, status: 'new', length, used: '' }, m ? { meth: m } : {});
  const points = [site('ta', 'TEST WEST EXCHANGE', 'TST821'), site('tb', 'TEST EAST EXCHANGE', 'TST822'),
    { id: 'tc05', type: 'closure', name: 'CL-7215', code: '', status: 'new', mount: { kind: 'POLE', id: 'PP-7005' }, coords: '12.410011, 122.354072' },
    { id: 'td06', type: 'dnap', name: 'DN-7216', code: '', status: 'new', mount: { kind: 'POLE', id: 'PP-7015' }, fdu: 'DN7216_DNAP', pig: 4, splN: 4 }, byp(1, '122.366477')].concat(big ? [byp(2, '122.374846'), byp(3, '122.383215')] : []);
  const cables = [cab('tf1~ta~tc05', '', 'ta', 'tc05', 48, 533, meth), cab('tf1~tb~tc05', '', 'tc05', 'tb', 48, 532, meth), cab('tf2~tc05~td06', '', 'tc05', 'td06', 24, 402, meth),
    cab('tv1~tb1~ta', 'TST-BY-01-L1', 'ta', 'tb1', 24, 400), cab('tv2~tb1~tb', 'TST-BY-02-L1', 'tb1', 'tb', 24, 500)].concat(big ? [cab('tv3~tb1~tb2', 'TST-BY-03-L1', 'tb1', 'tb2', 24, 200), cab('tv4~tb2~tb', 'TST-BY-04-L1', 'tb2', 'tb', 24, 300), cab('tv5~tb3~tc05', 'TST-BY-05-L1', 'tc05', 'tb3', 12, 150)] : []);
  const links = [{ id: 'k1', a: 'td06', b: 'tb', fibers: 2, state: 'tested', via: ['tc05'], fix: { 'tf2~tc05~td06': '1,2', 'tf1~tb~tc05': '1,2' } },
    { id: 'k2', a: 'td06', b: 'ta', fibers: 2, state: 'tested', via: ['tc05'], fix: { 'tf2~tc05~td06': '3,4', 'tf1~ta~tc05': '1,2' } },
    { id: 'k3', a: 'ta', b: 'tb', fibers: 2, state: 'tested', via: ['tb1'], fix: { 'tv1~tb1~ta': '1,2', 'tv2~tb1~tb': '1,2' } }];
  return { kind: 'access', fpt: 12, stage: 'plan', rules: { tube: 'lowest', future: 'cable', split: 'half' }, title: { company: 'TEST CONTRACTOR', project: 'TEST BYPASS' }, points, cables, links, readings: {}, spares: [], straight: [], texts: [], ctbf: [] };
}

test('[E64] the compact detailed drawing: a cable\'s AE or UG on its ID\'s line, the drawing as wide as without', () => {
  const det = (m) => { const r = SP.build(m, ['detailed']); return { size: r.plan.detSize, n: r.sheets.length, tx: r.sheets.flatMap((sh) => sh.prims.filter((p) => p.k === 'tx').map((p) => String(p.s))) }; };
  const ae = det(bypassModel(false, 'AE')), none = det(bypassModel(false, ''));
  assert.ok(ae.tx.filter((t) => t === 'TBF · AE').length === 3 && ae.tx.includes('48C NEW · 533m') && !ae.tx.some((t) => /NEW AE/.test(t)), 'TBF · AE, then 48C NEW · 533m: ' + ae.tx.filter((t) => /TBF|NEW/.test(t)).join(' | '));
  assert.deepEqual([ae.size, ae.n], [none.size, none.n], 'as wide and as many sheets as without');
  const nc = det(Object.assign(bypassModel(false, 'UG'), { noCompact: true }));
  assert.ok(nc.tx.some((t) => /^TBF · 48C NEW UG · 533m/.test(t)), 'not compact (one line): after NEW: ' + nc.tx.filter((t) => /TBF/.test(t)).slice(0, 2).join(' | '));
});

test('[E66] where no spacing clears every meeting of words and lines, the detailed drawing takes the one with the fewest, not the widest', () => {
  const det = (m) => { const r = SP.build(m, ['detailed']); return { it: r.plan.detIt, w: r.plan.detSize[0], h: r.plan.detSize[1], clash: r.plan.detClash, n: r.sheets.length }; };
  const m = bypassModel(true, ''); m.cables[0].length = 12533; /* (a long first stretch: its words meet a line at every spacing tried) */
  const now = det(m), was = det(Object.assign({}, m, { noFewest: true }));
  assert.ok(was.it === 5 && was.clash > 0, 'the made-up model needs it (as before, the widest spacing tried: ' + JSON.stringify(was) + ')');
  assert.ok(now.it < was.it && now.clash < was.clash, 'the fewest meetings: ' + JSON.stringify(now) + ' (before ' + JSON.stringify(was) + ')');
  assert.ok(now.w < 0.7 * was.w && now.h < 0.7 * was.h && now.n <= was.n, 'no longer far wider and taller: ' + JSON.stringify(now) + ' (before ' + JSON.stringify(was) + ')');
  const ok = bypassModel(true, ''); assert.deepEqual(det(ok), det(Object.assign({}, ok, { noFewest: true })), 'a drawing that clears: as before');
});

test('[E65] the edges of the sheets the app lays are moved off the lines of words too: none past every sheet that prints, here on as many sheets', () => {
  /* (a line of words prints whole on the sheet that holds its middle: one an edge runs through reaches past that sheet's frame) */
  const lay = (m) => { const r = SP.build(Object.assign({}, m, { modelSpace: true }), ['detailed']), fr = r.plan.mspace.det.frames;
    const W = r.sheets[0].prims.filter((q) => q.k === 'tx' && String(q.s || '').trim() && !/^(sym:|frm:|legend|conn|title)/.test(q.part || '') && q.lay !== 'MATCH');
    const inOne = (b) => fr.some((f) => b[0] >= f.r.x0 - 0.3 && b[2] <= f.r.x1 + 0.3 && b[1] >= f.r.y0 - 0.3 && b[3] <= f.r.y1 + 0.3);
    const inAll = (b) => [0, 0.5, 1].every((i) => [0, 0.5, 1].every((j) => { const x = b[0] + (b[2] - b[0]) * i, y = b[1] + (b[3] - b[1]) * j; return fr.some((f) => x >= f.r.x0 - 0.3 && x <= f.r.x1 + 0.3 && y >= f.r.y0 - 0.3 && y <= f.r.y1 + 0.3); }));
    return { frames: fr.length, cut: W.filter((q) => !inOne(SP.primBox([q]))).map((q) => String(q.s)), past: W.filter((q) => !inAll(SP.primBox([q]))).map((q) => String(q.s)) }; };
  for (const meth of ['', 'AE']) {
    const m = bypassModel(true, meth), now = lay(m), was = lay(Object.assign({}, m, { noWordDodge: true }));
    assert.ok(was.frames > 1 && was.cut.length > 1, 'the made-up model needs it (' + meth + ': ' + JSON.stringify(was) + ')');
    assert.ok(now.cut.length < was.cut.length, meth + ': fewer lines of words cut by an edge: ' + now.cut.join(' | ') + ' (before ' + was.cut.join(' | ') + ')');
    assert.deepEqual(now.past, [], meth + ': no line of words past every sheet that prints');
    assert.ok(now.frames <= was.frames, meth + ': no more sheets here: ' + now.frames + ' (before ' + was.frames + ')');
  }
});
