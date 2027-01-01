/* What the owner saw (24 Dec 2026, two photos of the detailed splicing of an ACCESS plan, "photo1 shows my expected output of the splicing details while photo2 is the
   app generated. photo1 offers compact drawing and info that are useful for the user without redundancy labels. "A" separation is ok but only if necessary but not
   everytime as much as possible"): one row on a sheet and a letter to the next one, where all of it fits one sheet; DUMMY NAP over a box that says DUMMY NAP, STRAIGHT
   SPLICING F1-12 over twelve splices drawn, the site's whole name before its ODF's ID, the CEF plan's words for the ODF; the cables' words among the points' words.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards (splice.js [E80]; pipe.js set.rows 3: a splicing not begun before 7.74, or one Arrange was pressed on):
   - every row reads from left to right; the cable goes on to the next row of its sheet down at the right, back between the two rows and down at the left, with its
     ID by it at both ends and its length once; a lettered tag only between two sheets, or for a branch with no room under its point;
   - an ODF, a closure, four dummy NAPs and the closure they end at: on one sheet, no letter, its legend too;
   - over a point nothing the drawing shows already; the cables' words under the cables, the points' over them, none in another's way;
   - a line that grew after it was kept: the new points in rows that go on the same way, no letter while there is room on the sheet;
   - a drawing 7.71 laid (rows 2) and kept stays as it is until Arrange.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-compact-rows-on-one-sheet.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = path.resolve(__dirname, '..', '..', 'app');
require(path.join(R, 'dxftpl.js')); require(path.join(R, 'modules/splice/splice.js')); require(path.join(R, 'modules/splice/ask.js')); const PIPE = require(path.join(R, 'modules/splice/pipe.js')); const AK = globalThis.Ask, SP = globalThis.Splice;
const T = require('../splice-trunk-fixture.cjs'), L = require('../splice-loop-fixture.cjs');
const F12 = Array.from({ length: 12 }, (_, i) => i + 1), two = (n) => String(n).padStart(2, '0');

/** A made-up line: a site's new 12F ODF (from its CEF plan) — 72C UG — closure C1 — 12C AE through n dummy NAPs — an existing closure. */
function line(n) {
  const recs = [], R1 = (id, element, poleId, e, x) => recs.push(Object.assign({ id, element, poleId, status: 'Proposed', siteKind: element === 'Site' ? 'Tower' : '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat: 13.2, lon: 121.8 + e / 108600, boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' } }, x || {}));
  R1('cws', 'Site', 'DEMO HILLSIDE TOWER DEMO9701', 0); R1('cwo', 'ODF', 'FDU_001', 5, { boq: { odf: '12F', conn: 'UPC' }, cef: { label: 'PROPOSED 12F ODF @EXISTING 2-POST OPEN RACK' } });
  R1('cw01', 'Pole', 'WP-0001', 60, { closure: true, closureId: 'C1', boq: { clo: '72C', cloSt: 'New' } }); const ae = ['cw01'];
  for (let k = 2; k <= 2 * n + 2; k++) { const id = 'cw' + two(k); ae.push(id); R1(id, 'Pole', 'WP-' + String(k * 14).padStart(4, '0'), 60 + (k - 1) * 980, k % 2 === 0 && k <= 2 * n ? { nap: true, napId: k === 2 ? 'DEMO9701' : 'DEMO9701_C01_D' + two(k / 2), boq: { napType: 'Dummy NAP', napSt: 'New' } } : {}); }
  R1('cwx', 'Pole', 'EC-9982', 60 + (2 * n + 2) * 980, { status: 'Existing', closure: true, closureId: 'EC-9982', boq: { clo: '24C', cloSt: 'Existing' } }); ae.push('cwx');
  const run = (fid, no, size, p, meth, cid) => ({ fid, n: no, ex: false, size, cab: 'F' + size, fam: 'Figure 8', notSet: false, fpt: 12, cid, meth, len: 0, path: p, sizes: [12, 24, 48, 72, 96, 144] });
  return { id: 'DEMO COMPACT', name: 'DEMO COMPACT', site: 'DEMO HILLSIDE TOWER', refNames: [], records: recs, title: { company: 'DEMO CONTRACTOR', project: 'DEMO COMPACT', planId: 'CW-PLA', site: 'DEMO HILLSIDE TOWER', exchange: '', dwgNo: '', date: '2026-12-01', note: '', sign: [] }, runs: [run('cwu', 1, 72, ['cws', 'cw01'], 'UG', '72A9Y26-9001-L1'), run('cwa', 2, 12, ae, 'AE', '12A9Y26-9001-L1')] };
}
/** Its splicing: F1-12 of the UG cable spliced to the AE cable at C1, straight through every dummy NAP. rows: set.rows; det: what is kept of the drawing. */
function splicing(n, rows, det) {
  const P = AK.fromApp(line(n)), A = Object.assign(AK.freshAnswers(P), { start: 'cws', started: true, toDone: true, countDone: true, str: Object.fromEntries(Array.from({ length: n }, (_, i) => ['cw' + two(2 * i + 2), true])), spl: { cw01: { joins: F12.map((f) => ({ a: { k: 'cwu~cw01~cws', f }, b: { k: 'cwa~cw01~cw02', f }, st: 'planned' })), cut: [] } } });
  return PIPE.recompute(P, { v: 2, A, E: { sld: {}, det: det || {} }, set: { tube: 'lowest', rows, sldRows: 2 } }, { stage: 'plan' });
}
/** The detailed drawing as printed and as one canvas. */
function drawn(r) { const one = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['detailed']), m = SP.build(r.model, ['detailed']); return { sheets: m.sheets.map((s) => s.prims), plan: m.plan, rows: one.plan.detFold.rows, fold: one.plan.detFold, prims: one.sheets[0].prims, boxes: SP.partBoxes(one.sheets[0].prims.filter((p) => p.part)) }; }
const letters = (P) => P.filter((p) => p.k === 'tx' && p.bold && /^cab:/.test(p.part || '') && /^[A-Z]{1,2}$/.test(p.s)).map((p) => p.s), said = (P) => P.filter((p) => p.k === 'tx').map((p) => String(p.s));
const over = (P) => SP.clashes(P.filter((p) => p.part && !/^(conn|title|legend|frm:)/.test(p.part)), true).filter((c) => (c.a.t === 2 || c.b.t === 2) && c.a.p.part !== c.b.p.part).map((c) => `${c.a.p.part} ${c.a.p.s || ''} × ${c.b.p.part} ${c.b.p.s || ''}`);

