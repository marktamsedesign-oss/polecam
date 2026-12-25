/* Regression: on Version 2's single line, a box shows what only passes it apart from what is worked on in it: the fibers that are not cut go straight through at the top, one dashed line
   from side to side with their numbers and NOT CUT; what is spliced leaves the cable's line and comes back to it (or goes down to the branch) at a dot; two lines that cross without a
   splice step over each other; a box where nothing passes has no such line.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78. The owner (photo 9): "may be a proper way to show passing thru cables on a model is needed. please think of it how we should do it
   cleanly and appropriately."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with made-up networks. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs');
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, N2 = { ...NP, nap2: true, boq: { ...NP.boq, nap2Type: 'NAP 1x16', nap2St: 'New' } }, L4 = { nap: true, boq: { napType: 'LCP 1x4', napSt: 'New' } };
const run = (fid, n, path) => ({ fid, n, size: 12, ex: false, cid: '', path });
/* an LCP alone, two NAPs on one pole, an LCP with two branches, a branch that takes fibers of an LCP farther on */
const MIX = { no: ['r2', 'r3', 'r4'], pts: [['x3', 60, 300, LN], ['x4', 120, 300, NP], ['y1', 0, 420, L4], ['y2', 60, 420, N2], ['y3', 120, 420, LN], ['y4', 180, 420, NP], ['z3', 120, 470, NP], ['z4', 180, 470, NP], ['w1', 200, 470, LN], ['w2', 240, 470, NP]], runs: [run('q2', 2, ['f2', 'x3', 'x4']), run('q3', 3, ['f4', 'y1', 'y2', 'y3', 'y4']), run('q5', 5, ['y3', 'z3', 'z4']), run('q6', 6, ['y3', 'w1', 'w2'])] };
/** What the network says, worked out here again: the fibers with light that go on past a place of a cable without a splice there. */
function passing(B, c, i) { const on = new Set(); Object.keys(c.used).forEach((f) => c.used[f].forEach((u) => { if (u.i0 < i && i < u.i1) on.add(+f); })); return [...on].sort((a, b) => a - b); }
const read = (t) => t.replace(/F/g, '').split(', ').flatMap((q) => { const [a, b] = q.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k); });
/** Every box of a sheet: { id, x0, x1, y0, y1 } of its outline. */
const boxes = (D, s) => D.B.naps.map((z) => ({ id: z.id, z })).concat(D.B.lcps.filter((l) => !D.B.naps.some((z) => z.pole === l.pole)).map((l) => ({ id: `LCP ${l.id}`, l }))).flatMap((b) => { const p = H.near(s, b.id)[0]; if (!p) return []; const o = s.prims.filter((q) => q.k === 'pl' && q.close && q.pts.length >= 4 && /^SITE_/.test(q.lay)).map((q) => [Math.min(...q.pts.map((r) => r[0])), Math.min(...q.pts.map((r) => r[1])), Math.max(...q.pts.map((r) => r[0])), Math.max(...q.pts.map((r) => r[1]))]).find((r) => p[0] > r[0] && p[0] < r[2] && p[1] - r[3] > 0 && p[1] - r[3] < 4); return o ? [{ ...b, x0: o[0], y0: o[1], x1: o[2], y1: o[3] }] : []; });
const inside = (b, p) => p.k === 'pl' && p.lay === 'FIBER_USED' && p.pts.every((q) => q[0] > b.x0 - 0.1 && q[0] < b.x1 + 0.1 && q[1] > b.y0 - 0.1 && q[1] < b.y1 + 0.1);

