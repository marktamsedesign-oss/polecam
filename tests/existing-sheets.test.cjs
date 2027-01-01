/* (stage 29, sheets for the existing cable) The owner (on beta 7.35): "On the printed pdf export plan, allow user to select if it wants to include grid of
   the existing cable. Default is the new fiber scope only and leave existing on keymap or dxf only exports". The plan builder (dxftpl.js, in Node, as the
   app's worker runs it), job.newScope { out: [point ids], xcab, all }:
   - without it, null, nothing to leave out, or ids of no point: the plan as before, byte for byte;
   - out (an existing fiber's points off the new route): the GEO sheets cover the new route only (report.newScope: the cells left, a sheet of their own no
     more), the grid placed for those (the same in Standard and Tidy); the existing points still drawn; the key map spans every cell, the printed sheets'
     names yellow, the others grey; each printed sheet's BOQ table counts what is on it, what is only on a sheet not printed said apart
     (report.boqGrid.outScope), the check no mismatch;
   - all (the DXF of such a plan): every cell a GEO sheet, on the grid of the printed plan's (the same names), report.newScope.scope its printed ones;
   - xcab (the existing cables drawn, job.xcab): their cells too left out.
   Run: node --test tests/existing-sheets.test.cjs (or python3 tests/run_all.py --only existing-sheets). Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app'), FX = path.join(__dirname, 'fixtures');
const T = require(path.join(root, 'dxftpl.js')), G = require(path.join(root, 'modules', 'synth', 'dxfsynth.js'));
const KIT = T.withKit(fs.readFileSync(path.join(FX, 'plan-seed-made-up-kit.dxf'), 'utf8'));
const E0 = 787000, N0 = 786000;
/** A made-up plan: a new 12C route east along a street (9 poles 40 m apart, every third existing), an existing 72C fiber north from its first pole (14
    existing poles 70 m apart, off the new route: job.exSpans); the PMI's RTA row counts every existing pole (as the app does). */
function job(o) {
  const pts = [], spans = [];
  for (let i = 0; i < 9; i++) pts.push({ id: `n${i + 1}`, poleId: `CC-${9101 + i}`, el: 'Pole', status: i % 3 ? 'Proposed' : 'Existing', mat: 'CC', tag: `CC-${9101 + i}`, label1: 'PROP.POLE', clamp: '8-10', E: E0 + i * 40, N: N0 + 6, lat: 7.1, lon: 125.6 + i * 0.00036 });
  for (let i = 0; i < 14; i++) pts.push({ id: `x${i + 1}`, poleId: `EP-${7001 + i}`, el: 'Pole', status: 'Existing', mat: 'CONCRETE', tag: `EP-${7001 + i}`, label1: '', clamp: '', E: E0 - 6, N: N0 + 46 + i * 70, lat: 7.1 + i * 0.0006, lon: 125.6 });
  for (let i = 1; i < 9; i++) spans.push({ ia: `n${i}`, ib: `n${i + 1}`, a: [pts[i - 1].E, pts[i - 1].N], b: [pts[i].E, pts[i].N], len: 40, lenW: 40, cable: 'F12' });
  const xs = pts.filter((p) => p.id[0] === 'x'), ex = pts.filter((p) => p.status === 'Existing');
  return { ...G.madeUpJob(), pts, spans, exSpans: [{ ia: 'n1', ib: 'x1', cab: 'F72', off: 0 }, ...xs.slice(1).map((p, i) => ({ ia: xs[i].id, ib: p.id, cab: 'F72', off: 0 }))],
    runs: [{ cable: 'F12', label: 'PROPOSED 12C', pts: spans.map((s) => s.a).concat([spans[spans.length - 1].b]) }], roads: [], photos: {}, marks: [], seqOf: {},
    pmiItems: { spans: spans.map((s) => ({ ia: s.ia, ib: s.ib, v: { PMI_TOTAL_CABLE_LENGTH: 40 } })), points: ex.map((p) => ({ id: p.id, v: { PMI_RTA_LOCAL_COOP: 1 } })) },
    values: { ...G.madeUpJob().values, PMI_TOTAL_CABLE_LENGTH: '320.0m', PMI_RTA_LOCAL_COOP: String(ex.length) }, date: new Date('2026-12-05T08:00:00Z'), ...(o || {}) };
}
const OUT = Array.from({ length: 14 }, (_, i) => `x${i + 1}`);
const ents = (text) => { const L = text.split(/\r?\n/), out = []; for (let i = 0; i < L.length - 1; i += 2) { if (L[i].trim() !== '0') continue; const r = { t: L[i + 1].trim(), g: [] }; for (let k = i + 2; k < L.length - 1 && L[k].trim() !== '0'; k += 2) r.g.push([+L[k].trim(), L[k + 1].trim()]); out.push(r); } return out; };
const gv = (r, c) => { const p = r.g.find((q) => q[0] === c); return p ? p[1] : undefined; };
const inBox = (b, p) => p.E >= b[0] && p.E <= b[2] && p.N >= b[1] && p.N <= b[3];
const nameOf = (s) => String(s).replace(/^GEO(?: \(\d+\))?: /, '');

test('without job.newScope, with null, nothing to leave out or ids of no point: the plan as before, byte for byte', () => {
  for (const lab of [undefined, 'tidy']) {
    const a = T.build(KIT, job({ labels: lab }));
    for (const ns of [null, { out: [] }, { out: ['no-such-point'] }, { out: [], xcab: true }]) assert.equal(T.build(KIT, job({ labels: lab, newScope: ns })).text, a.text, `${lab || 'standard'} ${JSON.stringify(ns)}`);
    assert.equal(a.report.newScope, undefined);
  }
});

