/* (Beta 7.34's feedback, stage 28) The splicing details edited by hand, the pipeline's side, headless (vendor/splice/pipe.js), on the made-up
   project of tests/splice-fixture.cjs (every name, ID, place and number is made up):
   - New or Existing (item 64): a survey closure set Existing here (A.st) is existing on the drawings and leaves the BOQ's new closures, its
     record unchanged; a survey cable set Existing (A.cst) is existing; a point and a cable placed on the page keep their own.
   - The existing main (item 65): two cables set as the existing main (a homing's to an existing closure, and on to the other homing) are the
     main at that closure (its fibers pass through it), and one cable on the drawings there.
   - Removed from the splicing details (item 66): a survey closure (A.hide) leaves a plain pole the cable passes, an ODF's site goes (its cable
     ends at the pole before it), a survey cable goes; the BOQ follows; nothing fails; the project given unchanged.
   - A bypass's two FDUs (item 60): each its FDU ID (as typed), label, size, status and active ports (A.blive by its ODF record) on the model and
     on both drawings (CAPACITY · ACTIVE · VACANT); kept with the splicing (A.odfx) where the record is not written; one placed with no cable yet
     is drawn as a bypass (not an ODF).
   Run: node --test tests/splice-edit.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'vendor', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const AK = globalThis.Ask;
const clone = (o) => JSON.parse(JSON.stringify(o));
const proj = () => AK.fromApp(F.hostData());
/** The made-up project answered: the small cell to PINEWOOD, 2 fibers, the live ports and the buffers in use. */
function answered(P, more) {
  const A = AK.freshAnswers(P);
  Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
  return A;
}
const run = (A) => { const P = proj(); return PIPE.recompute(P, { v: 2, A: Object.assign(answered(P), A), set: { tube: 'lowest' } }, { stage: 'plan' }); };
const ll = (e, n) => ({ lat: +(12.4 + n / 111320).toFixed(6), lon: +(122.3 + e / 108730).toFixed(6) });

test('New or Existing set on a survey closure and a survey cable (kept with the splicing), the drawings and the BOQ follow; the project given unchanged', () => {
  const d = F.hostData(), before = clone(d);
  const r0 = run({}), r1 = run({ st: { d7tp20: 'Existing' }, cst: { d7f2: { ex: true, main: false } } });
  assert.equal(r0.ctx.B.ptBy.d7tp20.status, 'new'); assert.equal(r1.ctx.B.ptBy.d7tp20.status, 'existing', 'CL-0720 existing');
  assert.equal(r1.model.points.find((p) => p.id === 'd7tp20').status, 'existing', 'on the drawings: existing (blue)');
  const n72 = (r) => r.boq.closures.filter((c) => c.size === '72C' && c.st === 'New').reduce((a, c) => a + c.n, 0);
  assert.equal(n72(r0) - n72(r1), 1, 'one new 72C closure fewer in the BOQ');
  assert.ok(r1.ctx.B.pieces.filter((p) => p.fid === 'd7f2').every((p) => p.status === 'existing'), 'the 24C existing');
  assert.ok(r0.ctx.B.pieces.filter((p) => p.fid === 'd7f2').every((p) => p.status === 'new'));
  assert.deepEqual(F.hostData(), before, 'the project given is not changed');
  // set back as the survey has it: as before
  assert.equal(run({ st: { d7tp20: 'New' } }).ctx.B.ptBy.d7tp20.status, 'new');
});

