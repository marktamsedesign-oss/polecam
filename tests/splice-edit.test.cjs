/* (Beta 7.34's feedback, stage 28) The splicing details edited by hand, the pipeline's side, headless (modules/splice/pipe.js), on the made-up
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
   - Joined as found (item 59): live fibers of the existing main re-spliced crossing at an existing closure (A.asf): existing joins, not this
     work's (no splice in its count nor the BOQ), their fibers cut there and given to no leg, said AS FOUND on both drawings; a splice of this
     work on one of their fibers is left out and said; a leg on a fiber they take moves to free fibers; older work (no A.asf) as before.
   - Cable ends on a side (item 63): on the single line a cable whose end's symbol was moved (or whose ends are set, edits['cab:<key>'].at)
     ends in the middle of a side of each box (the side facing the other end unless set; several on one side spread along it) and runs
     square; its words go with it; the DXF draws the same; not moved and not set (older work): as the plan draws it.
   - Sheets and print (stage 32, the owner's Q9, Q10, Q12), on made-up models: a detailed drawing split into sheets has no sheet edge through an
     element's box where the frames have room (Q9), each sheet prints MATCH LINE · SEE SHEET n along the edges it shares with the others (Q10);
     a CONNECTIONS table too tall for the single line's sheet goes alone on the sheets after it, every row once (Q12). The old ways when asked.
   - The owner's 18th feedback (stage 34): the fibers' ranges on the sides of the cables they are spliced into (item 107); a reserve port's
     site name, site ID, project and date in PORT NOTES, an older note's project (item 109); a highlight in any colour turned with its words,
     in the DXF (item 110); no EXIST. ODF / PROP. ODF in an ODF's box, every kind in the legend, Broadband's kept (item 115).
   - Edits stay on their cable (beta 7.57, E2): a cable's length words, its words, its line, a fiber and a splice edited by hand stay on that
     cable when a closure before it is hidden (their keys name the cable by its own key, never by its place in the list).
   - An As-Built tag stays on its leg (beta 7.57, E19): a tag is named by its homing and the leg's other end, so a leg before it not built yet
     moves no edit; a tag edited on 7.56 (tag:<point>:<place>) is read once.
   - A text box stays where it was put (beta 7.57, E15): each its own place (A.texts[i].at), given as it is added; another added, or a closure
     hidden, moves none; an older project's (an offset from a place stacked by order and count) given its place once, drawn where it was.
   Run: node --test tests/splice-edit.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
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
    assert.match(t, /ODF1: DMOBY_FDU_011 \(RACK 1\)/); assert.match(t, /CAPACITY: 48 · ACTIVE: P1-12 · VACANT: P13-48/);
    assert.match(t, /ODF2: DMOBY_FDU_002/); assert.match(t, /CAPACITY: 24 · ACTIVE: NONE · VACANT: P1-24/, 'a new FDU: none active');
  }
  // not given on an existing one: to be confirmed; kept with the splicing (A.odfx) on a record not written here
  const r2 = run({ canvas: { recs: byp(), runs }, odfx: { cb1b: { fdu: 'DMOBY_FDU_099', label: 'SHELF B', size: 72, st: 'Existing' } } });
  const o2 = r2.model.points.find((p) => p.id === 'cb1').odfs;
  assert.deepEqual(o2.map((o) => [o.fdu, o.label, o.ports, o.status]), [['DMOBY_FDU_011', 'RACK 1', 48, 'existing'], ['DMOBY_FDU_099', 'SHELF B', 72, 'existing']]);
  assert.match(txt(r2.model, ['sld']), /CAPACITY: 48 · ACTIVE: TBC · VACANT: TBC/);
  // model.noBypInfo: as before
  assert.doesNotMatch(txt(Object.assign({}, r.model, { noBypInfo: true }), ['sld']), /CAPACITY: 48/);
  // placed, no cable yet: drawn as a bypass (its own symbol), not an ODF
  const r3 = run({ canvas: { recs: byp(), runs: [] } }), lp = r3.model.points.find((p) => p.id === 'cb1');
  assert.deepEqual([lp.type, lp.bypass, lp.loose], ['closure', true, true]);
  const pr = S.build(r3.model, ['sld']).sheets[0].prims.filter((p) => p.part === 'sym:cb1' || (p.ref || '') === 'pt:cb1');
  assert.ok(pr.length && !pr.some((p) => p.lay === 'NOTE'), 'the bypass symbol (no ODF port grid)');
});

test('joined as found: live fibers re-spliced crossing at an existing closure (A.asf), existing joins, no BOQ splice, traced, said AS FOUND; a leg moves off them; a splice of this work on one is left out and said', () => {
  const S = globalThis.Splice, txt = (m, kinds) => S.build(m, kinds).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s))).join(' | ');
  const r0 = run({}), C0 = r0.ctx.J.C('d7tp12'), [L, R] = C0.main.ends;
  assert.ok(C0.express.includes(2) && C0.express.includes(9) && r0.ctx.baseInfo[L].live.includes(4), 'before: F1-12 live, passing through uncut');
  // the owner's example: F1-F4 on the left to F1, F3, F5, F9 on the right (F1 stays straight: no join needed)
  const asf = { d7tp12: [{ a: { k: L, f: 2 }, b: { k: R, f: 3 } }, { a: { k: L, f: 3 }, b: { k: R, f: 5 } }, { a: { k: L, f: 4 }, b: { k: R, f: 9 } }] };
  const r1 = run({ asf }), C1 = r1.ctx.J.C('d7tp12');
  assert.equal(C1.found.length, 3); assert.equal(C1.joins.length, 0, 'not splices of this work');
  assert.deepEqual([...C1.cut].sort((a, b) => a - b), [2, 3, 4, 5, 9], 'their fibers cut there'); assert.ok(C1.express.includes(1) && !C1.express.includes(5));
  assert.equal(C1.idx.get(L + '|3').b.f, 5, 'traced through: left F3 goes on as right F5');
  assert.deepEqual(r1.boq, r0.boq, 'the BOQ unchanged'); assert.equal(PIPE.enc.count({ A: r1.A, ctx: r1.ctx }, 'd7tp12'), 0, 'the closure\'s splice count unchanged');
  assert.deepEqual(r1.model.found, [{ at: 'd7tp12', a: { k: L, f: [2, 3, 4] }, b: { k: R, f: [3, 5, 9] } }]);
  assert.ok(r1.ctx.baseInfo[R].liveAtFdu.length === 0 && r1.ctx.baseInfo[R].live.includes(9), 'right F9 in use');
  const t = txt(r1.model, ['sld', 'detailed']); assert.equal((t.match(/AS FOUND F2→F3, F3→F5, F4→F9/g) || []).length, 2, 'said on both drawings');
  assert.doesNotMatch(txt(Object.assign({}, r1.model, { noFound: true }), ['sld']), /AS FOUND/, 'model.noFound: as before');
  assert.doesNotMatch(txt(r0.model, ['sld', 'detailed']), /AS FOUND/, 'older work: nothing new');
  assert.deepEqual(r1.ctx.J.conf, [], 'no conflict');
  // a join found on a fiber a leg uses: the leg moves to free fibers (the app's choice follows); a splice of this work kept by the user: left out, said
  const c0 = r0.ctx.J.conns[0], onR = c0.pieces.find((p) => p.k === R).list; assert.deepEqual(onR, [13, 14]);
  const r2 = run({ asf: { d7tp12: [{ a: { k: L, f: 5 }, b: { k: R, f: 13 } }] } }), c2 = r2.ctx.J.conns[0];
  assert.ok(!c2.pieces.find((p) => p.k === R).list.includes(13), 'the connection moved off F13'); assert.equal(r2.ctx.J.conf.filter((q) => q.kind === 'found').length, 0);
  const R20 = r0.ctx.J.C('d7tp20'), j0 = R20.joins.find((j) => j.a.f === 13 || j.b.f === 13), e13 = j0.a.f === 13 ? j0.a : j0.b, far = R20.main.ends.find((k) => k !== e13.k);
  const spl = { d7tp20: { joins: R20.joins.map((j) => ({ a: j.a, b: j.b, st: 'planned' })), cut: [...R20.cutBase] } };
  const r3 = run({ spl, asf: { d7tp20: [{ a: { k: e13.k, f: 13 }, b: { k: far, f: 20 } }] } }), C3 = r3.ctx.J.C('d7tp20');
  assert.equal(C3.hit.length, 1, 'the user\'s splice on F13 left out'); assert.equal(C3.joins.length, R20.joins.length - 1);
  assert.ok(r3.ctx.J.conf.some((q) => q.kind === 'found' && /F13 is joined as found to F20/.test(q.text)), 'and said');
  // a join between a new cable and an existing one is not one found (ignored); the same fiber end twice: the first kept
  const r4 = run({ asf: { d7tp20: [{ a: { k: e13.k, f: 30 }, b: { k: R20.ends.find((k) => /d7f2/.test(k)), f: 3 } }], d7tp12: [{ a: { k: L, f: 2 }, b: { k: R, f: 3 } }, { a: { k: L, f: 2 }, b: { k: R, f: 7 } }] } });
  assert.equal(r4.ctx.J.C('d7tp20').found.length, 0); assert.equal(r4.ctx.J.C('d7tp12').found.length, 1);
});

test('cable ends on a side: a moved symbol\'s cables end in the middle of a side and run square; an end set to a side; several on one side spread; older work as before', () => {
  const SP = globalThis.Splice, r = run({});
  const sld = (ed) => { const m = Object.assign({}, r.model, { edits: ed ? { sld: ed } : undefined }); return SP.build(m, ['sld']).sheets[0]; };
  const lines = (sh) => { const o = {}; sh.prims.forEach((p) => { if (p.k === 'pl' && /^cab:/.test(p.part || '') && /^FOC_/.test(p.lay)) o[p.part] = p; }); return o; };
  const boxes = (sh) => SP.partBoxes(sh.prims);
  const square = (p) => p.pts.every((q, i) => !i || Math.abs(q[0] - p.pts[i - 1][0]) < 1e-6 || Math.abs(q[1] - p.pts[i - 1][1]) < 1e-6);
  /* the side a point is on, with how far along it (0..1) */
  const sideOf = (q, b) => { const e = 0.02; if (Math.abs(q[0] - b[0]) < e) return ['L', (q[1] - b[1]) / (b[3] - b[1])]; if (Math.abs(q[0] - b[2]) < e) return ['R', (q[1] - b[1]) / (b[3] - b[1])];
    if (Math.abs(q[1] - b[3]) < e) return ['T', (q[0] - b[0]) / (b[2] - b[0])]; if (Math.abs(q[1] - b[1]) < e) return ['B', (q[0] - b[0]) / (b[2] - b[0])]; return null; };
  const s0 = sld(null), L0 = lines(s0), K = Object.keys(L0), kA = K.find((k) => /~d7tp12~d7tp20$/.test(k)), kB = K.find((k) => /~d7site02~d7tp20$/.test(k)), kC = K.find((k) => /~d7site01~d7tp12$/.test(k));
  assert.ok(kA && kB && kC, 'the cables at CL-0720: ' + K.join(', '));
  // older work (no edits) and a symbol moved by nothing: each line as the plan draws it (two points)
  K.forEach((k) => assert.equal(L0[k].pts.length, 2, k));
  // the closure at d7tp20 moved well down: its three cables end in the middle of a side of each box, square; the cable away from it as before
  const s1 = sld({ 'sym:d7tp20': { dx: 6, dy: -40 } }), L1 = lines(s1), B1 = boxes(s1), t20 = B1.get('sym:d7tp20').box;
  K.filter((k) => /d7tp20/.test(k)).forEach((k) => {
    const p = L1[k]; assert.ok(square(p), k + ' runs square: ' + JSON.stringify(p.pts));
    const ends = [p.pts[0], p.pts[p.pts.length - 1]].map((q) => sideOf(q, t20)).filter(Boolean); assert.equal(ends.length, 1, k + ' ends once on a side of the moved box');
    assert.ok(Math.abs(ends[0][1] - 0.5) < 0.01, k + ' in the middle of its side: ' + ends[0]); assert.ok(p.sides && p.sides.d7tp20 === ends[0][0], 'the side said on the line');
  });
  assert.equal(L1[kA].sides.d7tp20, 'L', 'facing the other end (CL-0712 to its left)'); assert.equal(L1[kB].sides.d7tp20, 'B', 'the exchange below it');
  assert.deepEqual(L1[kC].pts, L0[kC].pts, 'a cable whose ends did not move: as before');
  // its words with it: near the new line, not where the plan put them
  const wd = (sh, k) => sh.prims.filter((p) => p.part === 'clbl:' + k.slice(4) && p.k === 'tx').map((p) => p.p);
  const w0 = wd(s0, kA)[0], w1 = wd(s1, kA)[0]; assert.ok(Math.hypot(w1[0] - w0[0], w1[1] - w0[1]) > 1, 'the words moved');
  const dSeg = (q, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / l)) : 0; return Math.hypot(q[0] - a[0] - t * vx, q[1] - a[1] - t * vy); };
  const near = (q, p) => Math.min(...p.pts.slice(1).map((b, i) => dSeg(q, p.pts[i], b)));
  assert.ok(near(w1, L1[kA]) < near(w0, L0[kA]) + 0.5, 'as near its line as before: ' + near(w1, L1[kA]).toFixed(2));
  // an end set to a side (nothing moved): that side's middle, the other end facing it; the DXF draws the same line
  const s2 = sld({ ['cab:' + kA.slice(4)]: { at: { d7tp20: 'T' } } }), L2 = lines(s2), B2 = boxes(s2), p2 = L2[kA];
  const e2 = sideOf(p2.pts[p2.pts.length - 1], B2.get('sym:d7tp20').box) || sideOf(p2.pts[0], B2.get('sym:d7tp20').box); assert.ok(square(p2)); assert.equal(e2[0], 'T'); assert.ok(Math.abs(e2[1] - 0.5) < 0.001);
  assert.deepEqual(L2[kB].pts, L0[kB].pts, 'the other cables as before');
  const dxf = SP.toDXF([s2]), n2 = p2.pts.length; assert.ok(n2 >= 3, 'bent'); assert.ok(dxf.indexOf('FOC_EXIST') >= 0);
  // two ends set on one side: spread along it (a third and two thirds)
  const s3 = sld({ ['cab:' + kA.slice(4)]: { at: { d7tp20: 'B' } }, ['cab:' + kB.slice(4)]: { at: { d7tp20: 'B' } } }), L3 = lines(s3), b3 = boxes(s3).get('sym:d7tp20').box;
  const tt = [kA, kB].map((k) => { const p = L3[k]; return [p.pts[0], p.pts[p.pts.length - 1]].map((q) => sideOf(q, b3)).filter(Boolean)[0]; });
  assert.deepEqual(tt.map((x) => x[0]), ['B', 'B']); assert.deepEqual(tt.map((x) => +x[1].toFixed(2)).sort(), [0.33, 0.67]);
  // (stage 32, item 92) a cable line moved by hand: never off its boxes; square, both ends on a side of its two boxes, through where it was dropped
  const s4 = sld({ 'sym:d7tp20': { dx: 6, dy: -40 }, ['cab:' + kA.slice(4)]: { dx: 0, dy: 3 } }), p4 = lines(s4)[kA], B4 = boxes(s4);
  assert.ok(square(p4), 'square: ' + JSON.stringify(p4.pts)); assert.notDeepEqual(p4.pts, L1[kA].pts, 'not the line it had before the move');
  [p4.pts[0], p4.pts[p4.pts.length - 1]].forEach((q) => assert.ok(['sym:d7tp12', 'sym:d7tp20'].some((b) => sideOf(q, B4.get(b).box)), 'an end on a side of its box: ' + q));
  // Auto again (the side removed): as the plan draws it
  assert.deepEqual(lines(sld({ ['cab:' + kA.slice(4)]: { at: {} } }))[kA].pts, L0[kA].pts);
});

