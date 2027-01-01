/* What the owner saw (24 Dec 2026, two photos of the detailed splicing of a CORE / ACCESS plan): "fix this line that are not correctly connected to other
   lines": beside an ODF or a dummy NAP each fiber's line ran on past the place where its fan to the cable begins (2 mm of line going nowhere); "avoid also
   the photo5 scenario wherein the cable splicing inside nap is not intuitively understood and it complicate the fiber numbering due to this kind of drawing
   of lines": a dummy NAP whose next cable starts on another row had F1-F12 on the right 5 rows higher than F1-F12 on the left, each fiber turning at
   a place of its own, like stairs; and even where both sides were level the splices' dots stood on a slope.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   The rule it guards (splice.js [E79], a drawing in rows as of 7.71):
   - a fiber's line ends where its fan begins: no line of a fiber runs back over itself, on any made-up network;
   - a dummy NAP with one cable in and one out: F1 across from F1, F2 from F2 …: the same height on both sides, whether the next cable goes on in the row or from
     a lettered tag; the splices' dots in one column in the middle;
   - where the two cables cannot be level (a box with more than two): one slope across, no line up and down inside the box.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-straight-across-in-dummy-nap.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = path.resolve(__dirname, '..', '..', 'app');
require(path.join(R, 'dxftpl.js')); require(path.join(R, 'modules/splice/splice.js')); require(path.join(R, 'modules/splice/ask.js')); const PIPE = require(path.join(R, 'modules/splice/pipe.js')); const AK = globalThis.Ask, SP = globalThis.Splice;
const T = require('../splice-trunk-fixture.cjs'), L = require('../splice-loop-fixture.cjs'), F = require('../splice-fixture.cjs');
const LAT0 = 12.4, LON0 = 122.3, M = 6371000 * Math.PI / 180; // (a made-up spot)

/** A made-up light cable (L12) from one site to another, `len` m long, poles 100 m apart, a dummy NAP at each of `naps` (m). */
function line(len, naps) {
  const recs = [], xs = [0]; for (let x = 50; x < len; x += 100) xs.push(x); xs.push(len);
  xs.forEach((x) => { const site = !x || x === len, nap = naps.includes(x);
    recs.push({ id: 'e' + x, element: site ? 'Site' : 'Pole', poleId: site ? `DEMO SITE ${x ? 'B' : 'A'} / DMO97${x ? 1 : 0}` : `PP-${9000 + x / 50}`, status: site ? 'New' : 'Proposed', siteKind: site ? 'Tower' : '', closure: false, closureId: '', nap, napId: nap ? `DNP-${9000 + x / 50}` : '', nap2: false, nap2Id: '',
      lat: LAT0 + x / M, lon: LON0, boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: nap ? 'Dummy NAP' : '', napSt: nap ? 'New' : '', nap2Type: '', nap2St: '' } }); });
  return { id: 'DEMO STRAIGHT', name: 'DEMO STRAIGHT', site: 'DEMO SITE A', refNames: [], records: recs, title: { company: 'DEMO CONTRACTOR', project: 'DEMO STRAIGHT', planId: '', site: 'DEMO SITE A', exchange: '', dwgNo: '', date: '2026-12-01', note: '', sign: [] },
    runs: [{ fid: 'r1', n: 1, ex: false, size: 12, cab: 'L12', fam: '', notSet: false, fpt: 12, cid: '', len, path: recs.map((r) => r.id), sizes: [12, 24, 48, 72, 96, 144] }] };
}
const ans = (a, b, n) => (n ? { start: a, started: true, to: [].concat(b), toDone: true, count: n, countDone: true } : {});
/** The detailed drawing (rows, one canvas): { prims, plan, boxes, model }. det: places kept. */
function detailed(host, A0, det) {
  const P = AK.fromApp(host), A = Object.assign(AK.freshAnswers(P), A0), r = PIPE.recompute(P, { v: 2, A, E: { sld: {}, det: det || {} }, set: { tube: 'lowest', rows: 2, sldRows: 2 } }, { stage: 'plan' });
  const m = SP.build(Object.assign({}, r.model, { modelSpace: true }), ['detailed']), prims = m.sheets[0].prims; return { prims, plan: m.plan, boxes: SP.partBoxes(prims.filter((p) => p.part)), model: r.model };
}
/** The splices drawn inside a dummy NAP: { dots, lines: the fibers' lines across it }. */
function inside(q, id) {
  const b = q.boxes.get('sym:' + id).box, x0 = b[0], x1 = b[2], on = (p) => p[0] > x0 && p[0] < x1 && p[1] > b[1] && p[1] < b[3];
  const box = q.prims.filter((p) => p.k === 'pl' && p.close && p.part === 'sym:' + id).map((p) => p.pts).sort((m, n) => (n[1][0] - n[0][0]) - (m[1][0] - m[0][0]))[0], xs = box.map((p) => p[0]), bx = [Math.min(...xs), Math.max(...xs)];
  return { dots: q.prims.filter((p) => p.k === 'ci' && p.lay === 'SPLICE_NEW' && on(p.c)).map((p) => p.c), lines: q.prims.filter((p) => p.k === 'pl' && !p.close && !p.ov && !p.ldr && p.pts.some((u) => u[0] <= bx[0] + 0.01) && p.pts.some((u) => u[0] >= bx[1] - 0.01) && p.pts.some(on)).map((p) => p.pts) };
}
const back = (q) => q.prims.filter((p) => p.k === 'pl' && !p.close && /^fib:/.test(p.part || '') && p.pts.length > 2).filter((p) => { const s = Math.sign(p.pts[p.pts.length - 1][0] - p.pts[0][0]); return p.pts.some((u, i) => i && (u[0] - p.pts[i - 1][0]) * s < -1e-6); }).length;

