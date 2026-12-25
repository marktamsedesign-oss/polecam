/* What the owner asked (24 Dec 2026, a photo of a plan with two 12C sub-feeders drawn on each other): "is there a way where in a cables and its labels does not cover any
   other details or other cables? allow some offset on the cable running on the same road and poles to make them viewable correctly and separately so that the
   implementation team will not see it as a single file due to overlapping but will see it as 2 separate cables".
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards (dxftpl.js, an ODN plan; the app's fibBeside and odnPastBox say which boxes a cable only runs past: job.fibs[].by, .pass):
   - along the poles two cables share, each has its own lane from the start to the end, never crossing, whichever side the road is on. Changed on purpose in Beta 7.76.1 (the owner, 25 Dec 2026:
     "it is ok that the offset is not big but just wide enough to see the cables differently ... we max out the details on the road"): 1.2 m apart at the least (it was 2 m), and no more
     than 2 m where neither has a box beside it (odn-cable-lanes-close-and-apart guards the rest);
   - a box stands on the cable that feeds it; a cable that only runs past it runs beside it, not into it;
   - the way a cable runs past other poles (pass) is not drawn straight as well;
   - the names, lengths, IDs and numbers keep off a cluster's line and off the cables where there is room (7.76.1: the two counted together. Beside two cables that now run close together more
     pole names reach over a cluster's line that leaves no room, 35 of 320 instead of 25, and fewer over the cables, 9 instead of 19);
   - a cable's name stands by its own line: where it runs alone, or on the side where it is the outermost, one name on a side, with clear room round it; else an arrow goes from the
     name to its own line. Each name is the cable's own (SUB-FEEDER 2), on every sheet it runs on, never the size alone (PROPOSED 12C); a drawing whose places are kept (the
     fast edits' lock) comes out the same;
   - CORE and ACCESS: as before (odn-guard-core-access-unchanged).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-cables-beside-each-other.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const N1 = { nap: true, napId: 'L901_N01', napType: 'NAP 1x16', nap2: true, nap2Id: 'L901', nap2Type: 'LCP 1x4' }, N = (n, l) => ({ nap: true, napId: `L${l || 901}_N0${n}`, napType: 'NAP 1x16' });
const lblA = 'PROPOSED 12C AE SUB-FEEDER 1', lblB = 'PROPOSED 12C AE SUB-FEEDER 2';

/** 12 poles 36 m apart (six east, then six north); cable A on every pole with the boxes given; cable B from the first to the pole `to`, recorded there straight (it runs
    past the poles between); flip: the road changes sides half way. */