/* (stage 32, Q9, Q10, Q12) made-up models: a chain of closures with a dummy NAP each, split over two sheets side by side; a site with 40 dummy NAPs */
test('sheets and print: no sheet edge through a closure, match lines between sheets, a CONNECTIONS table that does not fit alone after the single line', () => {
  const SP = globalThis.Splice;
  const chain = (o) => { const pts = [{ id: 'A', type: 'site', name: 'DEMO WEST EXCHANGE', code: 'DMO1', status: 'existing', fdu: 'DMO1_FDU_001', ports: 96, active: '1-4' }, { id: 'B', type: 'site', name: 'DEMO EAST EXCHANGE', code: 'DMO2', status: 'existing', fdu: 'DMO2_FDU_001', ports: 96, active: '1-4' }], cables = [], links = [];
    let prev = 'A'; for (let i = 1; i <= 5; i++) { const id = 'C' + i; pts.push({ id, type: 'closure', name: 'CL-90' + (10 + i), status: 'new', coords: '' }); cables.push({ id: 'k' + i, name: 'DEMO-48-L' + i, from: prev, to: id, size: 48, fpt: 12, status: 'new' }); prev = id;
      pts.push({ id: 'D' + i, type: 'dnap', name: 'DN-90' + (10 + i), status: 'new', coords: '' }); cables.push({ id: 'd' + i, name: 'DEMO-12-D' + i, from: id, to: 'D' + i, size: 12, fpt: 12, status: 'new' }); links.push({ id: 'l' + i, a: 'A', b: 'D' + i, fibers: 2, state: 'tested' }); }
    cables.push({ id: 'k6', name: 'DEMO-48-L6', from: prev, to: 'B', size: 48, fpt: 12, status: 'new' }); links.push({ id: 'lb', a: 'A', b: 'B', fibers: 4, state: 'tested' });
    return Object.assign({ kind: 'access', fpt: 12, stage: 'plan', title: {}, points: pts, cables, links, edits: { det: { '@fit': [2, 1] } } }, o); };
  const cuts = (m) => { const r = SP.build(Object.assign({}, m, { modelSpace: true }), ['detailed']), B = new Map();
    r.sheets[0].prims.forEach((q) => { if (!q.part || !/^sym:/.test(q.part)) return; const b = SP.primBox([q]), o = B.get(q.part); B.set(q.part, o ? [Math.min(o[0], b[0]), Math.min(o[1], b[1]), Math.max(o[2], b[2]), Math.max(o[3], b[3])] : b); });
    const fr = r.plan.mspace.det.frames, out = []; B.forEach((b, k) => fr.forEach((f) => [f.r.x0, f.r.x1].forEach((X) => { if (b[0] < X - 0.5 && b[2] > X + 0.5) out.push(k); }))); return [...new Set(out)].sort(); };
  // Q9: the edge between the two sheets cut CL-9013 and DN-9012; now it cuts nothing
  assert.deepEqual(cuts(chain({ noEdgeDodge: true })), ['sym:C3', 'sym:D2'], 'as before: the edge through a closure');
  assert.deepEqual(cuts(chain()), [], 'no sheet edge through an element');
  // Q10: each sheet names the other along the edge they share (the sheets as they print: the single line first)
  const r = SP.build(chain(), ['sld', 'detailed']), det = r.sheets.map((s, i) => [s, i + 1]).filter(([s]) => s.vw === 'det');
  assert.equal(det.length, 2);
  const ml = det.map(([s]) => s.prims.filter((q) => q.part === 'match' && q.k === 'tx').map((q) => q.s));
  assert.deepEqual(ml, [['MATCH LINE · SEE SHEET ' + det[1][1]], ['MATCH LINE · SEE SHEET ' + det[0][1]]]);
  assert.ok(det.every(([s]) => s.prims.some((q) => q.part === 'match' && (q.k === 'ln' || q.k === 'pl') && q.lay === 'MATCH')), 'a match line on each');
  assert.equal(SP.build(chain({ noMatch: true }), ['detailed']).sheets.flatMap((s) => s.prims).filter((q) => q.part === 'match').length, 0, 'model.noMatch: none');
  // Q12: 40 connections: the table alone on the sheet after the single line, each row once; 8: on the single line's sheet as before
  const star = (n, o) => { const pts = [{ id: 'A', type: 'site', name: 'DEMO EXCHANGE', code: 'DMO1', status: 'existing', fdu: 'DMO1_FDU_001', ports: 288, active: '1-4' }], cables = [], links = [];
    for (let i = 1; i <= n; i++) { pts.push({ id: 'N' + i, type: 'dnap', name: 'DN-' + (100 + i), status: 'new', coords: '' }); cables.push({ id: 'c' + i, name: 'DEMO-' + i, from: 'A', to: 'N' + i, size: 12, fpt: 12, status: 'new' }); links.push({ id: 'l' + i, a: 'A', b: 'N' + i, fibers: 2, state: 'tested' }); }
    return Object.assign({ kind: 'access', fpt: 12, stage: 'plan', title: {}, points: pts, cables, links }, o); };
  const rows = (sh) => sh.prims.filter((q) => q.part === 'conn' && q.k === 'tx' && /^DN-1\d\d P/.test(q.s)).length, drawn = (sh) => sh.prims.filter((q) => /^(sym|cab):/.test(q.part || '')).length;
  const big = SP.build(star(40), ['sld']).sheets, old = SP.build(star(40, { noAlone: true }), ['sld']).sheets, small = SP.build(star(8), ['sld']).sheets;
  assert.equal(old.length, 1, 'as before: one sheet, the table under the diagram');
  assert.equal(big.length, 2); assert.equal(rows(big[0]), 0, 'not on the diagram\'s sheet'); assert.ok(drawn(big[0]) > 0);
  assert.equal(rows(big[1]), 40, 'every row on the last sheet'); assert.equal(drawn(big[1]), 0, 'alone'); assert.equal(big[1].label, 'Connections');
  assert.equal(small.length, 1); assert.equal(rows(small[0]), 8, 'a table that fits: with the diagram');
});

