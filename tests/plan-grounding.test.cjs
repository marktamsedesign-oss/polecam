/* (stage 36, items 135 and 136) The grounding and the closures along a cable, in core.js (C.along), on made-up cables. Run: node --test tests/plan-grounding.test.cjs
   Item 135, the owner: "can you add automatic grounding be set on or off? and user may change it under plan style? default should be "ON". Light cables grounding is
   Off by default and the rest is every 250-300 meters for AE fibers". C.along.gnd: from the cable's start, a grounding 250 to 300 m on from the last one (a pole with
   a loop first, then the farthest), never more than 300 m apart where the poles allow; a pole marked No grounding is skipped; one placed by hand counts; a span over
   300 m is said (over).
   Item 136, the owner: "double check also on the automatic closure creation is set to not exceed 2km for light cables and 4km for the non light cables. closure type
   for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures". C.along.clo: made-up cables of 1.9, 2.1, 4.2 and 8.5 km, light
   (2 km) and not light (4 km), measured as the PMI counts them (each span in whole metres with its allowance, and the loops on the way): every stretch between two
   closures (or a closure and an end) within the limit, with as few closures as the cable needs; the user's closures kept and counted; a span longer than the limit
   said. Every number here is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

const { gnd, clo, GND_M } = C.along;
/** A made-up cable: n + 1 points every `step` metres (ids p0…pn); d: the distance of each from the start. */
const line = (n, step, pre) => { const ids = [], d = []; for (let i = 0; i <= n; i++) { ids.push(`${pre || 'p'}${i}`); d.push(i * step); } return { ids, d }; };
/** The groundings of one run, in order along it, with the start (it counts as grounded) and the end: their distances. */
const marks = (r, at, has) => { const out = [0]; r.ids.forEach((id, i) => { if (i && i < r.ids.length - 1 && (at.has(id) || (has && has(id)))) out.push(r.d[i]); }); out.push(r.d[r.d.length - 1]); return out; };
const gaps = (m) => m.slice(1).map((x, i) => x - m[i]);

test('C.along.GND_M is 250–300 m', () => assert.deepEqual(GND_M, [250, 300]));

test('grounding every 250–300 m from the start: poles every 60 m (300 m), every 70 m (280 m), every 50 m (300 m); the end gets none of its own', () => {
  for (const [step, n, want] of [[60, 20, [5, 10, 15]], [70, 20, [4, 8, 12, 16]], [50, 30, [6, 12, 18, 24]]]) {
    const r = line(n, step), A = gnd([r]);
    assert.deepEqual([...A.at.keys()], want.map((i) => `p${i}`), `every ${step} m`);
    assert.ok(!A.at.has(`p${n}`), `every ${step} m: not on the cable's end`);
    const g = gaps(marks(r, A.at)); assert.ok(g.every((x) => x <= 300), `every ${step} m: no gap over 300 m (${g})`);
    assert.ok(g.slice(0, -1).every((x) => x >= 250), `every ${step} m: none under 250 m but the last stretch (${g})`);
    assert.equal(A.over.length, 0);
  }
});

test('a pole with a loop is taken first within 250–300 m; a pole marked No grounding is skipped; one placed by hand counts', () => {
  const r = line(30, 25); // (poles every 25 m: 250, 275 and 300 m all have a pole)
  assert.equal([...gnd([r]).at.keys()][0], 'p12', 'the farthest within 300 m');
  assert.equal([...gnd([r], { pref: (id) => id === 'p11' }).at.keys()][0], 'p11', 'the loop pole (275 m) first');
  const no = gnd([r], { ok: (id) => id !== 'p12' }); assert.equal([...no.at.keys()][0], 'p11', 'p12 marked No grounding: 275 m'); assert.ok(!no.at.has('p12'));
  const by = gnd([r], { has: (id) => id === 'p4' }); // (placed by hand at 100 m: the next 250–300 m on from it)
  assert.equal([...by.at.keys()][0], 'p16', 'from the one placed by hand (100 m): 400 m');
  assert.ok(!by.at.has('p4'), 'the one placed by hand is not added again');
  const g = gaps(marks(r, by.at, (id) => id === 'p4')); assert.ok(g.every((x) => x <= 300), `${g}`);
});

