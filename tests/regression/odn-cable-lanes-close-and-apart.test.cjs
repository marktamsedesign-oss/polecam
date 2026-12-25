/* What the owner saw (25 Dec 2026, photos of an FTTH plan drawn by the app): "can you adjust the offset right now it is ok that the offset is not big but just wide enough to
   see the cables differently (and allow the user to change the offset if right clicked or plan style). this is so because i can see that we max out the details on the road
   leaving any additional details cramp" (photo 3); "i cannot see 2 cables on this part, can we fix this kind of scenarios?" (photo 6); "add also an offset on cables same on
   version 1. this would allow the user to see passing through cables and the NAPs as well" (photo 7); "if this is a branch, the cable could strike any sides of that LCP Block
   model or NAP block model" (photo 1); "may be we can put this NAPs on the road side not too showing the NAPs is on the NAP but users will understand that the NAP is placed
   on the pole nearest to it" (photo 8).
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule it guards (dxftpl.js, an ODN plan of Version 1 or 2, odnLanes and odnDraw):
   - two cables on one street are drawn close beside each other, 1.25 m at the usual size: never on each other, not further apart than 2 m where neither has a box;
   - also where they do not share their poles: one goes from pole to pole, the other straight past them (it was drawn on the first);
   - also where one cable goes into a side street and comes back the same way: out and back are two lines;
   - job.odn.gap makes the space smaller or wider (1: as it comes); no gap: the usual one; the cables' names go with them, also on a plan whose places are kept;
   - a cable that only runs past a box stays outside it, in both versions;
   - a branch that leaves a box to the side meets the box's long side, not an end that points away from it;
   - a box whose pole stands some metres off its road is drawn in the road beside the pole, not on the pole;
   - CORE and ACCESS plans: as before (odn-guard-core-access-unchanged).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-cable-lanes-close-and-apart.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const N = (n) => ({ nap: true, napId: `L901_N0${n}`, napType: 'NAP 1x16' }), L = { ...N(1), nap2: true, nap2Id: 'L901', nap2Type: 'LCP 1x4' };
/** poles 40 m apart going east; xy: more poles { id: [x, y] }; cables: { n: [pole, ...] }; box: { pole: record }; edge: the road's middle line, m below the poles */
function job(ver, { xy = {}, cables, box = {}, by = {}, edge = 5, gap, roads = [], n = 6 }) {
  const J = P.madeUpJob({ photos: {}, markMode: 'num' }), E0 = J.pts[0].E, N0 = J.pts[0].N, base = J.pts[1], at = { ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`s${i + 1}`, [40 * i, 0]])), ...xy };
  J.pts = Object.entries(at).map(([id, [x, y]], i) => ({ ...base, id, poleId: `CC-90${String(i + 1).padStart(2, '0')}`, tag: '', E: E0 + x, N: N0 + y, lat: base.lat + y / 111000, lng: base.lng + x / 111000, nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', closure: false, ...(box[id] || {}) }));
  const p = new Map(J.pts.map((q) => [q.id, q])), all = new Map(); Object.entries(cables).forEach(([k, path]) => path.slice(1).forEach((b, i) => { const a = path[i], key = [a, b].sort().join('|'); all.set(key, [...(all.get(key) || []), { a, b, c: +k }]); }));
  J.fibs = Object.entries(cables).map(([k, path]) => ({ n: +k, cab: 'L12', ex: false, path, lbl: `PROPOSED 12C AE SUB-FEEDER ${k}`, by: by[k] || [], steps: path.slice(1).map((b, i) => { const u = all.get([path[i], b].sort().join('|')); return { a: path[i], b, k: u.findIndex((x) => x.c === +k && x.a === path[i] && x.b === b), n: u.length }; }) }));
  J.spans = [...all.values()].map((u) => { const a = p.get(u[0].a), b = p.get(u[0].b), len = Math.hypot(a.E - b.E, a.N - b.N); return { ia: a.id, ib: b.id, a, b, len, lenW: len, cable: 'L12', more: u.slice(1).map(() => 'L12'), runLbls: null }; });
  J.runs = Object.values(cables).map((path) => ({ cable: 'L12', label: 'PROPOSED 12C', pts: path.map((q) => [p.get(q).E, p.get(q).N]) }));
  J.roads = [[[-30, -edge], [40 * n, -edge]], ...roads].map((r) => ({ cls: 'minor', hw: 'residential', name: '', pts: r.map(([x, y]) => [E0 + x, N0 + y]) })); J.odn = { ver, nap: 16, ...(gap ? { gap } : {}) }; return Object.assign(J, { E0, N0 });
}
function drawn(J) {
  const r = P.T.build(P.SEED_BL, { ...J, debug: true }), sh = ([x, y]) => [x - J.E0, y - J.N0], cab = [];
  for (const e of P.entsOf(r.text).values()) { const ly = String(P.g1(e, 8) || ''); if (e.type !== 'LWPOLYLINE' || !/foc/i.test(ly) || !/DASH|AERCA/i.test(String(P.g1(e, 6) || ''))) continue; const X = P.gAll(e, 10).map(Number), Y = P.gAll(e, 20).map(Number); cab.push(X.map((x, i) => sh([x, Y[i]]))); }
  return { cab, box: (r.report.inline || []).map((b) => ({ ...b, at: sh(b.at) })), mov: r.report.movable };
}
/** the heights at which cables cross the upright line at x (a street running east): each cable once a line */
const cut = (cab, x) => cab.flatMap((l) => l.slice(1).flatMap((q, i) => { const p = l[i]; return (p[0] - x) * (q[0] - x) < 0 ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; })).sort((a, b) => a - b);
const gaps = (v) => v.slice(1).map((y, i) => y - v[i]);
const XS = Array.from({ length: 5 }, (_, s) => [12, 16, 20, 24, 28].map((d) => 40 * s + d)).flat(), all6 = ['s1', 's2', 's3', 's4', 's5', 's6'];
const near = (l, q) => Math.min(...l.slice(1).map((b, i) => { const a = l[i], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))); return Math.hypot(a[0] + d[0] * t - q[0], a[1] + d[1] * t - q[1]); }));