test('Off: the sheets of the new route only; the existing fiber drawn, on the key map (its names grey); the BOQ tables count what each printed sheet has', () => {
  for (const lab of [undefined, 'tidy']) {
    const J = job({ labels: lab }), on = T.build(KIT, J), off = T.build(KIT, job({ labels: lab, newScope: { out: OUT } }));
    assert.ok(on.report.sheets.length >= 3, `the existing fiber has sheets of its own when On: ${on.report.sheets}`);
    const R = off.report, S = R.grid.sheets;
    assert.equal(R.newScope.sheets, S.length); assert.ok(S.length < on.report.sheets.length, `fewer sheets: ${on.report.sheets.length} → ${S.length}`);
    assert.equal(R.newScope.all, S.length + R.newScope.left.length); assert.ok(R.newScope.left.length >= 1, 'cells left to the existing fiber'); assert.equal(R.newScope.points, 14);
    for (const p of J.pts.filter((q) => q.id[0] === 'n')) assert.ok(S.some((s) => inBox(s.box, p)), `${p.id} of the new route on a printed sheet`);
    const far = J.pts.filter((q) => q.id[0] === 'x' && !S.some((s) => inBox(s.box, q)));
    assert.ok(far.length >= 8, `the existing fiber's far poles on no printed sheet: ${far.length}`);
    const E = ents(off.text), texts = E.filter((r) => r.t === 'TEXT' || r.t === 'MTEXT').map((r) => gv(r, 1) || '').join('\n');
    for (const p of far) assert.ok(texts.includes(p.poleId), `${p.poleId} still drawn`);
    // the key map: every cell named, those printed yellow (2), those not grey (8)
    const km = E.filter((r) => r.t === 'MTEXT' && gv(r, 8) === 'G-ESAA KEYMAP GRID' && gv(r, 62) !== '250').map((r) => [(/;([^;{}]+)\}$/.exec(gv(r, 1) || '') || [])[1], gv(r, 62)]);
    const col = new Map(km);
    for (const s of S) assert.equal(col.get(s.name), '2', `${s.name} printed: yellow`);
    for (const nm of R.newScope.left) assert.equal(col.get(nm), '8', `${nm} not printed: grey`);
    // the BOQ: the RTA row of the printed sheets is the poles on them; those only on sheets not printed said apart; no mismatch
    const B = R.boqGrid, rta = B.check.find((x) => x.row === 'RTA LOCAL COOP');
    assert.ok(B.outScope.points >= far.length, `${B.outScope.points} points only on sheets not printed`); assert.equal(B.outScope.rows.PMI_RTA_LOCAL_COOP, B.outScope.points); assert.equal(rta.pmi, '17'); assert.equal(+rta.sum, 17 - B.outScope.points);
    assert.ok(B.check.every((x) => x.ok), JSON.stringify(B.check.filter((x) => !x.ok))); assert.deepEqual(B.lost, []);
    assert.deepEqual(on.report.boqGrid.outScope, undefined);
  }
});

test('the DXF (newScope.all): every cell a sheet, on the printed plan\'s grid (the same names); the existing cables drawn (xcab) left out too', () => {
  for (const lab of [undefined, 'tidy']) {
    const off = T.build(KIT, job({ labels: lab, newScope: { out: OUT } })), dxf = T.build(KIT, job({ labels: lab, newScope: { out: OUT, all: true } }));
    assert.deepEqual(dxf.report.grid.geo, off.report.grid.geo, 'the same grid'); assert.equal(dxf.report.grid.n, off.report.grid.n, 'the same split');
    assert.equal(dxf.report.newScope.dxf, true); assert.deepEqual(dxf.report.newScope.scope, off.report.grid.sheets.map((s) => s.name), 'its printed sheets named');
    assert.deepEqual(dxf.report.sheets.map(nameOf).sort(), [...off.report.grid.sheets.map((s) => s.name), ...off.report.newScope.left].sort(), 'every cell a sheet');
    assert.ok(dxf.report.boqGrid.check.every((x) => x.ok)); assert.equal(dxf.report.boqGrid.outScope, undefined);
  }
  // the existing cables drawn on the plan (job.xcab), off the new route: their cells left out of the printed sheets, on the DXF's
  const XC = [{ id: 'c1', n: 1, ug: false, pts: [[E0 + 330, N0 + 20], [E0 + 330, N0 + 900], [E0 + 900, N0 + 900]], start: { text: 'FROM DEMO HH-9' }, end: { text: 'TO DEMO SITE 2' } }];
  const a = T.build(KIT, job({ xcab: XC })), b = T.build(KIT, job({ xcab: XC, newScope: { out: [], xcab: true } })), c = T.build(KIT, job({ xcab: XC, newScope: { out: [], xcab: true, all: true } }));
  assert.equal(b.report.xcab, 1); assert.ok(b.text.includes('TO DEMO SITE 2'), 'still drawn, with its note');
  assert.ok(b.report.sheets.length < a.report.sheets.length, `fewer sheets: ${a.report.sheets.length} → ${b.report.sheets.length}`); assert.equal(b.report.newScope.xcab, true);
  assert.equal(c.report.sheets.length, b.report.sheets.length + b.report.newScope.left.length);
});