/* (stage 34) the owner's 18th feedback, the engine's side, on the made-up project: two connections from the small cell (PINEWOOD's and
   RIVERSIDE's, 3 fibers each) along one cable into CL-0720 */
const run2 = (more) => run(Object.assign({ to: ['d7site01', 'd7site02'], count: 3 }, more || {}));
const sheetsOf = (m, v) => globalThis.Splice.build(m, [v]).sheets;
const centre = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];

test('the fibers\' ranges on their sides (item 107): at CL-0720 the cable from the small cell carries F1-3 (to PINEWOOD, by CL-0712) and F4-6 (to RIVERSIDE): each its own words, no comma, beside the line on the side of the cable it is spliced into; one range alone stays where it was', () => {
  const SP = globalThis.Splice, r = run2(), sh = sheetsOf(r.model, 'sld')[0], P = sh.prims;
  // (beta 7.57, E2: the fibers' words at a point are fib:<their cable's own key>|<the point>|<the piece>, read by Splice.partParse)
  const fibAt = (q) => { const a = SP.partParse(q.part || '', 'sld'); return q.k === 'tx' && a.kind === 'fib' && a.id === 'd7tp20' && a.pc != null; };
  const at = P.filter(fibAt);
  const byCab = {}; at.forEach((q) => { const c = SP.partParse(q.part, 'sld').cab; (byCab[c] = byCab[c] || []).push(q); });
  const two = Object.values(byCab).find((L) => L.length === 2); assert.ok(two, 'a cable end with two ranges: ' + at.map((q) => q.part + ' ' + q.s).join(' | '));
  two.sort((a, b) => String(a.s).localeCompare(String(b.s)));
  assert.deepEqual(two.map((q) => q.s), ['F1-3', 'F4-6'], 'each range its own words, no comma');
  assert.notEqual(two[0].part, two[1].part, 'each its own part');
  // the cable's line there (the small cell's cable into CL-0720) and the two cables it is spliced into
  const cab = P.find((q) => q.k === 'pl' && q.part === 'cab:d7f2~d7tn20~d7tp20'), me = centre(SP.primBox(P.filter((q) => q.part === 'sym:d7tp20')));
  const end = cab.pts.reduce((b, p) => (Math.hypot(p[0] - me[0], p[1] - me[1]) < Math.hypot(b[0] - me[0], b[1] - me[1]) ? p : b));
  const nxt = cab.pts[cab.pts.indexOf(end) === 0 ? 1 : cab.pts.length - 2], u = [nxt[0] - end[0], nxt[1] - end[1]];
  const side = (p) => Math.sign(u[0] * (p[1] - end[1]) - u[1] * (p[0] - end[0]));
  const s1 = side(centre(SP.primBox([two[0]]))), s2 = side(centre(SP.primBox([two[1]])));
  assert.ok(s1 && s2 && s1 !== s2, 'on the two sides of the line, never across it');
  const far = (id) => centre(SP.primBox(P.filter((q) => q.part === 'sym:' + id)));
  assert.equal(s1, side(far('d7tp12')), 'F1-3 on the side of the cable to CL-0712 (PINEWOOD)');
  assert.equal(s2, side(far('d7site02')), 'F4-6 on the side of the cable to RIVERSIDE');
  // the words never on the line
  two.forEach((q) => { const b = SP.primBox([q]); assert.ok(!cab.pts.some((p, i) => i && segHits(cab.pts[i - 1], p, b)), q.s + ' clear of the line'); });
  // one connection only: its range as before (one piece, beside the line where the app put it)
  const r1 = run2({ to: ['d7site01'], count: 3 }), P1 = sheetsOf(r1.model, 'sld')[0].prims.filter(fibAt);
  assert.ok(P1.every((q) => !/,/.test(q.s)), 'no comma: ' + P1.map((q) => q.s));
});
/** a segment a-b through box b (x0, y0, x1, y1) */
function segHits(a, c, b) { for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t; if (x > b[0] + 0.05 && x < b[2] - 0.05 && y > b[1] + 0.05 && y < b[3] - 0.05) return true; } return false; }