test('poles 110 m apart: the last pole before 300 m (220 m), never over 300 m; a span over 300 m: the next pole, said', () => {
  const r = line(12, 110), A = gnd([r]);
  const g = gaps(marks(r, A.at)); assert.ok(g.every((x) => x <= 300), `110 m apart: ${g}`); assert.equal(A.over.length, 0);
  const L = { ids: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], d: [0, 100, 200, 600, 700, 800] }, B = gnd([L]); // (a 400 m span from a2 to a3)
  assert.ok(B.at.has('a2'), 'before the long span'); assert.ok(B.at.has('a3'), 'after it: the next pole');
  assert.deepEqual(B.over.map((o) => [o.from, o.to, o.m]), [['a2', 'a3', 400]], 'the 400 m span said');
});

test('a grounding counts for every cable on its pole (two cables sharing poles)', () => {
  const a = line(10, 60), b = { ids: ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'q7', 'q8'], d: [0, 60, 120, 180, 240, 300, 360, 420, 480] };
  const A = gnd([a, b]); assert.equal(A.at.get('p5'), 0, 'p5 by the first cable');
  assert.ok(!A.at.has('q8'), 'the end of the second cable: none'); assert.ok([...A.at.values()].every((v) => v === 0), 'the second cable needs none of its own (p5 grounds it, 180 m to its end)');
});

/* ---------- item 136: the closures along a cable ---------- */
const ALLOW = 0.1; // (a made-up 10 % span length allowance, as the PMI adds it)
/** A made-up cable of `km` kilometres measured (spans of `step` m), as the PMI counts it: each span in whole metres + its allowance, a loop of `loopM` every `every` m. */
function cable(km, o) {
  o = o || {}; const step = o.step || 100, n = Math.round(km * 1000 / step), ids = [], seg = [], loop = [];
  for (let i = 0; i <= n; i++) { ids.push(`k${i}`); loop.push(o.every && i && i % Math.round(o.every / step) === 0 ? o.loopM : 0); if (i) seg.push(step + Math.round(step * (o.allow == null ? ALLOW : o.allow))); }
  return { ids, seg, loop };
}
/** The cable between the cuts (the start, the closures recommended, the user's, the end), as the PMI counts it (a point's loop with the stretch that reaches it). */
function stretches(c, at, joint, add) {
  const cut = new Set(at.map((x) => x.i)), lp = c.loop.slice(); at.forEach((x) => { if (!lp[x.i]) lp[x.i] = add; });
  c.ids.forEach((id, i) => { if (joint && joint(id)) cut.add(i); });
  const out = []; let a = 0;
  for (let k = 1; k < c.ids.length; k++) { if (k < c.ids.length - 1 && !cut.has(k)) continue; let t = 0; for (let i = a; i < k; i++) t += c.seg[i]; for (let i = a === 0 ? 0 : a + 1; i <= k; i++) t += lp[i]; out.push(t); a = k; }
  return out;
}
const total = (c) => c.seg.reduce((t, x) => t + x, 0) + c.loop.reduce((t, x) => t + x, 0);