function job(ver, boxes, o) {
  o = { to: 12, flip: false, second: null, ...(o || {}) }; const J = P.madeUpJob({ photos: {}, markMode: 'num' }), id = (i) => `s${i}`; Object.entries(boxes).forEach(([i, b]) => Object.assign(J.pts[i - 1], b));
  const E0 = J.pts[0].E, N0 = J.pts[0].N, r = (pts) => ({ cls: 'minor', hw: 'residential', name: '', pts });
  J.roads = o.flip ? [r([[E0 - 30, N0 - 5], [E0 + 90, N0 - 5]]), r([[E0 + 92, N0 + 5], [E0 + 175, N0 + 5]]), r([[E0 + 175, N0 + 6], [E0 + 175, N0 + 230]])] : [r([[E0 - 30, N0 - 5], [E0 + 185, N0 - 5], [E0 + 185, N0 + 230]])];
  const pa = Array.from({ length: 12 }, (_, i) => id(i + 1)), pb = pa.slice(0, o.to), st = (path, k) => path.slice(1).map((b, i) => ({ a: path[i], b, k: i + 2 <= o.to ? k : 0, n: i + 2 <= o.to ? 2 : 1 }));
  const past = pb.slice(1, -1).filter((x) => !(o.second || []).includes(x));
  J.fibs = [{ n: 1, cab: 'L12', ex: false, path: pa, lbl: lblA, steps: st(pa, 1), ...(o.second ? { by: o.second } : {}) }, { n: 2, cab: 'L12', ex: false, path: pb, lbl: lblB, steps: st(pb, 0), by: past, ...(o.pass ? { pass: [[pb[0], pb[pb.length - 1]]] } : {}) }];
  if (o.pass) J.spans.push({ ia: pb[0], ib: pb[pb.length - 1], a: J.pts[0], b: J.pts[o.to - 1], len: 180, lenW: 180, cable: 'L12', more: [], runLbls: null });
  J.spans.forEach((s) => { s.cable = 'L12'; s.runLbls = null; }); J.runs = [{ cable: 'L12', label: 'PROPOSED 12C', pts: J.pts.map((p) => [p.E, p.N]) }];
  J.odn = { ver, nap: 16 }; Object.assign(J, o.job || {}); return J;
}
const poly = (e) => { const X = P.gAll(e, 10).map(Number), Y = P.gAll(e, 20).map(Number); return X.map((x, i) => [x, Y[i]]); };
/** what the plan draws: its cables' lines (dashed, wider than the 0.35 mm of a sign), its boxes */
function drawn(J) {
  const r = P.T.build(P.SEED_BL, { ...J, debug: true }), out = { cab: [], box: r.report.inline, tx: [], area: [] };
  for (const e of P.entsOf(r.text).values()) { const ly = String(P.g1(e, 8) || ''); if (e.type === 'LWPOLYLINE' && /foc/i.test(ly) && /DASH|AERCA/i.test(String(P.g1(e, 6) || ''))) out.cab.push(poly(e)); }
  out.mov = r.report.movable; return out;
}
/** how near name b's line comes to name a's, across a, where the two are beside each other (none: Infinity). ((7.76.1) measured where they face each other, not from their middles: two names on spans that turn from
    each other, 5 m apart where they are nearest, were taken for 2.4 m) */
const facing = (a, b) => { const an = (a[4] || 0) * Math.PI / 180, bn = (b[4] || 0) * Math.PI / 180, u = [Math.cos(an), Math.sin(an)]; let m = Infinity; for (let i = 0; i <= 40; i++) { const k = b[2] * (i / 40 - 0.5), dx = b[0] + k * Math.cos(bn) - a[0], dy = b[1] + k * Math.sin(bn) - a[1]; if (Math.abs(dx * u[0] + dy * u[1]) < a[2] / 2 - 0.1) m = Math.min(m, Math.abs(-dx * u[1] + dy * u[0])); } return m; };
const WORDS = new Set(['idtext', 'span', 'cable', 'number', 'details']);
const near = (L, q) => { let b = Infinity; for (let i = 1; i < L.length; i++) { const [x, y] = L[i - 1], dx = L[i][0] - x, dy = L[i][1] - y, l2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((q[0] - x) * dx + (q[1] - y) * dy) / l2)); b = Math.min(b, Math.hypot(q[0] - x - t * dx, q[1] - y - t * dy)); } return b; };
const walk = (L, step) => { const out = []; for (let i = 1; i < L.length; i++) { const [x, y] = L[i - 1], dx = L[i][0] - x, dy = L[i][1] - y, l = Math.hypot(dx, dy); for (let s = 0; s < l; s += step) out.push([x + dx * s / l, y + dy * s / l]); } return out; };

