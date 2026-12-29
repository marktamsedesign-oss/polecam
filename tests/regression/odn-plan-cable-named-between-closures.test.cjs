/* Regression test. The owner, 29 Dec 2026 (photo 1): "for the closures on the 12C fiber, please use Dummy NAP every time. on the cable ID or labels , please add 1 label if on a single grid, there is 2 closures that passess
   thru 2 cables. this will be helpful what cables is it as shown on the photo, the user gets confuse if there is no labels." On a sheet each cable had its name once: between two closures farther on there was none.
   Found: 2026-12-29. Fixed in: Beta 7.83 / 2.45.85.
   The rules (dxftpl.js: odnSt, led, cloBlk): on every sheet, each stretch of a cable between two closures (or Dummy NAPs) of which 12 m or more lie there has a label of that cable; one that is there already counts. A name
   beside its cable first; no place free there: near it, with an arrow to it. A closure whose box is a Dummy NAP (cloDn) is drawn as one, DN in it, and named PROPOSED DUMMY NAP with its ID. A cable with no closure on it: as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_plan.cjs).
   Run: node --test tests/regression/odn-plan-cable-named-between-closures.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), P = require('./_plan.cjs');
const A = 'PROPOSED 12C AE SUB-FEEDER 1', B = 'PROPOSED 12C AE SUB-FEEDER 1 BRANCH 1', ST = { main: [[-20, 0], [230, 0]], side: [[60, 0], [60, 130]], other: [[150, 0], [150, 130]] };
/* the poles along MAIN ST, up SIDE ST and OTHER ST */
const AT = { p1: [4, 3.4], p2: [32, 3.4], p3: [63.4, 3.6], p4: [92, 3.4], p5: [120, 3.4], p6: [153.4, 3.6], p7: [180, 3.4], p8: [208, 3.4], q1: [63.4, 34], q2: [63.4, 66], q3: [63.4, 98], r1: [153.4, 34], r2: [153.4, 66] }, PA = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], PB = ['p3', 'q1', 'q2', 'q3'];
/** clo: { pole: 1 (a closure) or 2 (a Dummy NAP) } */
function plan(o) {
  o = { ver: 2, clo: {}, a: PA, b: PB, ...o }; const J = P.madeUpJob({ photos: {}, markMode: 'num' }), T = JSON.parse(JSON.stringify(J.pts.find((p) => p.el === 'Pole'))), E0 = J.pts[0].E, N0 = J.pts[0].N, on = [...new Set([...o.a, ...o.b])];
  J.pts = on.map((id, i) => ({ ...T, id, poleId: `DP-${String(i + 1).padStart(3, '0')}`, seq: i + 1, E: E0 + AT[id][0], N: N0 + AT[id][1], closure: !!o.clo[id], closureId: o.clo[id] ? `${o.clo[id] > 1 ? 'DN' : 'CL'}-000${i + 1}` : '', ...(o.clo[id] > 1 ? { cloDn: 1 } : {}), nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', photo: null, photos: [] }));
  J.roads = Object.entries(ST).map(([k, pts]) => ({ cls: 'minor', hw: 'residential', name: `DEMO ${k.toUpperCase()} ST`, width: 6, pts: pts.map(([x, y]) => [E0 + x, N0 + y]) })); const st = (L) => L.slice(1).map((b, i) => ({ a: L[i], b, k: 0, n: 1 }));
  J.fibs = [{ n: 1, cab: 'L12', ex: false, path: o.a, lbl: A, steps: st(o.a), by: [] }, { n: 2, cab: 'L12', ex: false, path: o.b, lbl: B, steps: st(o.b), by: [] }]; J.spans = [o.a, o.b].flatMap((L, k) => L.slice(1).map((b, i) => { const a = L[i], len = Math.hypot(AT[a][0] - AT[b][0], AT[a][1] - AT[b][1]); return { ia: a, ib: b, a: [E0 + AT[a][0], N0 + AT[a][1]], b: [E0 + AT[b][0], N0 + AT[b][1]], len, lenW: Math.round(len), cable: 'L12', more: [], runLbls: [k ? B : A], cabLbl: null }; }));
  J.runs = [{ cable: 'L12', label: 'PROPOSED 12C', pts: o.a.map((id) => [E0 + AT[id][0], N0 + AT[id][1]]) }]; J.cableRoute = 'road'; J.odn = { ver: o.ver, nap: 16 }; J.areas = null; if (o.labels) J.labels = o.labels; J.cabLabels = o.every ? 'every' : J.cabLabels;
  const r = P.T.build(P.SEED_BL, J), tx = [], ins = []; for (const e of P.entsOf(r.text).values()) { if (e.type === 'TEXT') tx.push({ s: e.text, q: [+P.g1(e, 11) - E0, +P.g1(e, 21) - N0] }); if (e.type === 'INSERT') ins.push({ b: P.g1(e, 2), q: [+P.g1(e, 10) - E0, +P.g1(e, 20) - N0] }); } return { r, tx, ins };
}
const seg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }, far = (q, L) => Math.min(...L.slice(1).map((b, i) => seg(q, AT[L[i]], AT[b])));
/** The stretches of a cable, and how many of its names are nearest to each. */
const count = (R, name, path, clo) => { const S = []; let k = [path[0]]; path.slice(1).forEach((id, i) => { k.push(id); if (clo[id] || i === path.length - 2) { S.push(k); k = [id]; } }); const N = S.map(() => 0); R.tx.filter((t) => t.s === name).forEach((t) => { const D = S.map((s) => far(t.q, s)); N[D.indexOf(Math.min(...D))]++; }); return N; };

for (const ver of [2, 1]) for (const labels of ['', 'tidy']) test(`Version ${ver}, ${labels || 'standard'} labels: each stretch between two closures has its cable's name`, () => {
  const clo = { p3: 2, p5: 2, p6: 2, q2: 1 }, R = plan({ ver, labels, clo }), a = count(R, A, PA, clo), b = count(R, B, PB, clo); assert.equal(a.length, 4); assert.ok(a.every((n) => n >= 1), `SUB-FEEDER 1: ${a}`); assert.equal(b.length, 2); assert.ok(b.every((n) => n >= 1), `BRANCH 1: ${b}`); assert.ok([...a, ...b].every((n) => n <= 2), `not again and again: ${a} | ${b}`);
});
test('a cable with no closure on it: its names as before, one on a sheet', () => { const R = plan({ clo: {} }); assert.equal(R.tx.filter((t) => t.s === B).length, 1); assert.ok(R.tx.filter((t) => t.s === A).length >= 1); });
test('a Dummy NAP: its own sign with DN in it and its name; a closure: the pentagon and its own', () => {
  const R = plan({ clo: { p3: 2, q2: 1 } }), at = (b) => R.ins.filter((x) => x.b === b); assert.equal(at('G-ESAA DUMMY NAP').length, 1); assert.ok(Math.hypot(at('G-ESAA DUMMY NAP')[0].q[0] - AT.p3[0], at('G-ESAA DUMMY NAP')[0].q[1] - AT.p3[1]) < 8); assert.equal(at('P-Joint').length, 1); assert.ok(R.tx.some((t) => t.s === 'PROPOSED DUMMY NAP · DN-0003'), R.tx.filter((t) => /PROPOSED (DUMMY|CLO)/.test(t.s)).map((t) => t.s).join()); assert.ok(R.tx.some((t) => /^PROPOSED CLOSURE · CL-/.test(t.s)));
});
