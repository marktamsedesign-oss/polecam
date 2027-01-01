/* (stage 36, items 135 and 136) The grounding and the closures along a cable, in core.js (C.along), on made-up cables. Run: node --test tests/plan-grounding.test.cjs
   Item 135, the owner: "can you add automatic grounding be set on or off? and user may change it under plan style? default should be "ON". Light cables grounding is
   Off by default and the rest is every 250-300 meters for AE fibers". C.along.gnd: from the cable's start, a grounding 250 to 300 m on from the last one (a pole with
   a loop first, then the farthest), never more than 300 m apart where the poles allow; a pole marked No grounding is skipped; one placed by hand counts; a span over
   300 m is said (over).
   Item 136, the owner: "double check also on the automatic closure creation is set to not exceed 2km for light cables and 4km for the non light cables. closure type
   for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures". C.along.clo: made-up cables of 1.9, 2.1, 4.2 and 8.5 km, light
   (2 km) and not light (4 km), measured as the PMI counts them (each span in whole metres with its allowance, and the loops on the way): every stretch between two
   closures (or a closure and an end) within the limit, with as few closures as the cable needs; the user's closures kept and counted; a span longer than the limit
   said.
   Stage 37, decision 3: a cable that starts on another one (a branch at a pole, the cable on from a closure pole where the other ends) measures its first
   stretch from the last grounding before that pole on the other one; the closure pole grounded when the spacing falls on it; a pole with a loop in the
   window always taken; the PMI's grounding row in the plan builder (dxftpl.js). Every number here is made up. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../app/core.js');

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

/* ---------- (stage 37, decision 3) the owner's answers: a closure pole and a branch's first pole are grounded when the distance requires; a loop pole in
   250–300 m is always the one taken ---------- */
/** A branch: m + 1 points every `step` m from the pole `from` (q1…qm after it); d from its start. */
const branch = (from, m, step, pre) => { const ids = [from], d = [0]; for (let i = 1; i <= m; i++) { ids.push(`${pre || 'q'}${i}`); d.push(i * step); } return { ids, d }; };

test('decision 3: a branch measures its first stretch from the last grounding before its pole on the cable it branches from (not from its pole as if grounded)', () => {
  const a = line(20, 60), b = branch('p7', 10, 60), A = gnd([a, b]); // (a: groundings at p5, p10, p15 (300 m apart); b from p7: 120 m past p5)
  assert.deepEqual(['p5', 'p10', 'p15'].map((id) => A.at.get(id)), [0, 0, 0], 'the main cable as before');
  assert.equal(A.at.get('q3'), 1, 'the branch: q3, 300 m from p5 (120 m to p7, then 180 m), not q5 (300 m from p7)'); assert.ok(!A.at.has('q5'));
  const m = [-120, ...b.d.filter((_, i) => i && (A.at.has(b.ids[i]) || i === b.ids.length - 1))]; // (from p5: its groundings and its end)
  assert.ok(gaps(m).every((x) => x <= 300), `the branch from p5: never more than 300 m (${gaps(m)})`); assert.deepEqual(gaps(m), [300, 300, 120]);
  // listed before the cable it branches from: worked out after it, the same groundings
  const B = gnd([b, a]); assert.equal(B.at.get('q3'), 0, 'the branch first in the list: still from p5'); assert.equal(B.at.get('p5'), 1);
  // its pole grounded already (by hand): from there, as before
  assert.equal(gnd([a, b], { has: (id) => id === 'p7' }).at.has('q5'), true, 'p7 grounded by hand: q5, 300 m from p7');
  // a branch from a site (no cable before it): its start counts, as before
  assert.equal(gnd([branch('s0', 10, 60)]).at.has('q5'), true, 'from a site: q5');
});

test('decision 3: the cable on from a closure pole (where the other one ends) is measured from the last grounding before it; the closure pole itself grounded when the spacing falls on it', () => {
  // a: c0…c14 every 20 m, ends at c14 (280 m, a closure pole: the end gets none of its own); b from c14 on, every 60 m
  const a = line(14, 20, 'c'), b = branch('c14', 6, 60), A = gnd([a, b]);
  assert.equal(A.at.get('c14'), 1, 'the closure pole grounded by the cable on from it: 280 m from the start, the next pole 340 m');
  assert.equal(A.at.get('q5'), 1, '300 m on from the closure pole');
  // a closure pole in the middle of a cable: grounded when the spacing falls on it (as today)
  const c = line(20, 60, 'm'), C = gnd([c], { pref: () => false }); assert.ok(C.at.has('m5'), 'm5 (300 m): a closure pole there or not');
  // the end of a cable 130 m past its last grounding (the light cable on from the figure 8 at its end): the next one 250–300 m from that grounding
  const f = line(12, 26, 'f'), l = branch('f12', 12, 26, 'l'), F = gnd([f, l]); // (f: grounding at f11, 286 m; f12 26 m on; l: 26 m spans)
  assert.equal(F.at.get('f11'), 0); assert.equal(F.at.get('l10'), 1, 'l10: 26 + 260 = 286 m from f11 (before: l11, 286 m from f12)');
  assert.ok(!F.at.has('l11'));
});

