/* Regression: the rules of the ODN element panel (modules/odn/ends.js): what is at a pole (its cables' ends, 1:4s, NAPs, the ODF's ports), what is spliced to what, and what one tap,
   several picked fibers or a typed line change. Every splice it shows is one the plan, Fibers and the drawings have, and every change goes through the same rules as in Fibers.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76. The owner (photo 10): "for the SLD and detailed splicing, can you a way that it mimics the splicings and terminations of the access and
   core when the element is double clicked?"
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on Version 1 and Version 2 with the made-up networks. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const X = require('../../app/modules/odn/spl.js'), E = require('../../app/modules/odn/ends.js'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs');
const mk = (G, m) => ({ P: { title: {}, records: G.records, runs: G.runs }, m }), v2 = mk(W.net(), { odn: { ver: 2, nap: 16 } }), v1 = mk(V.net(), { odn: { ver: 1, sp: 2 /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too; two inputs where it is set on two 1:8s) */ } });
const plan = (n, A, O) => X.plan(n.P, O ? { odn: { ...n.m.odn, ...O } } : n.m, A || {});
const pairs = (p) => p.pairs.map((q) => `${q.a}~${q.b}:${q.n}`).sort();

test('each splice of the plan is at one place of the panel, once; the ODF has each leg’s ports', () => {
  for (const n of [v2, v1]) {
    const B = plan(n), seen = {}; let all = 0; X.works(B).forEach((g) => g.stops.forEach((s) => { all += s.items.reduce((k, x) => k + x.n, 0); }));
    const refs = [...B.lcps.map((l) => `lcp:${l.key}`), ...B.naps.map((z) => `nap:${z.key}`), ...B.joints.map((j) => `clo:${j.fid}`)]; let got = 0;
    refs.forEach((r) => { const p = E.at(B, r); assert.ok(p, r); if (seen[p.stop.key]) return; seen[p.stop.key] = 1; assert.equal(p.joins.length, p.n, r); assert.equal(p.pairs.reduce((k, q) => k + q.n, 0), p.n); got += p.n;
      p.joins.forEach((q) => { assert.ok(p.ends[q.a.k] && p.ends[q.b.k]); }); const f = E.first(B, p); assert.ok(p.ends[f[0]] && p.ends[f[1]] && f[0] !== f[1], r); });
    assert.equal(got, all, 'every splice of the plan'); const o = E.at(B, 'pt:odf'); assert.equal(o.odf, true); assert.equal(o.joins.length, B.legs.length * B.U.legFibers + Object.values(B.spare).reduce((t, s) => t + s.n, 0)); /* (changed on purpose in Beta 7.76: a feeder's spare fibers are on their ports too) */
    B.lcps.forEach((l) => { const q = o.joins.filter((x) => x.l === l.key); assert.equal(q.length, 1); assert.equal(q[0].a.f, l.feed.port); });
  }
});
test('an LCP’s pole: the cable in and out, its second cable, its 1:4, its N01; the ends to look at first', () => {
  const B = plan(v2), p = E.at(B, 'lcp:a2:1'); assert.deepEqual(p.order, ['c:r2:u', 'c:r2:d', 'c:r4:d', 's:a2:1', 'n:a2:2']);
  assert.deepEqual(pairs(p), ['c:r2:u~s:a2:1:1', 's:a2:1~c:r2:d:1', 's:a2:1~c:r4:d:2', 's:a2:1~n:a2:2:1']); assert.deepEqual([p.ends['c:r2:u'].far, p.ends['c:r2:d'].far, p.ends['c:r4:d'].far], ['CL-01', 'DP-A3', 'DP-D1']);
  assert.deepEqual(E.first(B, p), ['s:a2:1', 'c:r4:d']); assert.deepEqual(E.first(B, E.at(B, 'nap:a2:2')), ['s:a2:1', 'n:a2:2']); assert.deepEqual(E.first(B, E.at(B, 'nap:a3:1')), ['c:r2:u', 'n:a3:1']); assert.deepEqual(E.first(B, E.at(B, 'clo:r2')), ['c:r1:u', 'c:r2:d']);
  const c = E.at(B, 'clo:r2'); assert.equal(c.size, 72); assert.equal(c.n, 2); assert.equal(E.fiber(B, c, 'c:r1:u', 2).st, 'joined'); assert.equal(E.fiber(B, c, 'c:r1:u', 14).st, 'through', 'the next leg’s fiber goes on'); assert.match(E.fiber(B, c, 'c:r1:u', 14).light.t, /L906/); assert.equal(E.fiber(B, c, 'c:r2:d', 5).st, 'free');
  /* Version 1: a NAP of 16 ports has two inputs */
  const B1 = plan(v1), z = E.at(B1, 'nap:d1:1'); assert.equal(z.ends['n:d1:1'].n, 2); assert.deepEqual(pairs(z), ['c:r4:u~n:d1:1:2']); assert.deepEqual(z.joins.map((q) => [q.a.f, q.b.f]), [[1, 1], [2, 2]]);
});
test('one tap: a closure’s fibers, an LCP’s feed, an output’s fiber, a NAP’s light: as Fibers does it', () => {
  const B = plan(v2), c = E.at(B, 'clo:r2'), t = E.tie(B, c, 'c:r1:u', 5, 'c:r2:d', 5); assert.deepEqual(t.A, X.setJoin(B, 'r2', 5, 5)); assert.deepEqual(E.tie(B, c, 'c:r2:d', 5, 'c:r1:u', 5).A, t.A, 'from either side');
  const B2 = plan(v2, t.A), c2 = E.at(B2, 'clo:r2'); assert.equal(c2.n, 3); assert.equal(plan(v2, E.tie(B2, c2, 'c:r1:u', 5, 'c:r2:d', 5).A).joint.r2.pairs.length, 2, 'the same two again: taken apart');
  const p = E.at(B, 'lcp:a2:1'); assert.deepEqual(E.tie(B, p, 'c:r2:u', 4, 's:a2:1', 0).O.lcp, X.setFeed(B, v2.m.odn, 'a2:1', 4)); assert.deepEqual(E.tie(B, p, 's:a2:1', 1, 'c:r2:d', 7).A, X.setOutFiber(B, 'a2:1', 1, 7)); assert.equal(plan(v2, E.tie(B, p, 's:a2:1', 1, 'c:r2:d', 7).A).lcp['a2:1'].outs[1].f, 7);
  /* at the NAP: a fiber with another output's light: that output comes to it; one with none: its own output on that fiber */
  const z = E.at(B, 'nap:a6:1'), q = E.tie(B, z, 'c:r2:u', 2, 'n:a6:1', 1); assert.deepEqual(q.A, X.setOut(B, 'a5:1', 2, 'a6:1')); const Bz = plan(v2, q.A); assert.deepEqual([Bz.nap['a6:1'].from, Bz.nap['a7:1'].from], [[{ lcp: 'a5:1', out: 2 }], [{ lcp: 'a5:1', out: 1 }]], 'the two change places');
  assert.equal(plan(v2, E.tie(B, z, 'c:r2:u', 9, 'n:a6:1', 1).A).lcp['a5:1'].outs[1].f, 9);
  /* what cannot be: said, nothing changed */
  for (const [pl, a, fa, b, fb, w] of [[p, 'c:r2:u', 2, 'c:r2:d', 2, /goes on by itself/], [p, 'c:r2:d', 2, 's:a2:1', 0, /from the ODF’s side/], [p, 'c:r2:u', 2, 's:a2:1', 0, /needs its light/], [p, 's:a2:1', 0, 'n:a2:2', 1, /takes the feed/], [p, 'c:r4:d', 1, 's:a2:1', 1, /not this way/], [c, 'c:r1:u', 1, 'c:r1:d', 1, /goes on by itself/]]) { const r = E.tie(B, pl, a, fa, b, fb); assert.ok(!r.A && !r.O, String(w)); assert.match(r.no, w); }
  { const r = E.tie(B, E.at(B, 'pt:odf'), 'o:', 1, 'c:r1:d', 3); assert.ok(!r.A && /its own panel/.test(r.no)); } /* (changed on purpose in Beta 8.1, the owner, 31 Dec 2026: "on the ODF for termination, can we make the fiber to port termination and deletion be the same with the Access/Core?": the ODF has ACCESS's screen, odn-odf-port-on-another-fiber) */
  assert.deepEqual(E.tie(B, E.at(B, 'lcp:b2:1'), 's:b2:1', 2, 'c:r3:d', 4).ask, { l: 'b2:1', out: 2 }, 'a capped output: its NAP is asked first');
});
test('several at once and typed: one change; what is spliced so already stays', () => {
  const B = plan(v2), r = E.ties(B, 'clo:r2', 'c:r1:u', 'c:r2:d', [[1, 1], [2, 2], [3, 3], [4, 4]]); assert.equal(r.n, 4); assert.deepEqual(plan(v2, r.A).joint.r2.pairs, [[1, 1], [2, 2], [3, 3], [4, 4]]);
  const c = E.ties(plan(v2, r.A), 'clo:r2', 'c:r1:u', 'c:r2:d', [[1, 0], [4, 0], [9, 0]], true); assert.equal(c.n, 2); assert.deepEqual(plan(v2, c.A).joint.r2.pairs, [[2, 2], [3, 3]]); assert.equal(E.ties(B, 'clo:r2', 'c:r1:u', 'c:r2:d', [[2, 2]]).A, undefined, 'nothing new: no change');
  const x = E.ties(B, 'clo:r2', 'c:r1:u', 'c:r2:d', [[12, 12], [13, 13]]); assert.equal(x.n, 1); assert.match(x.no[0], /F13/, 'a 12C has no F13');
  assert.deepEqual(E.typed('F1-3 → F4-6, cut F9–10').L, [{ op: 'pair', L: [[1, 4], [2, 5], [3, 6]] }, { op: 'cut', L: [[9, 0], [10, 0]] }]); assert.deepEqual(E.typed('f1-2 -> 7').L, [{ op: 'pair', L: [[1, 7], [2, 8]] }]); assert.equal(E.typed('F1-3 → F4-5').no, 'F1-3 > F4-5'); assert.equal(E.typed('hello').no, 'hello'); assert.equal(E.typed('').no, '');
});
test('a cable: whose light is on each fiber, and the places on it', () => {
  const B = plan(v2), a = E.along(B, 'r2'); assert.deepEqual(a.F.slice(0, 4).map((q) => q.L.map((u) => `${u.t} ${u.from}-${u.to}`)), [['L901’s output 1 DP-A2-DP-A3', 'L902’s output 1 DP-A5-DP-A6'], ['L901’s feed CL-01-DP-A2', 'L902’s output 2 DP-A5-DP-A7'], ['L902’s feed CL-01-DP-A5'], []]);
  assert.deepEqual(a.P.map((q) => q.ref), ['clo:r2', 'lcp:a2:1', 'nap:a3:1', 'lcp:a5:1', 'nap:a6:1', 'nap:a7:1']); assert.equal(E.along(B, 'r1').P[0].ref, 'pt:odf', 'a feeder starts at the ODF');
});

