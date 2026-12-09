/* (stage 35) The splicing details' pipeline, headless (vendor/splice/pipe.js), on a made-up project (tests/splice-fixture.cjs: every name, ID,
   place and number is made up). Run: node --test tests/splice-s35.test.cjs
   - Item 126: an ODF placed on the page (A.canvas) takes the size picked on its page (D.odf), with or without a cable (it stayed 48, or 12
     with no cable).
   - Item 116: a reserve port's site, site ID / PLA ID, project and reserve date, a broken port's break and remarks, on its FTP row: the rows,
     the CSV (new columns at the end) and the FTP sheets (a NOTES column when a row has one).
   - Item 125: a cable's AE (aerial) or UG (underground), as the app sends it (meth) or as set on its page (A.cmeth, when the app does not
     know): after FOC on the single line (EXISTING 72 FOC UG, 24C FOC AE), on the detailed drawing (72C EXISTING UG), in the FTP (its
     cable cell and the CSV's last column); AE/UG for both; nothing when not known; words typed over a cable's words stay as typed. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'vendor', 'splice');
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
  assert.ok(det.includes('PORT NOTES') && det.includes('P40-41 RESERVED 2026-12-08: SAMPLE SITE (PLA-0000) / SAMPLE PROJECT'), 'the PORT NOTES kept: ' + det.filter((t) => /RESERVED|BROKEN/.test(t)).join(' | '));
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
  assert.ok(D1.some((t) => /72C EXISTING UG\b/.test(t)) && D1.some((t) => /24C NEW AE\b/.test(t)), 'the detailed drawing: ' + D1.filter((t) => /FOC/.test(t)).slice(0, 4).join(' | '));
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