for (const ver of [2, 1]) for (const flip of [false, true]) test(`Version ${ver}${flip ? ', the road changing sides' : ''}: two cables on the same poles are two lines, the box on its own cable`, () => {
  const J = job(ver, ver === 2 ? { 3: N1, 5: N(2), 8: N(3) } : { 3: N1, 5: { ...N(2), nap2: true, nap2Id: '', nap2Type: '' }, 8: N(3) }, { to: 11, flip, pass: true }), r = drawn(J), p0 = [J.pts[0].E, J.pts[0].N], p11 = [J.pts[10].E, J.pts[10].N];
  /* cable B goes in one piece: no box of its own on its way; cable A in pieces, from box to box */
  const B = r.cab.filter((L) => Math.hypot(L[0][0] - p0[0], L[0][1] - p0[1]) < 14 && Math.hypot(L[L.length - 1][0] - p11[0], L[L.length - 1][1] - p11[1]) < 14); assert.equal(B.length, 1, 'cable B: one line from its start to its end'); const A = r.cab.filter((L) => L !== B[0]);
  assert.ok(B[0].length > 2, 'round the corner with the poles, not straight across'); assert.ok(A.length >= 4, 'cable A from box to box'); assert.equal(r.box.length, 3);
  for (const x of r.box) { const d = near(B[0], x.at); assert.ok(d >= x.hh + 0.5, `B beside ${x.b}, ${d.toFixed(2)} m from its middle (its half ${x.hh.toFixed(2)})`); assert.ok(Math.min(...A.map((L) => Math.min(Math.hypot(L[0][0] - x.at[0], L[0][1] - x.at[1]), Math.hypot(L[L.length - 1][0] - x.at[0], L[L.length - 1][1] - x.at[1])))) <= x.hl + 0.7, 'A into it'); }
  const w = walk(B[0], 3).slice(4, -4), d = w.map((q) => Math.min(...A.map((L) => near(L, q)))); assert.ok(Math.min(...d) >= 1.2, `apart all along the way: ${Math.min(...d).toFixed(2)} m at the least`); assert.ok(d.filter((v) => v <= 2).length >= 0.5 * d.length, `close beside each other: ${d.filter((v) => v <= 2).length} of ${d.length} places within 2 m`);
});

test('A box on the other cable stands on that cable\u2019s own lane, and the first cable runs past it', () => {
  const J = job(2, { 3: N1, 4: N(2), 5: N(3), 8: N(1, 902) }, { to: 12, second: ['s8'] }), r = drawn(J); assert.equal(r.box.length, 4); const x = r.box.map((b) => ({ ...b, n: r.cab.filter((L) => Math.min(Math.hypot(L[0][0] - b.at[0], L[0][1] - b.at[1]), Math.hypot(L[L.length - 1][0] - b.at[0], L[L.length - 1][1] - b.at[1])) <= b.hl + 0.7).length, past: r.cab.filter((L) => near(L, b.at) < b.hh + 0.5 && Math.min(Math.hypot(L[0][0] - b.at[0], L[0][1] - b.at[1]), Math.hypot(L[L.length - 1][0] - b.at[0], L[L.length - 1][1] - b.at[1])) > b.hl + 0.7).length }));
  assert.deepEqual(x.map((b) => b.n), [2, 2, 2, 2], 'two ends at every box: its own cable in and out'); assert.deepEqual(x.map((b) => b.past), [0, 0, 0, 0], 'no other cable through it');
});