test('reserve ports\' details (item 109): site name, site ID (PLA ID), project, reserve date; PORT NOTES print P13-16 RESERVED 2026-12-08: SAMPLE SITE (PLA-0000) / SAMPLE PROJECT; an older note (site, proj) reads its project; no date: RESERVED:; a broken port as before', () => {
  /* ((beta 7.57, E22) each note wrapped to its box's width: its lines read together, each one a note's start (P…) or the rest of the one before) */
  const pnJoin = (L) => L.reduce((o, t) => { if (o.length && !/^(PORT NOTES|P\d)/.test(t)) o[o.length - 1] += ' ' + t; else o.push(t); return o; }, []);
  const notes = (pn, pst) => { const r = run2({ term: { d7site01: { pst, pn } } }), P = sheetsOf(r.model, 'detailed').flatMap((s) => s.prims); return { pnote: r.model.points.find((p) => p.id === 'd7site01').pnote, lines: pnJoin(P.filter((q) => q.k === 'tx' && q.part === 'lbl:d7site01:pn').map((q) => q.s)) }; };
  const R = { site: 'Sample Site', siteId: 'PLA-0000', project: 'Sample Project', date: '2026-12-08' }, pst = { 13: 'reserve', 14: 'reserve', 15: 'reserve', 16: 'reserve', 20: 'broken' };
  const a = notes({ 13: R, 14: R, 15: R, 16: R, 20: { m: 1250, rem: 'Cut near pole 12' } }, pst);
  assert.deepEqual(a.pnote[13], R, 'the model: the four details');
  assert.deepEqual(a.lines, ['PORT NOTES', 'P13-16 RESERVED 2026-12-08: SAMPLE SITE (PLA-0000) / SAMPLE PROJECT', 'P20 BROKEN AT 1,250 m: CUT NEAR POLE 12']);
  // an older note: { site, proj }; no date, no ID
  const o = { site: 'Old Site', proj: 'Old Project' }, b = notes({ 13: o, 14: o, 15: o, 16: o }, { 13: 'reserve', 14: 'reserve', 15: 'reserve', 16: 'reserve' });
  assert.deepEqual(b.pnote[13], { site: 'Old Site', project: 'Old Project' }, 'its proj read as its project');
  assert.deepEqual(b.lines, ['PORT NOTES', 'P13-16 RESERVED: OLD SITE / OLD PROJECT']);
  // the date alone; the ID alone; a date not a date is left out
  const c = notes({ 13: { date: '2026-12-08' }, 14: { siteId: 'PLA-0000' }, 15: { site: 'Sample Site', date: '08/12/2026' } }, { 13: 'reserve', 14: 'reserve', 15: 'reserve' });
  assert.deepEqual(c.lines, ['PORT NOTES', 'P13 RESERVED 2026-12-08', 'P14 RESERVED: PLA-0000', 'P15 RESERVED: SAMPLE SITE']);
});