test('the owner\'s line on one sheet: two rows from left to right, no letter, the cable drawn from the one to the other', () => {
  const q = drawn(splicing(4, 3)); assert.equal(q.sheets.length, 1, 'one sheet, its legend too'); assert.ok(said(q.sheets[0]).includes('LEGEND:')); assert.deepEqual(letters(q.sheets[0]), []); assert.equal(q.plan.detClash, 0); assert.deepEqual(over(q.sheets[0]), []);
  assert.deepEqual(q.rows.map((r) => [r.kind, r.d, r.ids.join(' ')]), [['', 1, 'cws cw01 cw02 cw04'], ['wrap', 1, 'cw06 cw08 cwx']]);
  for (const r of q.rows) r.x.forEach((x, i) => assert.ok(!i || x > r.x[i - 1], 'from left to right'));
  /* the cable between the rows: from the last point of the one, down at its right, back over the whole sheet, down to the first of the next, in one line */
  const way = q.prims.filter((p) => p.k === 'pl' && p.part === 'cab:cwa~cw04~cw06' && !p.ov && p.pts.length === 6); assert.equal(way.length, 1); const w = way[0].pts, a = q.boxes.get('sym:cw04').box, b = q.boxes.get('sym:cw06').box;
  assert.ok(w[0][0] > a[2] && w[1][0] > a[2] && w[2][1] < a[1] && w[2][1] > b[3] && w[3][0] < b[0] && w[5][0] < b[0], JSON.stringify(w)); assert.equal(w[2][1], w[3][1]);
  const by = q.prims.filter((p) => p.k === 'tx' && /cwa~cw04~cw06/.test(p.part || '')); assert.deepEqual(by.map((p) => p.s).sort(), ['12A9Y26-9001-L1', '12A9Y26-9001-L1 · AE', '12C NEW · 1,954m'], 'its ID at both ends, its length once'); assert.ok(by.every((p) => p.rot === 90), 'along its line');
});

