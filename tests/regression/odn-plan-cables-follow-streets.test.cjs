/* What the owner asked (24 Dec 2026, after testing beta 7.75): photo 1, "the LCP and NAP blocks must be in parallel with the road it is passing thru. Adjusting the nap or rotating
   it or deleting it should be followed by the cable"; photo 3, "is it possible that we can make the cable follow the road as much as possible and limit cable crossing each other as
   much as possible"; and "similar elements or text labels must have a similar size on first creation of drawing". On the plan a box stood along the line between two poles, slanted
   across its street; one turned or moved left the cable's ends where they had been; a cable cut across the lots at a street corner.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rules it guards (dxftpl.js: odnWays, odnAx, odnDraw, odnUni), on made-up streets, Version 1 and 2, Standard and Tidy labels:
   - every cable runs inside the streets from pole to pole, round their corners too, also where a street is drawn in several pieces; poles far off any street: straight;
   - every LCP and NAP lies along its street, also at a pole just past a corner;
   - a box turned, moved or both by hand: each of its cable's two ends is on an end of the box as it now stands, its names beside it reading upright, the other cables as they were;
     a box off the drawing: its cable whole there;
   - two cables on the same poles, one turning off: they do not cross, whichever of them is listed first;
   - one size: every box of a kind, every box ID, every cable's name, whatever the width of each street;
   - CORE and ACCESS: as before (odn-guard-core-access-unchanged).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-plan-cables-follow-streets.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const B1 = (l) => ({ nap: true, napId: `L${l}_N01`, napType: 'NAP 1x16', nap2: true, nap2Id: `L${l}`, nap2Type: 'LCP 1x4' }), B2 = (l) => ({ nap: true, napId: `L${l}_N02`, napType: 'NAP 1x16' });
const lblA = 'PROPOSED 12C AE SUB-FEEDER 1', lblB = 'PROPOSED 12C AE SUB-FEEDER 2';
/* the streets: MAIN ST west to east, SIDE ST north from it at x = 100, NORTH ST west from its end */
const ST = { main: [[-20, 0], [260, 0]], side: [[100, 0], [100, 160]], north: [[100, 160], [-20, 160]] };
/* the poles, beside them */
const AT = { p1: [20, 3.4], p2: [64, 3.4], p3: [103.4, 40], p4: [103.4, 84], p5: [103.4, 126], p6: [62, 163.4], p7: [24, 163.4], p8: [148, 3.4], p9: [196, 3.4], q1: [40, 80], q2: [70, 100] };
const A0 = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'], B0 = ['p1', 'p2', 'p8', 'p9'];
/** o: { ver, labels, w (the streets' widths), cut (SIDE ST in two pieces), first ('B': cable B listed first), a, b (their poles), boxes, job } */
function job(o) {
  o = { ver: 2, w: {}, a: A0, b: B0, boxes: { p2: B1(901), p3: B2(901), p5: B1(902), p6: B2(902), p9: B1(903) }, ...(o || {}) }; const J = P.madeUpJob({ photos: {}, markMode: 'num' }), T = JSON.parse(JSON.stringify(J.pts.find((p) => p.el === 'Pole'))), E0 = J.pts[0].E, N0 = J.pts[0].N, on = [...new Set([...o.a, ...o.b])];
  J.pts = on.map((id, i) => ({ ...T, id, poleId: `DP-${String(i + 1).padStart(3, '0')}`, seq: i + 1, E: E0 + AT[id][0], N: N0 + AT[id][1], closure: false, closureId: '', nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', photo: null, photos: [], ...(o.boxes[id] || {}) }));
  const r = (k, pts) => ({ cls: 'minor', hw: 'residential', name: `DEMO ${k.toUpperCase()} ST`, width: o.w[k] || 6, pts: pts.map(([x, y]) => [E0 + x, N0 + y]) }); J.roads = o.noRoads ? [] : [r('main', ST.main), ...(o.cut ? [r('side', [ST.side[0], [100, 70]]), r('side', [[100, 70], ST.side[1]])] : [r('side', ST.side)]), r('north', ST.north)];
  const st = (pa, k, other) => pa.slice(1).map((b, i) => { const two = other.some((x, j) => j && ((other[j - 1] === pa[i] && x === b) || (other[j - 1] === b && x === pa[i]))); return { a: pa[i], b, k: two ? k : 0, n: two ? 2 : 1 }; }), past = (pa, own) => pa.filter((id) => o.boxes[id] && !own.includes(id));
  const ownA = o.a.filter((id) => id !== 'p9'), ownB = ['p9'], fa = { n: 1, cab: 'L12', ex: false, path: o.a, lbl: lblA, steps: st(o.a, 0, o.b), by: past(o.a, ownA) }, fb = { n: 2, cab: 'L12', ex: false, path: o.b, lbl: lblB, steps: st(o.b, 1, o.a), by: past(o.b, ownB) }; J.fibs = o.first === 'B' ? [{ ...fb, n: 1 }, { ...fa, n: 2 }] : [fa, fb];
  const done = new Set(); J.spans = []; [o.a, o.b].forEach((pa) => pa.slice(1).forEach((b, i) => { const k = [pa[i], b].sort().join(); if (done.has(k)) return; done.add(k); const pa0 = J.pts.find((p) => p.id === pa[i]), pb = J.pts.find((p) => p.id === b), len = Math.hypot(pa0.E - pb.E, pa0.N - pb.N); J.spans.push({ ia: pa[i], ib: b, a: pa0, b: pb, len, lenW: Math.round(len), cable: 'L12', more: [], runLbls: null }); }));
  J.runs = [{ cable: 'L12', label: 'PROPOSED 12C', pts: o.a.map((id) => { const p = J.pts.find((x) => x.id === id); return [p.E, p.N]; }) }]; J.cableRoute = 'road'; J.odn = { ver: o.ver, nap: 16 }; if (o.labels) J.labels = o.labels; J.areas = null; Object.assign(J, o.job || {}); J.at0 = [E0, N0]; return J;
}
function drawn(J) {
  const r = P.T.build(P.SEED_BL, J), [E0, N0] = J.at0, out = { cab: [], box: [], tx: [], mov: r.report.movable };
  for (const e of P.entsOf(r.text).values()) { const ly = String(P.g1(e, 8) || ''); if (e.type === 'LWPOLYLINE' && /foc/i.test(ly) && /DASH|AERCA/i.test(String(P.g1(e, 6) || ''))) { const X = P.gAll(e, 10).map(Number), Y = P.gAll(e, 20).map(Number); out.cab.push(X.map((x, i) => [x - E0, Y[i] - N0])); }
    if (e.type === 'INSERT' && /ODN (NAP|LCP)/.test(String(P.g1(e, 2)))) out.box.push({ b: P.g1(e, 2), x: +P.g1(e, 10) - E0, y: +P.g1(e, 20) - N0, a: +(P.g1(e, 50) || 0), s: +(P.g1(e, 41) || 1) }); if (e.type === 'TEXT' && /^L\d{3}(_N\d+)?$/.test(e.text || '')) out.tx.push({ s: e.text, h: +P.g1(e, 40), a: +(P.g1(e, 50) || 0), x: +(P.g1(e, 11) || P.g1(e, 10)) - E0, y: +(P.g1(e, 21) || P.g1(e, 20)) - N0 }); }
  return out;
}
const seg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
const walk = (L, step) => { const out = []; for (let i = 1; i < L.length; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); for (let s = 0; s <= l; s += step) out.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * s / (l || 1), L[i - 1][1] + (L[i][1] - L[i - 1][1]) * s / (l || 1)]); } return out; };
/** how far off the streets a point is (0: in one) */
const off = (q, w) => Math.min(...Object.keys(ST).map((k) => Math.max(0, seg(q, ST[k][0], ST[k][1]) - ((w || {})[k] || 6) / 2)));
const par = (a, b) => { const o = ((a - b) % 180 + 180) % 180; return Math.min(o, 180 - o); };
const cross = (L, M) => { let n = 0; const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 1; i < L.length; i++) for (let j = 1; j < M.length; j++) { const a = L[i - 1], b = L[i], c = M[j - 1], d = M[j]; if (o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9) n++; } return n; };
/** the box of a point on the drawing: its middle, direction and half its length, from the plan's list (m.box: [x, y, w, h, angle]) */
const boxOf = (r, J, id) => { const m = r.mov.find((x) => x.id === `nap:${id}`), a = (m.box[4] || 0) * Math.PI / 180, w = m.box[2] >= m.box[3] ? m.box[2] : m.box[3], t = m.box[2] >= m.box[3] ? a : a + Math.PI / 2; return { m, at: [m.box[0] - J.at0[0], m.box[1] - J.at0[1]], u: [Math.cos(t), Math.sin(t)], h: w / 2 }; };