test('light cables (2 km) and the others (4 km) of 1.9, 2.1, 4.2 and 8.5 km: every stretch within the limit, as few closures as the cable needs', () => {
  for (const [fam, lim, add, every, loopM] of [['light', 2000, 10, 500, 10], ['not light', 4000, 15, 300, 15]]) {
    for (const km of [1.9, 2.1, 4.2, 8.5]) {
      const c = cable(km, { every, loopM }), T = total(c), A = clo([{ ...c, lim, add }]), S = stretches(c, A.at, null, add);
      const need = Math.ceil(T / lim) - 1; // (the fewest the PMI length allows, before the loops the new ones bring)
      assert.ok(S.every((x) => x <= lim), `${fam} ${km} km (${T} m as the PMI counts it): every stretch within ${lim} m: ${S}`);
      assert.ok(A.at.length >= need && A.at.length <= need + 1, `${fam} ${km} km (${T} m): ${A.at.length} recommended, ${need} needed at least`);
      assert.equal(A.over.length, 0, `${fam} ${km} km: nothing over`);
      A.at.forEach((x, i) => assert.ok(x.m <= lim && x.m === S[i], `${fam} ${km} km: the cable to ${x.id} (${x.m} m) is its stretch (${S[i]} m)`));
    }
  }
  // the counts, as the owner's figures say: 1.9 km light, measured and with no allowance, needs none; with 10 % allowance it passes 2 km
  assert.equal(clo([{ ...cable(1.9, { allow: 0 }), lim: 2000, add: 10 }]).at.length, 0, '1.9 km light, no allowance: none');
  assert.equal(clo([{ ...cable(1.9), lim: 2000, add: 10 }]).at.length, 1, '1.9 km light + 10 % (2090 m): one dummy NAP');
  assert.equal(clo([{ ...cable(2.1), lim: 2000, add: 10 }]).at.length, 1, '2.1 km light: one');
  assert.equal(clo([{ ...cable(1.9), lim: 4000, add: 15 }]).at.length, 0, '1.9 km not light: none');
  assert.equal(clo([{ ...cable(2.1), lim: 4000, add: 15 }]).at.length, 0, '2.1 km not light: none');
  assert.equal(clo([{ ...cable(4.2, { allow: 0 }), lim: 4000, add: 15 }]).at.length, 1, '4.2 km not light: one hybrid closure');
  assert.equal(clo([{ ...cable(8.5, { allow: 0 }), lim: 4000, add: 15 }]).at.length, 2, '8.5 km not light: two');
  assert.equal(clo([{ ...cable(8.5, { allow: 0 }), lim: 2000, add: 10 }]).at.length, 4, '8.5 km light: four dummy NAPs');
});

test('the loops count: a cable just under the limit by its spans, over it with its loops, gets one', () => {
  const c = cable(1.95, { allow: 0, step: 50 }); assert.equal(clo([{ ...c, lim: 2000, add: 10 }]).at.length, 0, '1950 m: none');
  c.loop[10] = 30; c.loop[20] = 30; assert.equal(clo([{ ...c, lim: 2000, add: 10 }]).at.length, 1, '1950 m + 60 m of loops: one');
});

test('the user\'s closures are kept and count: a 4.2 km cable with a closure of the user\'s at 2 km needs none; a light cable with a dummy NAP at 1 km and at 2 km none', () => {
  const c = cable(4.2, { allow: 0 }), j = (id) => id === 'k20';
  assert.equal(clo([{ ...c, lim: 4000, add: 15, joint: j }]).at.length, 0, 'the user\'s closure at 2 km');
  const L = cable(2.9, { allow: 0 }), jl = (id) => id === 'k10' || id === 'k20';
  assert.equal(clo([{ ...L, lim: 2000, add: 10, joint: jl }]).at.length, 0, 'the user\'s dummy NAPs at 1 and 2 km');
  const L2 = cable(4.5, { allow: 0 }), A = clo([{ ...L2, lim: 2000, add: 10, joint: (id) => id === 'k15' }]); // (the user's at 1.5 km: the rest, 3 km, needs one)
  assert.equal(A.at.length, 1); assert.ok(A.at[0].i > 15, 'after the user\'s'); assert.ok(stretches(L2, A.at, (id) => id === 'k15', 10).every((x) => x <= 2000));
});

test('only where one may go: not on a point that is not a pole (ok), the nearest pole before; a span longer than the limit is said', () => {
  const c = cable(2.1, { allow: 0 }), A = clo([{ ...c, lim: 2000, add: 10, ok: (id) => !/^k(1[5-9]|20)$/.test(id) }]); // (k15…k20 not poles)
  assert.equal(A.at.length, 1); assert.equal(A.at[0].id, 'k14', 'the last pole before'); assert.ok(stretches(c, A.at, null, 10).every((x) => x <= 2000));
  const L = { ids: ['a', 'b', 'c', 'd'], seg: [500, 2500, 500], loop: [0, 0, 0, 0] }, B = clo([{ ...L, lim: 2000, add: 10 }]);
  assert.deepEqual(B.at.map((x) => x.id), ['b', 'c'], 'both ends of the long span');
  assert.deepEqual(B.over.map((o) => [o.from, o.to]), [['b', 'c']], 'the 2.5 km span said');
});