test('a highlight (item 110) as the Drawing\'s: any colour (the nearest of the DXF\'s colours there), a box a little larger than the words, turned with them; in the DXF a SOLID on HILITE', () => {
  const SP = globalThis.Splice, r = run2(), m = clone(r.model);
  m.edits = { sld: { 'lbl:d7tp20:n': { hl: '#ABCDEF', rot: 30 }, 'lbl:d7site01:r': { hl: '#FFFF00' } } };
  const sh = sheetsOf(m, 'sld')[0], f = sh.prims.find((q) => q.k === 'fl' && q.lay === 'HILITE' && q.part === 'lbl:d7tp20:n');
  assert.ok(f, 'its fill'); assert.equal(f.col.rgb, '#ABCDEF', 'its own colour'); assert.ok(f.col.aci >= 1 && f.col.aci <= 9, 'and a DXF colour');
  const e = [f.pts[1][0] - f.pts[0][0], f.pts[1][1] - f.pts[0][1]], ang = Math.atan2(e[1], e[0]) * 180 / Math.PI;
  assert.ok(Math.abs(ang - 30) < 0.5, 'turned with the words: ' + ang.toFixed(1) + '°');
  const tx = sh.prims.filter((q) => q.k === 'tx' && q.part === 'lbl:d7tp20:n');
  assert.ok(tx.length && tx.every((q) => q.rot === 30), 'the words turned 30°');
  const inQ = (p) => { const P = f.pts; let s = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); if (c) { if (s && c !== s) return false; s = c; } } return true; };
  tx.forEach((q) => assert.ok(inQ(q.p), 'its words inside the turned box'));
  const ar = Math.hypot(...e) * Math.hypot(f.pts[2][0] - f.pts[1][0], f.pts[2][1] - f.pts[1][1]), ab = SP.primBox([f]), aa = (ab[2] - ab[0]) * (ab[3] - ab[1]);
  assert.ok(ar < aa * 0.8, 'not the larger level box round it');
  const g = sh.prims.find((q) => q.k === 'fl' && q.lay === 'HILITE' && q.part === 'lbl:d7site01:r'); assert.ok(g && g.col.rgb === '#FFFF00' && g.col.aci === 2, 'yellow: ACI 2');
  assert.ok(g.pts[0][1] === g.pts[1][1], 'level words: a level box');
  const dxf = SP.toDXF([sh]); assert.ok((dxf.match(/\nSOLID\r?\n\s*5\r?\n[0-9A-F]+\r?\n\s*330\r?\n17\r?\n\s*100\r?\nAcDbEntity\r?\n\s*8\r?\nSPL_HILITE\r?\n/g) || []).length >= 4, 'SOLIDs on its HILITE layer'); /* ((beta 7.59) the DXF is AutoCAD 2000's: a SOLID's handle, owner and AcDbEntity before its layer) */
});