test('the existing main: two cables set as the existing main are the main at the closure between them, its fibers passing through; one cable on the drawings', () => {
  const site = (id, name, e, n, size) => [Object.assign({ id, element: 'Site', poleId: name, status: 'Existing', siteKind: 'Tower', boq: {}, _odf: id + 'o' }, ll(e, n)), Object.assign({ id: id + 'o', element: 'ODF', poleId: 'FDU_001', status: 'Existing', boq: { odf: size + 'F' } }, ll(e + 6, n - 8))];
  const recs = [...site('cs1', 'DEMO HOMING A', 400, 600, 72), ...site('cs2', 'DEMO HOMING B', 1200, 600, 72), Object.assign({ id: 'cc1', element: 'Handhole', poleId: 'HH-DEMO-1', status: 'Existing', closure: true, closureId: 'CL-DEMO-1', boq: { clo: '144C', cloSt: 'Existing' } }, ll(800, 600))];
  const runs = (main) => [{ fid: 'cv1', n: 50, size: 144, ex: true, path: ['cs1', 'cc1'], len: 400, ...(main ? { main: true } : {}) }, { fid: 'cv2', n: 51, size: 144, ex: true, path: ['cc1', 'cs2'], len: 400, ...(main ? { main: true } : {}) },
    { fid: 'cv3', n: 52, size: 24, ex: false, path: ['cc1', 'd7tn20'], len: 300 }];
  const go = (main) => run({ canvas: { recs: clone(recs), runs: runs(main) }, tubes: { d7f1: [1, 3], cv1: [1], cv2: [1] } });
  const plain = go(false), marked = go(true);
  const M = (r) => r.ctx.J.C('cc1').main, keys = (r) => r.ctx.B.pieces.filter((p) => /^cv[12]/.test(String(p.fid))).map((p) => p.key).sort();
  assert.ok(!M(plain) || M(plain).ends.length === 1, 'not set: no cable passes the closure (each ends there)');
  assert.deepEqual(M(marked).ends.slice().sort(), keys(marked), 'set: the two are the main there');
  assert.ok(marked.model.cables.filter((c) => /^cv[12]/.test(String(c.fid))).every((c) => c.main && c.status === 'existing'), 'the model\'s cables: existing, main');
  // its fibers pass through (express): not cut there unless a join cuts them
  const S = marked.ctx.J.C('cc1'); assert.ok(S.main.ends.length === 2 && !S.cut.has(13), 'F13 passes through uncut');
  // the drawings: the closure is drawn, the two cables meet there (one existing cable: NOT CUT words, no new splice of their own fibers)
  const txt = AK && globalThis.Splice.build(marked.model, ['sld']).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s))).join(' | ');
  assert.match(txt, /CL-DEMO-1/);
});

test('removed from the splicing details: a survey closure, an ODF\'s site, a survey cable (A.hide); the BOQ follows; the project given unchanged', () => {
  const before = clone(F.hostData()), r0 = run({});
  const r1 = run({ hide: { d7tn20: true } });
  assert.ok(r0.ctx.B.ptBy.d7tn20 && !r1.ctx.B.ptBy.d7tn20, 'CL-0820 is not a point any more');
  assert.ok(r1.ctx.B.pieces.some((p) => p.fid === 'd7f2' && p.path.includes('d7tn20')), 'its cable passes its pole');
  const n24 = (r) => r.boq.closures.filter((c) => c.size === '24C').reduce((a, c) => a + c.n, 0);
  assert.equal(n24(r0) - n24(r1), 1, 'one 24C closure fewer in the BOQ');
  const r2 = run({ hide: { d7site02: true } });
  assert.ok(!r2.ctx.B.ptBy.d7site02, 'RIVERSIDE gone'); assert.ok(r2.ctx.B.pieces.filter((p) => p.fid === 'd7f1').every((p) => p.from !== 'd7site02' && p.to !== 'd7site02'), 'the 72C ends before it');
  const r3 = run({ hide: { d7f2: true } });
  assert.ok(!r3.ctx.B.pieces.some((p) => p.fid === 'd7f2'), 'the 24C gone'); assert.ok(r3.model, 'drawn');
  assert.deepEqual(F.hostData(), before, 'the project given is not changed');
  assert.deepEqual(run({ hide: { d7tn20: false } }).ctx.B.ptBy.d7tn20.type, 'closure', 'brought back');
});