test('Names, lengths, IDs and numbers keep off a cluster\u2019s line, wherever it runs beside the cable, and off the cables', () => {
  const bad = [], on = []; let n = 0, cut = 0;
  for (const y of [-16, -12, -8, 5, 8, 11, 14, 18]) {
    const J = job(2, { 3: N1, 5: N(2), 8: N(3) }, { to: 12 }), E0 = J.pts[0].E, N0 = J.pts[0].N, line = [[E0 - 40, N0 + y], [E0 + 180 - y, N0 + y], [E0 + 180 - y, N0 + 260], [E0 - 40, N0 + 260]]; J.areas = [{ id: 'c1', k: 'cluster', name: 'demo cluster one', pts: line, color: '#9c36b5', line: 'thick' }];
    const r = drawn(J), ring = [...line, line[0]], T = r.mov.filter((m) => WORDS.has(m.kind) && m.box); n += T.length;
    for (const m of T) { const [cx, cy, w, h, a] = m.box, c = Math.cos((a || 0) * Math.PI / 180), s = Math.sin((a || 0) * Math.PI / 180), P5 = [-0.4, -0.2, 0, 0.2, 0.4].map((u) => [cx + c * w * u, cy + s * w * u]); if (P5.some((q) => near(ring, q) < 0.3 * h)) bad.push(`${m.id} (${y})`); if (P5.some((q) => r.cab.some((L) => near(L, q) < 0.3 * h))) on.push(`${m.id} (${y})`);
      if (r.cab.some((L) => walk(L, 0.5).some((q) => { const dx = q[0] - cx, dy = q[1] - cy; return Math.abs(dx * c + dy * s) < w / 2 - 0.1 && Math.abs(dy * c - dx * s) < h / 2 - 0.1; }))) cut++; }
  }
  assert.ok(n >= 200, `${n} words looked at`); assert.deepEqual(bad.filter((x) => !/^(lbl|num):/.test(x)), [], 'no cable name, length or box ID on it'); assert.ok(bad.length <= 0.115 * n, `${bad.length} of ${n} on the cluster's line: ${bad.join(', ')}`); assert.ok(bad.length + cut <= 0.14 * n, `${bad.length} on the cluster's line and ${cut} on a cable, of ${n}`); assert.ok(on.length <= 2, `${on.length} on a cable: ${on.join(', ')}`);
});

for (const ver of [2, 1]) test(`Version ${ver}: each cable\u2019s name by its own line, or with an arrow to it; never two names together; every sheet has the names of its cables`, () => {
  let names = 0, arrows = 0;
  for (const [to, pass, flip, boxes] of [[12, true, false, { 3: N1, 5: N(2), 8: N(3) }], [12, false, true, { 2: N1, 3: N(2), 4: N(3), 5: N(4), 7: N(1, 902), 8: N(2, 902), 9: N(3, 902), 10: N(4, 902) }], [8, false, false, { 2: N1, 6: N(2), 11: N(3) }], [12, true, true, { 4: N1, 9: N(2) }]]) for (const cell of [440, 220]) {
    const J = job(ver, boxes, { to, flip, pass, job: { cell, viewH: cell } }), r = P.T.build(P.SEED_BL, { ...J, debug: true }), M = r.report.movable, C = M.filter((m) => (m.kind === 'cable' || m.kind === 'cablename') && m.box), what = `to ${to}, pass ${pass}, flip ${flip}, sheet ${cell} m`; names += C.length;
    for (const w of [lblA, lblB]) assert.ok(C.some((m) => m.text.join() === w), `${what}: ${w} on the plan`); assert.deepEqual([...new Set(C.map((m) => m.text.join()))].filter((t) => t !== lblA && t !== lblB), [], `${what}: a name of its size alone`);
    /* each cable's own lines, from the names' spans */
    const L = M.filter((m) => m.kind === 'cable' && m.spanPts), run = (m) => (m.text.join() === lblA ? 1 : 2), lines = { 1: [], 2: [] }; for (const e of P.entsOf(r.text).values()) if (e.type === 'LWPOLYLINE' && /foc/i.test(String(P.g1(e, 8) || '')) && /DASH|AERCA/i.test(String(P.g1(e, 6) || ''))) lines[1].push(poly(e));
    for (const m of L) { if (m.lead) { arrows++; continue; }
      const [cx, cy] = m.box, own = near(m.spanPts, [cx, cy]), all = lines[1].map((q) => near(q, [cx, cy])).sort((a, b) => a - b); assert.ok(own < 3.2, `${what}: ${m.text} ${own.toFixed(1)} m from its line`); assert.ok(all[0] >= own - 0.35, `${what}: ${m.text} (run ${run(m)}): another cable (${all[0].toFixed(2)} m) is nearer than its own (${own.toFixed(2)} m)`); }
    /* no two names beside each other: 2.4 m apart or more, one under the other or end to end */
    C.forEach((a, i) => C.slice(i + 1).forEach((b) => { const ac = Math.min(facing(a.box, b.box), facing(b.box, a.box)); assert.ok(ac > 2.4, `${what}: ${a.text} and ${b.text} together (${ac.toFixed(2)} m)`); }));
    const k = P.T.build(P.SEED_BL, { ...J, debug: true, lock: JSON.parse(JSON.stringify(r.report.lock)) }), at = (R) => R.report.movable.filter((m) => m.kind === 'cable' || m.kind === 'cablename' || m.kind === 'span').map((m) => `${m.id} ${m.box.map((v) => v.toFixed(2)).join()}`); assert.deepEqual(at(k), at(r), `${what}: kept as it was`);
  }
  assert.ok(names >= 20, `${names} names`);
});