test('the detailed drawing\'s boxes (item 115): no EXIST. ODF or PROP. ODF in an ODF\'s box (the legend says it: NEW ODF, EXISTING ODF); a dummy NAP keeps DUMMY NAP (its box looks like an ODF\'s); an existing dummy NAP has its own legend entry; the Broadband drawing keeps PROP. ODF', () => {
  const SP = globalThis.Splice, r = run2(), det = (m) => sheetsOf(m, 'detailed').flatMap((s) => s.prims);
  const P = det(r.model), T = P.filter((q) => q.k === 'tx').map((q) => String(q.s)), leg = P.filter((q) => q.k === 'tx' && q.part === 'legend').map((q) => String(q.s));
  assert.ok(!T.some((t) => /EXIST\. ODF|PROP\. ODF/.test(t)), 'no ODF type words on the sheet');
  assert.ok(leg.includes('EXISTING ODF') && leg.includes('NEW ODF'), 'the legend: ' + leg.join(' | '));
  assert.ok(leg.includes('PROPOSED CLOSURE') && leg.includes('EXISTING CLOSURE') && leg.includes('DUMMY NAP (SMALL CELL)'), 'every kind on the sheet');
  assert.ok(P.some((q) => q.k === 'tx' && q.s === 'DUMMY NAP' && q.part === 'sym:d7pp20'), 'the dummy NAP\'s box keeps DUMMY NAP');
  // an existing dummy NAP: EXISTING DUMMY NAP (SMALL CELL) in blue
  const m = clone(r.model); m.points.find((p) => p.id === 'd7pp20').status = 'existing';
  const P2 = det(m), leg2 = P2.filter((q) => q.k === 'tx' && q.part === 'legend').map((q) => String(q.s));
  assert.ok(leg2.includes('EXISTING DUMMY NAP (SMALL CELL)') && !leg2.includes('DUMMY NAP (SMALL CELL)'), 'its own entry: ' + leg2.join(' | '));
  assert.ok(P2.some((q) => q.part === 'legend' && q.lay === 'DNAP_EXIST'), 'its symbol blue');
  // the DXF and the PDF draw what the sheets hold
  const sh = sheetsOf(r.model, 'detailed'); assert.ok(!/EXIST\. ODF|PROP\. ODF/.test(SP.toDXF(sh)), 'not in the DXF');
  // Broadband: the ODF's box and the NAPs' are the same black box, its legend has no ODF: PROP. ODF kept
  const bb = SP.build(clone(SP.samples.broadband.model), ['detailed']).sheets.flatMap((s) => s.prims).filter((q) => q.k === 'tx').map((q) => q.s);
  assert.ok(bb.includes('PROP. ODF'), 'Broadband: kept');
});