test('both drawings: every cable, closure, LCP and NAP, and the ODF, can be opened from the single line and from the detailed sheets', () => {
  const H2 = require('./_odnspl.cjs'); for (const [name, H, G] of [['Version 2', H2, {}], ['Version 1', V, {}]]) for (const v of ['sld', 'detailed']) {
    const D = H.draw(G, [v]), B = D.B, on = new Set(D.sheets.flatMap((s) => s.prims.map((p) => p.ref)).filter(Boolean)), want = B.cables.map((c) => `cab:${c.fid}`).concat(B.joints.map((j) => `clo:${j.fid}`), B.naps.map((z) => `nap:${z.key}`), [`pt:${B.odf.rec || B.olt.id}`]);
    if (v === 'detailed' || name === 'Version 1') want.push(...B.lcps.map((l) => `lcp:${l.key}`)); /* (Version 2's single line has an LCP in its N01's box) */
    /* (a closure where several cables leave is one shape, opened by its first; one on a NAP's pole is in that NAP's box, and in its panel) */ const at = (r) => { const j = /^clo:(.+)$/.exec(r); if (!j || on.has(r)) return r; const n = B.joint[j[1]].node, z = B.naps.find((x) => x.pole === n); return z ? (E.at(B, `nap:${z.key}`).ends[`c:${j[1]}:d`] ? `nap:${z.key}` : r) : `clo:${(B.joints.find((x) => x.node === n && on.has(`clo:${x.fid}`)) || {}).fid}`; };
    assert.deepEqual(want.filter((r) => !on.has(at(r))), [], `${name}, ${v}`); want.forEach((r) => assert.ok(E.at(B, r) || /^cab:/.test(r), r));
  }
});