test('Three cables on the same poles: no name beside another one\u2019s; on a sheet a long span only enters, the cable\u2019s own name, not its size', () => {
  const lblC = 'PROPOSED 24C AE SUB-FEEDER 3', all = [lblA, lblB, lblC]; let together = 0, generic = 0, small = 0, seen = 0;
  for (const boxes of [{ 2: N1, 3: N(2), 5: N(3), 6: N(4) }, { 2: N1, 4: N(2) }, { 3: N1, 4: N(2), 5: N(3) }]) for (const gap of [36, 30]) {
    const J = job(2, boxes, { to: 12 }), E0 = J.pts[0].E, N0 = J.pts[0].N; J.pts.forEach((p, i) => { p.E = E0 + Math.min(i, 5) * gap; p.N = N0 + Math.max(0, i - 5) * gap; });
    const A = J.fibs[0], ids = A.path; J.fibs = [0, 1, 2].map((k) => { const pa = k ? ids.slice(0, 12 - 2 * k) : ids; return { n: k + 1, cab: 'L12', ex: false, path: pa, lbl: all[k], steps: pa.slice(1).map((b, i) => { const n = 1 + [1, 2].filter((q) => i + 2 <= 12 - 2 * q).length; return { a: pa[i], b, k: Math.min(k, n - 1), n }; }), ...(k ? { by: pa.slice(1, -1) } : {}) }; });
    const C = P.T.build(P.SEED_BL, { ...J, debug: true }).report.movable.filter((m) => /^cable/.test(m.kind) && m.box && m.kind !== 'cableline'); seen += C.length; for (const w of all) assert.ok(C.some((m) => m.text.join() === w), `${w} on the plan`);
    C.forEach((a, i) => C.slice(i + 1).forEach((b) => { const an = (a.box[4] || 0) * Math.PI / 180, u = [Math.cos(an), Math.sin(an)], dx = b.box[0] - a.box[0], dy = b.box[1] - a.box[1]; if (Math.abs(dx * u[0] + dy * u[1]) < (a.box[2] + b.box[2]) / 2 - 0.1 && Math.abs(-dx * u[1] + dy * u[0]) <= 2.4) together++; })); C.forEach((m) => { if (m.fmt.height < 1) small++; });
  }
  for (const gap of [118, 131, 149]) { const J = job(2, { 3: N1 }, { to: 12, job: { cell: 220, viewH: 220 } }), E0 = J.pts[0].E, N0 = J.pts[0].N; J.pts.forEach((p, i) => { p.E = E0 + Math.min(i, 5) * gap; p.N = N0 + Math.max(0, i - 5) * gap; }); J.roads = []; const C = P.T.build(P.SEED_BL, { ...J, debug: true }).report.movable.filter((m) => /^cable(name)?$/.test(m.kind) && m.box); seen += C.length; generic += C.filter((m) => !all.includes(m.text.join())).length; }
  assert.deepEqual({ together, generic, small }, { together: 0, generic: 0, small: 0 }, `${seen} names: together, by the size alone, under 1 m`); assert.ok(seen >= 30, `${seen} names`);
});
