/* Regression: the ODN's splicing pole by pole (the Fibers screen's "By pole", for the team that splices): every splice of the plan stands at one pole, once, in the order the cables are
   walked; at each place as many as the BOQ counts there; each with the fiber on both sides, the cable and the pole each side goes to; the fibers that only pass are named apart.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75. The owner: "can you make this even better? intuitive and easy to use by our team that does the implementation."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), V = require('./_odnv1.cjs');
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, NP = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } };
const say = (B, x) => [x.a, x.b].map((e) => (e.t === 'f' ? `${B.cab[e.fid].name} F${e.f} ${e.dir} ${B.nm(e.at)}` : e.t === 'in' ? `${B.lcp[e.l].id} in` : e.t === 'out' ? `${B.lcp[e.l].id} out ${e.n}` : B.nap[e.z].id)).join(' > ');
/** Every splice once: the same count at each place as the BOQ's. */
const same = (B, W, what) => { const n = {}; W.forEach((g) => g.stops.forEach((s) => { assert.equal(s.n, s.items.reduce((t, x) => t + x.n, 0)); n[s.id] = (n[s.id] || 0) + s.n; })); const want = {}; B.splices.forEach((x) => { want[x.id] = x.n; }); Object.keys(n).forEach((k) => { if (!n[k]) delete n[k]; }); assert.deepEqual(n, want, what); };

test('the made-up network: what is spliced at each pole, in walking order', () => {
  const B = H.plan(null), W = H.X.works(B); same(B, W, 'as the BOQ counts'); const g = W.find((x) => x.fid === B.legs[0].fid); assert.ok(g); const s0 = g.stops[0]; assert.equal(s0.id, B.joint[g.fid].node, 'first the closure on the feeder'); assert.ok(s0.clo && s0.items.every((x) => x.k === 'joint'));
  g.stops.slice(1).forEach((s, i) => assert.ok(s.i > g.stops[i].i, 'along the cable')); const s1 = g.stops.find((s) => s.lcps.length), T = s1.items.map((x) => say(B, x)); assert.equal(T[0], `SUB-FEEDER 1 F2 from ${B.nm(s0.id)} > L901 in`); assert.ok(T.includes('L901 out 4 > L901_N01'), T.join(' | ')); assert.ok(T.some((t) => /^L901 out 1 > SUB-FEEDER 1 F1 to /.test(t)));
  const n2 = W.flatMap((x) => x.stops).find((s) => s.naps.some((z) => B.nap[z].id === 'L901_N02')); assert.deepEqual(n2.items.map((x) => say(B, x)), [`SUB-FEEDER 1 F1 from ${s1.at} > L901_N02`]); assert.equal(n2.m, B.len(B.cab[n2.fid], s1.i, n2.i), 'the metres from the pole before'); assert.ok(n2.pass.length && n2.pass.every((p) => p.f !== 1), 'what only passes there');
  W.forEach((x) => x.stops.forEach((s) => s.items.forEach((q) => { if (q.a.t === 'f' && q.k !== 'straight') assert.ok(q.a.f > 0 && q.a.at); })));
});
test('a branch\u2019s first splices stand at the pole it leaves, beside that pole\u2019s own; what was spliced by hand is what is shown', () => {
  const run = (fid, n, path) => ({ fid, n, size: 12, ex: false, cid: '', path }), G = { pts: [['e1', 180, 300, LN], ['e2', 240, 300, NP]], runs: [run('r5', 5, ['a5', 'e1', 'e2'])] }, B = H.plan(G), W = H.X.works(B); same(B, W, 'with a branch'); const j = B.joint.r5; assert.ok(j && j.br); const all = W.flatMap((g) => g.stops).filter((s) => s.id === j.node); assert.equal(all.length, 1, 'one stop'); assert.ok(all[0].items.some((x) => x.k === 'joint' && x.j === 'r5') && all[0].items.some((x) => x.k === 'feed'));
  const f = j.pairs[0], sig = all[0].sig, A = H.X.setJoin(B, 'r5', f[0], f[1]), B2 = H.plan(G, null, A), s2 = H.X.works(B2).flatMap((g) => g.stops).find((s) => s.id === j.node); same(B2, H.X.works(B2), 'one taken apart'); assert.equal(s2.n, all[0].n - 1); assert.notEqual(s2.sig, sig, 'its mark changes with its splices');
});
test('Version 1 and a larger network: the same', () => {
  const D = V.draw(null, ['sld']); same(D.B, H.X.works(D.B), 'Version 1'); const z = H.X.works(D.B).flatMap((g) => g.stops.flatMap((s) => s.items)).filter((x) => x.k === 'nap'), two = z.filter((x) => D.B.nap[x.z].size === 16).map((x) => x.b.n); assert.ok(two.includes(1) && two.includes(2), 'a NAP of 16 ports: its first and its second 1:8');
  const big = H.plan({ G: require('./_odnbig.cjs').net() }); same(big, H.X.works(big), 'the larger one');
});