test('edits stay on their cable (beta 7.57, E2): len, clbl, cab, fib and spl edited on one cable, a closure before it hidden: every edit is still on that cable', () => {
  const SP = globalThis.Splice, PK = SP.partKey, C = 'd7f2~d7tn20~d7tp20', MARK = { col: { rgb: '#ff00ff', aci: 6 } };
  const E = { sld: { [PK.len(C)]: MARK, ['clbl:' + C]: MARK, ['cab:' + C]: MARK, [PK.fibS(C, 'd7tp20')]: MARK }, det: { ['cab:' + C]: MARK, ['clbl:' + C]: MARK, [PK.fibD(C, 1)]: MARK, [PK.spl('d7tp20', C, 1)]: MARK } };
  const go = (A) => { const P = proj(); return PIPE.recompute(P, { v: 2, A: Object.assign(answered(P), A), E: clone(E), set: { tube: 'lowest', ek: 2 } }, { stage: 'plan' }); };
  const look = (r, v) => SP.build(Object.assign({}, r.model, { modelSpace: true }), [v === 'det' ? 'detailed' : 'sld']).sheets[0].prims.filter((q) => q.col && q.col.rgb === '#ff00ff');
  const sum = (r) => ['sld', 'det'].map((v) => { const m = look(r, v); m.forEach((q) => assert.equal(SP.partParse(q.part || q.ldr, v).cab, C, v + ' ' + (q.part || q.ldr) + ': on the cable edited')); /* (ldr: the arrow of the cable's words, drawn with them) */
    return { parts: [...new Set(m.map((q) => q.part).filter(Boolean))].sort(), words: m.filter((q) => q.k === 'tx').map((q) => q.s).sort() }; });
  const r0 = go({}), r1 = go({ hide: { d7tp12: true } });
  assert.equal(r0.ctx.kmap[3], C); assert.equal(r1.ctx.kmap[2], C, 'CL-0712 hidden: the cable is one place earlier in the list');
  const s0 = sum(r0), s1 = sum(r1);
  assert.deepEqual(s0[0].parts, Object.keys(E.sld).map((k) => (k === PK.fibS(C, 'd7tp20') ? PK.fibS(C, 'd7tp20', 'd7site01') : k)).sort(), 'the single line: the four edits drawn');
  assert.deepEqual(s0[1].parts, Object.keys(E.det).sort(), 'the detailed drawing: the four edits drawn');
  assert.deepEqual(s1, s0, 'the same parts and the same words after CL-0712 is hidden');
  assert.ok(s1[0].words.includes('1,001m') && !s1[0].words.includes('1,000m'), 'its own length, not the next cable\'s: ' + s1[0].words);
  assert.deepEqual(r1.E, E, 'the edits as they were (nothing renamed)');
});