test('one box where one fiber passes, one where none does, one whose LCP is cut in', () => {
  const D = H.draw(null, ['sld']), s = D.sheets[0], B = boxes(D, s), of = (id) => B.find((b) => b.id === id), dash = (b) => s.prims.filter((p) => inside(b, p) && p.dash), T = (b) => s.prims.filter((p) => p.k === 'tx' && p.p[0] > b.x0 && p.p[0] < b.x1 && p.p[1] > b.y0 && p.p[1] < b.y1).map((p) => p.s);
  const m = of('L901_N02'), d = dash(m); assert.equal(d.length, 1, 'one line for what passes'); assert.deepEqual([d[0].pts[0][0], d[0].pts[0][1] === d[0].pts[1][1]], [m.x0, true], 'straight, from its left side'); assert.ok(m.x1 - d[0].pts[1][0] < 3, 'to its right side'); assert.deepEqual(T(m), ['F3', 'NOT CUT']);
  const own = s.prims.filter((p) => inside(m, p) && !p.dash), dots = s.prims.filter((p) => p.k === 'ci' && p.fill && p.c[0] > m.x0 && p.c[0] < m.x1 && p.c[1] > m.y0 && p.c[1] < m.y1); assert.equal(own.length, 1, 'its own fiber: one line'); assert.equal(own[0].pts[0][1], d[0].pts[0][1], 'it leaves the cable where it comes in'); assert.ok(own[0].pts[own[0].pts.length - 1][1] < d[0].pts[0][1] - 8, 'down to its splitter'); assert.equal(dots.length, 1, 'one splice');
  for (const id of ['L902_N03', 'L901_N04', 'L906_N02', 'L902_N01']) { const b = of(id); assert.equal(dash(b).length, 0, id); assert.ok(!T(b).includes('NOT CUT'), id); }
  const n1 = of('L901_N01'); assert.equal(dash(n1).length, 1); assert.ok(T(n1).includes('F3') && T(n1).includes('F1')); assert.ok(H.texts(s).includes('NOT CUT IN THE BOX'), 'the legend says it'); assert.deepEqual(C.problems(D), []);
});
test('every box of four networks: the numbers over its dashed line are the fibers that pass; no line crosses another without a step', () => {
  let n = 0, cut = 0, hop = 0; for (const o of [null, MIX, { G: require('./_odnbig.cjs').net() }, { split: 1 }]) { const D = o && o.split ? H.draw(null, ['sld'], { split: Object.fromEntries(H.plan(null).naps.map((z) => [z.key, 2])) }) : H.draw(o, ['sld']); assert.deepEqual(C.problems(D), []);
    D.sheets.forEach((s) => boxes(D, s).forEach((b) => { const poles = b.z ? b.z.pole : b.l.pole, dash = s.prims.filter((p) => inside(b, p) && p.dash), W = s.prims.filter((p) => p.k === 'tx' && p.p[0] > b.x0 && p.p[0] < b.x1 && p.p[1] > b.y0 && p.p[1] < b.y1), nc = W.find((p) => p.s === 'NOT CUT'); assert.ok(dash.length <= 1, b.id); assert.equal(!!nc, dash.length === 1, `${b.id}: the words where the line is`); n++;
      const c = D.B.cables.find((q) => q.leg && q.ids.indexOf(poles) > 0), two = D.B.naps.filter((z) => z.pole === poles).length > 1; if (c && !two) { const want = passing(D.B, c, c.ids.indexOf(poles)), say = nc ? read(W.filter((p) => /^F\d/.test(p.s) && p.p[0] < nc.p[0] && Math.abs(p.p[1] - nc.p[1]) < 1).map((p) => p.s)[0]) : []; assert.deepEqual(say, want, `${b.id}: what passes`); if (want.length) cut++; }
      /* a level line and one up or down through it: only where it ends, or a step over */
      const S = s.prims.filter((p) => inside(b, p)).map((p) => ({ dash: p.dash, seg: p.pts.slice(1).map((q, i) => [p.pts[i], q]) })), fl = (g) => Math.abs(g[0][1] - g[1][1]) < 1e-6, up = (g) => Math.abs(g[0][0] - g[1][0]) < 1e-6;
      S.forEach((a, i) => a.seg.filter(fl).forEach(([p, q]) => S.forEach((e, j) => { if (i === j) return; e.seg.filter(up).forEach(([r, t]) => { const x = r[0], y = p[1]; assert.ok(!(x > Math.min(p[0], q[0]) + 0.3 && x < Math.max(p[0], q[0]) - 0.3 && y > Math.min(r[1], t[1]) + 0.3 && y < Math.max(r[1], t[1]) - 0.3), `${b.id}: two lines cross at ${x.toFixed(1)}, ${y.toFixed(1)}`); }); })));
      if (S.some((a) => a.seg.length > 7)) hop++; })); }
  assert.ok(n > 170 && cut > 90, `${n} boxes, ${cut} with fibers that pass`); assert.ok(hop >= 1, 'and at least one step over'); });