for (const ver of [2, 1]) for (const labels of ['', 'tidy']) for (const cut of [false, true]) test(`Version ${ver}, ${labels || 'standard'} labels${cut ? ', a street in two pieces' : ''}: the cables in the streets, round their corners; every box along its street`, () => {
  const J = job({ ver, labels, cut }), r = drawn(J); assert.ok(r.cab.length >= 4); const far = r.cab.flatMap((L) => walk(L, 1)).map((q) => off(q)); assert.ok(Math.max(...far) <= 0.6, `${Math.max(...far).toFixed(2)} m off a street at the most`);
  const dir = { p2: 0, p3: 90, p5: 90, p6: 0, p9: 0 }; for (const id of Object.keys(dir)) { const near = r.box.filter((b) => Math.hypot(b.x - AT[id][0], b.y - AT[id][1]) < 12); assert.ok(near.length >= 1, id); for (const b of near) assert.ok(par(b.a, dir[id]) < 0.01, `${id}: ${b.b} at ${b.a}, its street at ${dir[id]}`); }
});
test('Poles with no street near: straight from pole to pole, as before', () => {
  const J = job({ a: ['q1', 'q2'], b: ['p1', 'p2', 'p8', 'p9'], boxes: {} }), r = drawn(J), L = r.cab.find((l) => Math.hypot(l[0][0] - 40, l[0][1] - 80) < 6); assert.ok(L); assert.ok(walk(L, 1).every((q) => seg(q, L[0], L[L.length - 1]) < 0.3), 'a straight line');
  const K = job({ noRoads: true }), k = drawn(K); assert.ok(k.box.length >= 5 && k.cab.length >= 4, 'no street at all: drawn');
});
for (const ver of [2, 1]) test(`Version ${ver}: a box turned or moved by hand has its cable at its two ends; the others stay; its names read upright beside it`, () => {
  const r0 = drawn(job({ ver }));
  for (const [what, pin] of [['turned', { rot: 40 }], ['turned the other way round', { rot: 215 }], ['moved', { at: [-14, -7] }], ['moved and turned', { at: [9, 5], rot: 120 }]]) {
    const J = job({ ver, job: { pins: { 'nap:p5': pin } } }), r = drawn(J), b = boxOf(r, J, 'p5'), ends = r.cab.flatMap((L) => [L[0], L[L.length - 1]]); if (pin.rot != null) assert.ok(par(Math.atan2(b.u[1], b.u[0]) * 180 / Math.PI, pin.rot) < 0.5 || ver === 2, what);
    const E = [-1, 1].map((s) => [b.at[0] + b.u[0] * b.h * s, b.at[1] + b.u[1] * b.h * s]), R0 = pin.rot != null ? [Math.cos(pin.rot * Math.PI / 180), Math.sin(pin.rot * Math.PI / 180)] : b.u, X = ver === 2 ? r.box.filter((x) => Math.hypot(x.x - b.at[0], x.y - b.at[1]) < 3) : null;
    if (ver === 1) E.forEach((e, i) => assert.ok(ends.some((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.75), `${what}: a cable at end ${i + 1}: ${Math.min(...ends.map((q) => Math.hypot(q[0] - e[0], q[1] - e[1]))).toFixed(2)} m`));
    else { assert.equal(X.length, 1); const n = ends.filter((q) => { const dx = q[0] - b.at[0], dy = q[1] - b.at[1]; return Math.abs(-dx * R0[1] + dy * R0[0]) < 0.4 && Math.hypot(dx, dy) < b.h + 0.9; }); assert.equal(n.length, 2, `${what}: two ends on its line`); }
    const T = r.tx.filter((t) => /^L902(_N01)?$/.test(t.s)); assert.equal(T.length, 2); for (const t of T) { const a = ((t.a % 360) + 360) % 360; assert.ok(a < 90.5 || a > 269.5, `${what}: ${t.s} at ${a}`); assert.ok(Math.hypot(t.x - b.at[0], t.y - b.at[1]) < 17, `${what}: ${t.s} beside it`); }
    const B9 = (z) => z.cab.filter((L) => L.some((q) => q[0] > 150)).map((L) => L.map((q) => q.map((v) => v.toFixed(2)).join()).join(' ')); assert.deepEqual(B9(r), B9(r0), `${what}: the other cable as it was`);
  }
  const J = job({ ver, job: { hide: ['nap:p5'] } }), r = drawn(J); assert.ok(r.cab.some((L) => L.some((q) => q[1] < 100) && L.some((q) => q[1] > 140)), 'off the drawing: the cable whole there'); assert.equal(r.box.filter((b) => Math.hypot(b.x - 103, b.y - 126) < 12).length, 0);
});
for (const ver of [2, 1]) for (const first of ['A', 'B']) test(`Version ${ver}, cable ${first} listed first: two cables on the same poles, one turning off, do not cross`, () => {
  const J = job({ ver, first }), r = drawn(J); let n = 0; r.cab.forEach((L, i) => r.cab.slice(i + 1).forEach((M) => { n += cross(L, M); })); assert.equal(n, 0, `${n} crossings`);
  for (const b of r.box) assert.ok(r.cab.every((L) => walk(L, 0.5).every((q) => Math.hypot(q[0] - b.x, q[1] - b.y) > 0.9)), `no cable through ${b.b}`);
});
for (const ver of [2, 1]) test(`Version ${ver}: one size for every box of a kind, every box ID and every cable's name, whatever each street's width`, () => {
  const J = job({ ver, w: { main: 12, side: 5, north: 7 } }), r = drawn(J), S = {}; r.box.forEach((b) => { (S[b.b] = S[b.b] || new Set()).add(b.s.toFixed(3)); }); for (const k of Object.keys(S)) assert.equal(S[k].size, 1, `${k}: ${[...S[k]]}`);
  assert.equal(new Set(r.tx.map((t) => t.h.toFixed(3))).size, 1, [...new Set(r.tx.map((t) => t.h))].join()); assert.ok(r.tx.length >= 7); const C = r.mov.filter((m) => /^cable(name)?$/.test(m.kind) && m.fmt && m.fmt.height); assert.ok(C.length >= 2); assert.equal(new Set(C.map((m) => (+m.fmt.height).toFixed(3))).size, 1);
});