test('decision 3: a span still too long on a branch is said from the grounding it is measured from', () => {
  const a = line(6, 60), b = { ids: ['p4', 'r1', 'r2'], d: [0, 50, 450] }, A = gnd([a, b]); // (a: p5 at 300 m; b from p4 (240 m), r1, then a 400 m span)
  assert.ok(A.at.has('r1'), 'r1: 290 m from the start, before the long span'); assert.deepEqual(A.over.filter((x) => x.run === 1).map((x) => [x.from, x.to, x.m]), [['r1', 'r2', 400]]);
  const b2 = { ids: ['p4', 'r1'], d: [0, 400] }, B = gnd([a, b2]); // (from p4, 240 m past the start: a 400 m span on)
  assert.deepEqual(B.over.filter((x) => x.run === 1).map((x) => [x.from, x.to, Math.round(x.m)]), [['p4', 'r1', 400]], 'p4 itself grounded first (240 m: the last pole before 300 m), the 400 m span said');
});

test('decision 3: a pole with a loop in 250–300 m from the last grounding is always the one taken (every spacing, every place in the window, on a branch too)', () => {
  for (const step of [10, 20, 25, 26, 30, 50]) {
    const r = line(Math.ceil(700 / step), step), win = r.ids.filter((_, i) => r.d[i] >= 250 && r.d[i] <= 300);
    for (const lp of win) {
      const A = gnd([r], { pref: (id) => id === lp }); assert.equal([...A.at.keys()][0], lp, `poles every ${step} m, a loop at ${r.d[r.ids.indexOf(lp)]} m: taken`);
    }
  }
  const a = line(20, 60), b = branch('p7', 12, 20), wb = b.ids.filter((_, i) => i && b.d[i] + 120 >= 250 && b.d[i] + 120 <= 300); // (b from p7, 120 m past p5)
  for (const lp of wb) assert.equal(gnd([a, b], { pref: (id) => id === lp }).at.get(lp), 1, `the branch: the loop at ${b.d[b.ids.indexOf(lp)] + 120} m from p5 taken`);
  const no = gnd([line(30, 25)], { pref: (id) => id === 'p11', ok: (id) => id !== 'p11' }); assert.ok(!no.at.has('p11'), 'a loop pole marked No grounding: skipped all the same');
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

/* (stage 37, decision 3; the owner: groundings "counted" in the PMI) The plan builder (dxftpl.js): the PMI's grounding row (job.pmiExtraRows, as the entrance
   post's) in each GEO sheet's BOQ table, each grounding where its pole is (job.pmiItems), the sheets adding up to the PMI; kept when there are more than eight
   added rows (the rows past the eighth dropped as before). The template's PMI table gets the same rows at its foot. */
test('decision 3: the PMI\'s grounding row in each sheet\'s BOQ table, the sheets adding up to it; kept past the eighth added row', () => {
  const path = require('node:path'), fs = require('node:fs'), T = require('../app/dxftpl.js'), G = require('../app/modules/synth/dxfsynth.js');
  const KIT = T.withKit(fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-kit.dxf'), 'utf8')), E0 = 787000, N0 = 786000, pts = [], spans = [];
  for (let i = 0; i < 9; i++) pts.push({ id: `n${i + 1}`, poleId: `CC-${9101 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9101 + i}`, label1: 'PROP.POLE', clamp: '8-10', E: E0 + i * 40, N: N0 + 6, lat: 7.1, lon: 125.6 + i * 0.00036, ground: i === 3 || i === 7 });
  for (let i = 1; i < 9; i++) spans.push({ ia: `n${i}`, ib: `n${i + 1}`, a: [pts[i - 1].E, pts[i - 1].N], b: [pts[i].E, pts[i].N], len: 40, lenW: 40, cable: 'F12' });
  const job = (nX) => { const X = Array.from({ length: nX }, (_, i) => [`RTA OWNER ${i + 1}`, `PMI_RTA_X${i + 1}`]);
    return { ...G.madeUpJob(), pts, spans, runs: [{ cable: 'F12', label: 'PROPOSED 12C', pts: spans.map((s) => s.a).concat([spans[spans.length - 1].b]) }], roads: [], photos: {}, marks: [], seqOf: {},
      pmiExtraRows: [...X, ['PROPOSED GROUNDING', 'PMI_GROUNDING']], pmiItems: { spans: spans.map((s) => ({ ia: s.ia, ib: s.ib, v: { PMI_TOTAL_CABLE_LENGTH: 40 } })), points: [{ id: 'n4', v: { PMI_GROUNDING: 1 } }, { id: 'n8', v: { PMI_GROUNDING: 1 } }] },
      values: { ...G.madeUpJob().values, PMI_TOTAL_CABLE_LENGTH: '320.0m', PMI_GROUNDING: '2', ...Object.fromEntries(X.map(([, k]) => [k, '0'])) }, date: new Date('2026-12-05T08:00:00Z') }; };
  for (const nX of [0, 9]) {
    const B = T.build(KIT, job(nX)).report.boqGrid, rows = B.check.map((c) => c.row), g = B.check.find((c) => c.row === 'PROPOSED GROUNDING');
    assert.deepEqual(g && [g.pmi, g.sum, g.ok], ['2', '2', true], `${nX} added rows before it: the grounding row, the sheets adding up to the PMI: ${JSON.stringify(g)}`);
    assert.equal(rows.indexOf('PROPOSED GROUNDING'), rows.indexOf('RTA OTHER (PLDT POLE)') + Math.min(nX, 8) + 1, 'after the RTA rows');
    if (nX) assert.ok(rows.includes('RTA OWNER 8') && !rows.includes('RTA OWNER 9'), 'the rows past the eighth dropped as before, the grounding row kept');
    assert.ok(B.check.every((c) => c.ok), JSON.stringify(B.check.filter((c) => !c.ok)));
  }
});