test('an As-Built tag stays on its leg (beta 7.57, E19): tags named by the leg\'s other end; a leg before it not built yet moves no edit; a tag edited on 7.56 read once', () => {
  const SP = globalThis.Splice, MARK = { col: { rgb: '#ff00ff', aci: 6 } };
  /* the engine's made-up sample "Ask 2" with two new sites more, each with a leg to BALIWAG (l) */
  const model = (st) => { const m = clone(SP.samples.ask2.model); m.stage = 'built';
    m.points.push({ id: 'm', type: 'site', name: 'DEMO MAGSAYSAY', status: 'new', ports: 24 }, { id: 'n', type: 'site', name: 'DEMO NARRA', status: 'new', ports: 24 });
    m.cables.push({ id: 'k6', fid: 'r5', from: 'c1', to: 'm', size: 24, status: 'new', length: 300, used: '' }, { id: 'k7', fid: 'r6', from: 'c2', to: 'n', size: 24, status: 'new', length: 400, used: '' });
    m.links = [{ id: 'g1', a: 'k', b: 'l', fibers: 2, state: st[0] }, { id: 'g3', a: 'm', b: 'l', fibers: 2, state: st[1] }, { id: 'g4', a: 'n', b: 'l', fibers: 2, state: st[2] }]; return m; };
  const marked = (m, E) => SP.build(Object.assign({}, m, { modelSpace: true, edits: { sld: E, det: {} } }), ['sld']).sheets[0].prims.filter((q) => q.k === 'tx' && q.col && q.col.rgb === '#ff00ff').map((q) => q.part + ' ' + q.s);
  assert.deepEqual(marked(model(['spliced', 'tested', 'spliced']), { 'tag:l|m': MARK }), ['tag:l|m TESTED END TO END']);
  assert.deepEqual(marked(model(['future', 'tested', 'spliced']), { 'tag:l|m': MARK }), ['tag:l|m TESTED END TO END'], 'MABINI\'s leg not built yet: the edit stays on DEMO MAGSAYSAY\'s tag');
  const r = SP.editsNow({ sld: { 'tag:l:1': MARK }, det: {} }, model(['spliced', 'tested', 'spliced']));
  assert.deepEqual(r.E.sld, { 'tag:l|m': MARK }, '7.56\'s tag:l:1 (the second tag there) on its leg');
  const P = proj(), o = PIPE.recompute(P, { v: 2, A: answered(P), E: { sld: { 'tag:d7site01:0': MARK }, det: {} }, set: { tube: 'lowest' } }, { stage: 'built' });
  assert.deepEqual(o.E.sld, { 'tag:d7site01|d7pp20': MARK }, 'the made-up project: PINEWOOD\'s tag by the small cell');
});

test('a text box stays where it was put (beta 7.57, E15): its own place (A.texts[i].at) given as it is added; another added, or a closure hidden, moves none; an older project\'s offset read once, drawn where it was', () => {
  const SP = globalThis.Splice;
  const go = (A, E) => { const P = proj(); return PIPE.recompute(P, { v: 2, A: Object.assign(answered(P), A), E: clone(E || { sld: {}, det: {} }), set: { tube: 'lowest', ek: 2 } }, { stage: 'plan' }); };
  /* as the page does on each change: a text box with no place given the place it is drawn at */
  const placed = (A, E) => { const r = go(A, E), st = { A: r.A, E: r.E }; return PIPE.notesAt(st, r.ctx) ? go(st.A, st.E) : r; };
  /* where a part is on the single line, in the drawing's units, from a symbol that stays (PINEWOOD EXCHANGE's) */
  const at = (r, k) => { const b = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['sld']), pl = b.place.sld, S = b.sheets[0].prims;
    const one = (key) => { const Q = S.filter((q) => q.part === key).flatMap((q) => (q.k === 'tx' ? [q.p] : q.pts || [])); return [Math.min(...Q.map((p) => p[0])), Math.min(...Q.map((p) => p[1]))]; };
    const a = one(k), s = one('sym:d7site01'); return [+((a[0] - s[0]) / pl.s).toFixed(3), +((a[1] - s[1]) / pl.s).toFixed(3)]; };
  const T1 = { id: 't1', s: 'DEMO NOTE ONE' }, T2 = { id: 't2', s: 'DEMO NOTE TWO' }, MOVE = { sld: { 'note:t1': { dx: 10, dy: -3, pl: 1 } }, det: {} };
  /* (drawn exactly as before it had a place: the drawing's parts where they were, to the hundredth of a millimetre) */
  const all = (r) => JSON.stringify(SP.build(Object.assign({}, r.model, { modelSpace: true }), ['sld']).sheets[0].prims.map((q) => (q.p || (q.pts || [])[0] || []).map((v) => v.toFixed(2))));
  /* added: its place given (where it is stacked), its move by hand kept as its edit, from that place now */
  const r1 = placed({ texts: [T1] }, MOVE), p1 = at(r1, 'note:t1');
  assert.ok(Array.isArray(r1.A.texts[0].at) && r1.A.texts[0].at.length === 2, 'its own place: ' + JSON.stringify(r1.A.texts[0]));
  assert.deepEqual(r1.E.sld['note:t1'], MOVE.sld['note:t1'], 'its move by hand kept as it was');
  assert.deepEqual(p1, at(go({ texts: [T1] }, MOVE), 'note:t1'), 'drawn where it was');
  assert.equal(all(r1), all(go({ texts: [T1] }, MOVE)), 'the whole drawing as before');
  /* another added: the first stays; the second above the drawing, on a row of its own */
  const r2 = placed({ texts: [r1.A.texts[0], T2] }, r1.E), p2 = at(r2, 'note:t2');
  assert.deepEqual(at(r2, 'note:t1'), p1, 'another text box added: the first one stays');
  assert.ok(Math.abs(p2[1] - p1[1]) >= 4.5 || Math.abs(p2[0] - p1[0]) > 40, 'the second not on the first: ' + p1 + ' / ' + p2);
  /* a closure hidden (CL-0720, the drawing's top lower): none moves */
  const h = placed({ texts: r2.A.texts, hide: { d7tp20: true } }, r2.E);
  assert.deepEqual([at(h, 'note:t1'), at(h, 'note:t2')], [p1, p2], 'CL-0720 hidden: the text boxes stay');
  assert.deepEqual(h.A.texts, r2.A.texts, 'their places as saved');
  /* (before: a place stacked by order and count, an offset from it: they moved) */
  assert.notDeepEqual(at(go({ texts: [T1, T2] }, MOVE), 'note:t1'), at(go({ texts: [T1] }, MOVE), 'note:t1'), '(an older project: the first moved when another was added)');
  /* read once: given its place, nothing more to give */
  assert.equal(PIPE.notesAt({ A: h.A, E: h.E }, h.ctx), false);
});