test('a bypass\'s two FDUs: FDU ID, label, capacity, active and vacant on the model and both drawings; A.odfx; a bypass with no cable yet is a bypass', () => {
  const S = globalThis.Splice, txt = (m, kinds) => S.build(m, kinds).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s))).join(' | ');
  const byp = (extra) => [Object.assign({ id: 'cb1', element: 'Site', poleId: 'DEMO BYPASS / DMOBY', status: 'Existing', siteKind: 'Tower', bypass: true, _odfs: ['cb1a', 'cb1b'], boq: {} }, ll(900, 300)),
    Object.assign({ id: 'cb1a', element: 'ODF', poleId: 'FDU_001', status: 'Existing', fduId: 'DMOBY_FDU_011', fduLabel: 'rack 1', boq: { odf: '48F' } }, ll(890, 290)),
    Object.assign({ id: 'cb1b', element: 'ODF', poleId: 'FDU_002', status: 'New', boq: { odf: '24F' } }, ll(910, 290)), ...(extra || [])];
  const runs = [{ fid: 'cv1', n: 50, size: 24, ex: false, path: ['d7tp12', 'cb1'], len: 300 }, { fid: 'cv2', n: 51, size: 24, ex: false, path: ['cb1', 'd7site02'], len: 300 }];
  const r = run({ canvas: { recs: byp(), runs }, blive: { cb1a: '1-12' } });
  const pt = r.model.points.find((p) => p.id === 'cb1');
  assert.deepEqual(pt.odfs.map((o) => [o.fdu, o.label, o.ports, o.status, o.active]), [['DMOBY_FDU_011', 'RACK 1', 48, 'existing', '1-12'], ['DMOBY_FDU_002', '', 24, 'new', undefined]]);
  const sld = txt(r.model, ['sld']), det = txt(r.model, ['detailed']);
  for (const t of [sld, det]) {
    assert.match(t, /ODF1: DMOBY_FDU_011 \(RACK 1\)/); assert.match(t, /CAPACITY: 48 PORTS · ACTIVE: P1-12 · VACANT: P13-48/);
    assert.match(t, /ODF2: DMOBY_FDU_002/); assert.match(t, /CAPACITY: 24 PORTS · ACTIVE: NONE · VACANT: P1-24/, 'a new FDU: none active');
  }
  // not given on an existing one: to be confirmed; kept with the splicing (A.odfx) on a record not written here
  const r2 = run({ canvas: { recs: byp(), runs }, odfx: { cb1b: { fdu: 'DMOBY_FDU_099', label: 'SHELF B', size: 72, st: 'Existing' } } });
  const o2 = r2.model.points.find((p) => p.id === 'cb1').odfs;
  assert.deepEqual(o2.map((o) => [o.fdu, o.label, o.ports, o.status]), [['DMOBY_FDU_011', 'RACK 1', 48, 'existing'], ['DMOBY_FDU_099', 'SHELF B', 72, 'existing']]);
  assert.match(txt(r2.model, ['sld']), /CAPACITY: 48 PORTS · ACTIVE: TO BE CONFIRMED · VACANT: TO BE CONFIRMED/);
  // model.noBypInfo: as before
  assert.doesNotMatch(txt(Object.assign({}, r.model, { noBypInfo: true }), ['sld']), /CAPACITY: 48 PORTS/);
  // placed, no cable yet: drawn as a bypass (its own symbol), not an ODF
  const r3 = run({ canvas: { recs: byp(), runs: [] } }), lp = r3.model.points.find((p) => p.id === 'cb1');
  assert.deepEqual([lp.type, lp.bypass, lp.loose], ['closure', true, true]);
  const pr = S.build(r3.model, ['sld']).sheets[0].prims.filter((p) => p.part === 'sym:cb1' || (p.ref || '') === 'pt:cb1');
  assert.ok(pr.length && !pr.some((p) => p.lay === 'NOTE'), 'the bypass symbol (no ODF port grid)');
});