for (const ver of [1, 2]) {
  test(`Version ${ver}: two cables on the same poles run close beside each other, never on each other`, () => {
    const v = XS.map((x) => cut(drawn(job(ver, { cables: { 1: all6, 2: all6 } })).cab, x)); if (v.some((c) => c.length !== 2)) assert.fail(`two lines everywhere: ${v.map((c) => c.length)}`);
    const g = v.flatMap(gaps); assert.ok(Math.min(...g) >= 1.2, `${Math.min(...g).toFixed(2)} m apart at the least`); assert.ok(Math.max(...g) <= 2, `${Math.max(...g).toFixed(2)} m apart at the most`);
  });
  test(`Version ${ver}: a cable that goes straight past the poles of another is seen beside it`, () => {
    const d = drawn(job(ver, { cables: { 1: all6, 2: ['s1', 's6'] }, by: { 2: ['s2', 's3', 's4', 's5'] } })), v = XS.map((x) => cut(d.cab, x)); assert.ok(v.every((c) => c.length === 2), `two lines everywhere: ${v.map((c) => c.length)}`);
    assert.ok(Math.min(...v.flatMap(gaps)) >= 1.2, `${Math.min(...v.flatMap(gaps)).toFixed(2)} m apart at the least`);
  });
  test(`Version ${ver}: a cable that goes into a side street and comes back is two lines there`, () => {
    const J = job(ver, { xy: { t1: [86, -45], t2: [86, -85] }, box: { t2: N(2) }, roads: [[[80, -5], [80, -120]]], cables: { 1: ['s1', 's2', 's3', 't1', 't2', 't1', 's3', 's4', 's5', 's6'] } }), d = drawn(J), turn = d.cab.map((l) => l.map(([x, y]) => [y, x]));
    for (const y of [-30, -50, -65]) { const g = gaps(cut(turn, y)); assert.equal(g.length, 1, `at ${y}: ${g.length + 1} lines`); assert.ok(g[0] >= 1.2, `at ${y}: ${g[0].toFixed(2)} m apart`); }
  });
  test(`Version ${ver}: the space between the cables is the one set for the project`, () => {
    const at = (gap) => { const g = XS.flatMap((x) => gaps(cut(drawn(job(ver, { gap, cables: { 1: all6, 2: all6 } })).cab, x))); return g.reduce((a, b) => a + b, 0) / g.length; }, g0 = at(), g1 = at(1), wide = at(2), close = at(0.7);
    assert.ok(Math.abs(g0 - g1) < 1e-6, 'none set: as 1'); assert.ok(wide > 1.6 * g1 && wide < 2.3 * g1, `twice: ${g1.toFixed(2)} → ${wide.toFixed(2)}`); assert.ok(close < 0.85 * g1 && close >= 0.7, `closer: ${g1.toFixed(2)} → ${close.toFixed(2)}`);
  });
  test(`Version ${ver}: a plan whose places are kept: another space takes the cables' names with the cables`, () => {
    const J = (gap) => job(ver, { gap, cables: { 1: all6, 2: all6 } }), R = (j) => P.T.build(P.SEED_BL, { ...j, cabLabels: true, debug: true }).report, r1 = R(J()), names = (r) => r.movable.filter((m) => /^cab(name)?:/.test(m.id)).map((m) => [m.id, ...m.box.map((v) => +v.toFixed(2))]);
    const same = R({ ...J(), lock: r1.lock }), wide = R({ ...J(3), lock: r1.lock }), free = R(J(3)); assert.ok(names(r1).length >= 1, 'a name on the plan'); assert.deepEqual(names(same), names(r1), 'nothing changed: where they were');
    assert.deepEqual(names(wide), names(free), 'wider: as a plan made so from the start'); assert.notDeepEqual(names(wide), names(r1));
  });
  test(`Version ${ver}: a cable that only runs past a box stays outside it`, () => {
    const d = drawn(job(ver, { box: { s1: L, s3: N(2), s5: N(3) }, cables: { 1: all6, 2: all6 }, by: { 2: ['s3', 's5'] } })); for (const b of d.box.filter((x) => x.at[0] > 10)) {
      const through = d.cab.filter((l) => near(l, b.at) < b.hh - 0.05), past = d.cab.filter((l) => near(l, b.at) >= b.hh + 0.25 && near(l, b.at) < 6); assert.equal(through.length, 0, `a line through the box at ${b.at.map((v) => v.toFixed(0))}`); assert.ok(past.length >= 1, `the other cable beside the box at ${b.at.map((v) => v.toFixed(0))}`); }
  });
  test(`Version ${ver}: a branch to the side meets the box's long side`, () => {
    const J = job(ver, { xy: { t1: [86, -45] }, box: { s3: L, s6: N(2), t1: N(3) }, roads: [[[80, -5], [80, -80]]], cables: { 1: all6, 2: ['s3', 't1'] } }), d = drawn(J), b = d.box.slice().sort((p, q) => Math.hypot(p.at[0] - 80, p.at[1] + 5) - Math.hypot(q.at[0] - 80, q.at[1] + 5))[0];
    const own = d.cab.filter((l) => l.some((q) => q[1] < -25)), end = own.flatMap((l) => [l[0], l[l.length - 1]]).sort((p, q) => Math.hypot(p[0] - b.at[0], p[1] - b.at[1]) - Math.hypot(q[0] - b.at[0], q[1] - b.at[1]))[0];
    assert.ok(own.length, 'the branch is drawn'); assert.ok(end[1] < b.at[1] - 0.6 * b.hh, `it meets the side toward its street: ${end.map((v) => v.toFixed(1))}, the box at ${b.at.map((v) => v.toFixed(1))} ± ${b.hh}`);
    assert.ok(own.every((l) => l.every((q) => q[1] < b.at[1] + 0.3)), 'and does not go round the box');
  });
  test(`Version ${ver}: a box whose pole stands off its road is drawn in the road beside the pole`, () => {
    for (const edge of [7, 11]) { const d = drawn(job(ver, { edge, box: { s3: N(2) }, cables: { 1: all6 } })), b = d.box[0]; assert.ok(b, 'the box is drawn'); const road = -edge; assert.ok(Math.abs(b.at[1] - road) + b.hh <= 4.5, `the road ${edge} m off: the box ${(b.at[1] - road).toFixed(1)} m from its middle`); assert.ok(Math.abs(b.at[0] - 80) < 6, `beside its own pole: ${b.at[0].toFixed(1)}`); }
  });
}