test('nothing said twice: over a point only what the drawing does not show; the cables\' words under them', () => {
  const q = drawn(splicing(4, 3)), t = said(q.sheets[0]), n = (s) => t.filter((x) => x === s).length;
  assert.equal(n('DUMMY NAP'), 4, 'in each box, not over it too'); assert.equal(t.filter((x) => /^STRAIGHT SPLICING F/.test(x)).length, 0); assert.equal(n('STRAIGHT SPLICING'), 1, 'the closure\'s'); assert.equal(t.filter((x) => /OPEN RACK/.test(x)).length, 0);
  assert.equal(n('DEMO9701_FDU_001'), 1, 'the ODF by the ID the site\'s name ends in'); assert.equal(n('DEMO9701_C01_D02'), 1); assert.equal(n('POLE: WP-0056'), 1); assert.equal(n('Capacity: 12'), 1); assert.equal(n('Terminated Ports: P1-12'), 1);
  for (const id of ['cwu~cw01~cws', 'cwa~cw01~cw02', 'cwa~cw02~cw04', 'cwa~cw06~cw08']) { const w = q.prims.filter((p) => p.k === 'tx' && p.part === 'clbl:' + id), ov = q.prims.find((p) => p.ov && p.part === 'cab:' + id); assert.equal(w.length, 2, id); const yo = Math.min(...(ov.pts || [ov.c]).map((u) => u[1])); assert.ok(w.every((p) => p.p[1] + p.h < yo + 0.01), `${id}: under its cable`); }
});

test('letters only between two sheets: four projects of up to 100 poles', () => {
  const at = (r) => [r.model, drawn(r)], open = (d, a, b, n) => { const P = AK.fromApp(d), A = Object.assign(AK.freshAnswers(P), { start: a, started: true, to: [b], toDone: true, count: n, countDone: true }); return PIPE.recompute(P, { v: 2, A, E: { sld: {}, det: {} }, set: { tube: 'lowest', rows: 3, sldRows: 2 } }, { stage: 'plan' }); };
  let tags = 0, wraps = 0; for (const [d, a, b, n] of [[T.hostData(), 'tksite1', 'tksite2', 4], [L.hostData(L.loop({ poles: 60 })), 'lpsite1', 'lpsite2', 4], [L.hostData(L.loop({ poles: 100, branch: true })), 'lpsite1', 'lpsite2', 2], [line(9), 'cws', 'cwx', 1]]) {
    const [, q] = at(open(d, a, b, n)); assert.equal(q.plan.detClash, 0, JSON.stringify(q.plan.detClashOf)); q.rows.forEach((r) => { if (r.kind === 'wrap') wraps++; if (r.kind !== 'drop') assert.equal(r.d, 1); if (r.kind !== 'flag' || !r.cont) return; tags++; const f = q.rows.find((z) => z.ids[z.ids.length - 1] === r.from); assert.notEqual(f.p, r.p, `${r.from} → ${r.ids[0]}: on one sheet, yet a letter`); }); }
  assert.ok(tags >= 3 && wraps >= 6, `${tags} tags, ${wraps} rows gone on to`);
});

test('kept, then the line grew: the new points go on in the same way, no letter while the sheet has room; kept as it was, it is drawn as it was', () => {
  const q2 = drawn(splicing(2, 3)), keep = { '@fold': JSON.parse(JSON.stringify(q2.fold)) }, same = drawn(splicing(2, 3, keep)); for (const [k, e] of q2.boxes) if (/^sym:/.test(k)) same.boxes.get(k).box.forEach((v, i) => assert.ok(Math.abs(v - e.box[i]) < 0.01, k));
  for (const n of [3, 4]) { const q = drawn(splicing(n, 3, keep)); assert.equal(q.sheets.length, 1, `${n} dummy NAPs`); assert.deepEqual(letters(q.sheets[0]), []); assert.deepEqual(over(q.sheets[0]), []); assert.ok(q.rows.every((r) => r.d === 1)); }
});

test('one laid by 7.71 and kept: in its own rows until Arrange; a splicing not begun is in the new ones', () => {
  const P = AK.fromApp(line(4)), A = Object.assign(AK.freshAnswers(P), { start: 'cws', started: true, to: [], toDone: true, countDone: true }), of = (set) => PIPE.open(P, { v: 2, A, D: {}, E: { sld: {}, det: {} }, title: {}, set }).set.rows;
  assert.equal(of({ tube: 'lowest', rows: 2 }), 2); assert.equal(of({ tube: 'lowest', rows: true }), true); assert.equal(of({ tube: 'lowest' }), undefined); assert.equal(of({ tube: 'lowest', rows: 3 }), 3); assert.equal(PIPE.open(P, null).set.rows, 3);
  const old = drawn({ model: Object.assign({}, splicing(4, 3).model, { detRows: 2 }) }); assert.ok(old.rows.every((r) => r.kind !== 'wrap')); assert.ok(said(old.prims).includes('STRAIGHT SPLICING F1-12'), 'its words as they were');
});