test('a fiber\'s line ends where its fan begins: none runs back over itself (seven made-up networks)', () => {
  const C = { 'trunk, 4 fibers': [T.hostData(), ans('tksite1', 'tksite2', 4)], 'trunk, 12 fibers': [T.hostData(), ans('tksite1', 'tksite2', 12)], 'loop of 60 poles': [L.hostData(L.loop({ poles: 60 })), ans('lpsite1', 'lpsite2', 4)], '100 poles, a branch': [L.hostData(L.loop({ poles: 100, branch: true })), ans('lpsite1', 'lpsite2', 2)],
    'small, 6 each': [F.hostData(), ans('d7pp20', ['d7site01', 'd7site02'], 6)], 'small, 12 each': [F.hostData(), ans('d7pp20', ['d7site01', 'd7site02'], 12)], 'two sites, 12 fibers': [line(4200, [450, 1950, 2950, 3950]), ans('e0', 'e4200', 12)] };
  let fans = 0; for (const k of Object.keys(C)) { const q = detailed(...C[k]); assert.equal(back(q), 0, k); assert.equal(q.plan.detClash, 0, `${k}: ${JSON.stringify(q.plan.detClashOf)}`); fans += q.prims.filter((p) => p.k === 'pl' && !p.close && /^fib:/.test(p.part || '') && p.pts.length > 2).length; }
  assert.ok(fans > 300, `fans looked at: ${fans}`);
});

/* (kept rows whose last dummy NAP goes on from a lettered tag to a cable drawn later: as on the owner's sheet) */
const first = () => detailed(line(2100, [450, 1950]), ans('e0', 'e2100', 12)), grown = () => { const q = first(); return detailed(line(4200, [450, 1950, 2950, 3950]), ans('e0', 'e4200', 12), { '@fold': JSON.parse(JSON.stringify(q.plan.detFold)), 'sym:e450': { dx: 0, dy: 1 } }); };
for (const [what, make, ids] of [['the next cable in the same row', first, ['e1950']], ['the next cable from a lettered tag, the rows kept', grown, ['e1950', 'e3950']]]) {
  test(`straight splicing in a dummy NAP, ${what}: F1 across from F1 … F12 from F12, the dots in one column`, () => {
    const q = make(); if (make === grown) assert.ok(q.plan.detFold.rows.some((r) => r.kind === 'flag' && r.from === 'e1950'), 'it goes on from a tag');
    for (const id of ids) { const I = inside(q, id); assert.equal(I.dots.length, 12, `${id}: twelve splices`); assert.equal(I.lines.length, 12, `${id}: twelve lines across`);
      assert.equal(new Set(I.dots.map((c) => c[0].toFixed(2))).size, 1, `${id}: the dots in one column`);
      for (const l of I.lines) assert.ok(Math.max(...l.map((u) => u[1])) - Math.min(...l.map((u) => u[1])) < 0.01, `${id}: straight across: ${JSON.stringify(l)}`);
      /* the same number at both ends of each line */
      const b = q.boxes.get('sym:' + id).box, words = q.prims.filter((p) => p.k === 'tx' && /^F\d+$/.test(p.s)); for (const l of I.lines) { const y = l[0][1], at = words.filter((w) => w.p[1] > y - 0.1 && w.p[1] - y < 1.2 && w.p[0] > b[0] - 6 && w.p[0] < b[2] + 6).map((w) => w.s); assert.ok(at.length === 2 && at[0] === at[1], `${id}: ${at}`); } }
  });
}

test('a dummy NAP with a third cable: no line up and down inside the box', () => {
  const h = line(4200, [450, 1950, 2950, 3950]), at = h.records.find((r) => r.id === 'e1950'), B = [1, 2, 3].map((i) => ({ ...h.records[1], id: 'b' + i, poleId: `PP-95${i}0`, nap: i === 3, napId: i === 3 ? 'DNP-9530' : '', lat: at.lat, lon: LON0 + i * 0.0009, boq: { ...h.records[1].boq, napType: i === 3 ? 'Dummy NAP' : '', napSt: i === 3 ? 'New' : '' } }));
  h.records.push(...B); h.runs.push({ ...h.runs[0], fid: 'r2', n: 2, len: 300, path: ['e1950', 'b1', 'b2', 'b3'] });
  const q = detailed(h, ans('e0', 'e4200', 12)); assert.equal(q.plan.detClash, 0); let n = 0;
  for (const p of q.model.points.filter((x) => x.type === 'dnap')) { const I = inside(q, p.id); n += I.lines.length; for (const l of I.lines) l.forEach((u, i) => { if (i) assert.ok(Math.abs(u[0] - l[i - 1][0]) > 0.01 || Math.abs(u[1] - l[i - 1][1]) < 0.01, `${p.id}: ${JSON.stringify(l)}`); }); }
  assert.ok(n >= 12, `lines across looked at: ${n}`);
});
