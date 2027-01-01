/* Auto design with the fewest LCPs (the owner, 26 Dec 2026: "LCP must be maximized and should not be treated as unlimited. design anchors on the lowest LCP design as much as possible"; "Keep the distance
   limit": 500 m along the cable, 100 m more allowed, another LCP only where a NAP would pass it), and designed again after a change ("allow user to click auto design as needed to recompute"). Every town is made up.
   Before: each side street started an LCP of its own: 236 LCPs on the 80 towns below, where 186 is the least four to a 1:4 can give; Version 1 with NAPs of 8 ports used two of a 1:4's four outputs.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), X = require('../../app/modules/odn/spl.js'), W = require('./_odntown.cjs');
const meta = (ver, nap, more) => ({ odn: { ver, nap, ord: 1, ...more } }), isLcp = (r) => /^LCP/.test(r.boq.napType || '') || /^LCP/.test(r.boq.nap2Type || '');
/** Nothing to fix in the network or its splicing, every NAP lit by one LCP before it, none past the limit; { lcps, naps }. */
function check(D, m, lim) {
  assert.equal(D.why, undefined); const T = O.tree(D.P, m), S = X.plan(D.P, m, {}); assert.deepEqual(S.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), []); assert.deepEqual(T.notes.filter((x) => !['second', 'bare'].includes(x.k)).map((x) => x.t), []);
  assert.ok(T.naps.every((z) => z.lcp && z.d <= (lim || 600) + 0.5), JSON.stringify(T.naps.map((z) => z.d))); const cap = m.odn.sp === 2 ? 2 : 4; /* (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too) */ assert.ok(T.lcps.every((l) => l.naps.length >= 1 && l.naps.length <= cap)); return T;
}
const on = (o, ids, ver, nap, more) => { const m = meta(ver || 2, nap || 16, more), I = W.nap(W.town(o), ids, `NAP 1x${nap || 16}`), D = L.design(I, { meta: m }); return { I, D, m }; };

test('one NAP on each of four side streets: one LCP, not four', () => {
  const q = on({ nx: 4, ny: 1, step: 120 }, ['s1_2', 's2_2', 's3_2', 's4_2']), T = check(q.D, q.m); assert.equal(T.lcps.length, 1); assert.equal(T.lcps[0].naps.length, 4);
});
test('what a street has too little of for a 1:4 goes with its neighbours: 2 on the main street, 2 up a side street', () => {
  const q = on({ nx: 2, ny: 2 }, ['m1', 'm3', 's1_2', 's1_4']), T = check(q.D, q.m); assert.equal(T.lcps.length, 1); assert.equal(T.lcps[0].pole, 'm1', 'at its N01');
});
test('the NAPs of 8 ports of Version 1 take one output each: four to a 1:4', () => {
  const ids = ['s1_1', 's1_3', 's1_5', 's1_7'], a = on({ nx: 1, ny: 3 }, ids, 1, 8), b = on({ nx: 1, ny: 3 }, ids, 1, 16, { sp: 2 }), c = on({ nx: 1, ny: 3 }, ids, 1, 16); assert.equal(check(a.D, a.m).lcps.length, 1); assert.equal(check(b.D, b.m).lcps.length, 2, 'of 16 ports, two 1:8s each: two to a 1:4'); assert.equal(check(c.D, c.m).lcps.length, 1, 'of 16 ports, one 1:16 each: four');
});
test('the distance limit wins, as set in the project: another LCP only where a NAP would pass it', () => {
  const ids = ['s1_1', 's1_6', 's1_11', 's1_17'], a = on({ nx: 1, ny: 6 }, ids), T = check(a.D, a.m); assert.equal(T.lcps.length, 2, '640 m from the first to the last'); assert.deepEqual(T.lcps.map((l) => l.naps.length).sort(), [1, 3]);
  const b = on({ nx: 1, ny: 6 }, ['s1_1', 's1_6', 's1_11', 's1_15']), T2 = check(b.D, b.m); assert.equal(T2.lcps.length, 1, '560 m: within the 100 m more');
  const c = on({ nx: 1, ny: 6 }, ['s1_1', 's1_6', 's1_11', 's1_15'], 2, 16, { rules: { span: 200, spanMore: 0 } }); assert.equal(check(c.D, c.m, 200).lcps.length, 2, 'a limit of 200 m');
});
test('80 made-up towns, each version and NAP size: close to the least there can be, nothing past the limit, nothing to fix in the splicing', () => {
  for (const [ver, nap, most, sp] of [[2, 16, 1.095] /* (1.08 before beta 7.86, the owner, 30 Dec 2026: an LCP stands with its first NAP, never alone at a corner) */, [2, 8, 1.1], [1, 16, 1.09, 2], [1, 8, 1.21], [1, 16, 1.21]]) {
    let s = 11, got = 0, low = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, cap = sp === 2 ? 2 : 4;
    for (let q = 0; q < 80; q++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 5), ny: 1 + Math.floor(rnd() * 3), step: [120, 160, 200][q % 3] }), P = I.records.filter((r) => r.element === 'Pole'), n = Math.max(2, Math.floor(P.length * (0.08 + rnd() * 0.3))), set = new Set(); while (set.size < n) set.add(P[Math.floor(rnd() * P.length)].id);
      const m = meta(ver, nap, sp ? { sp } : {}), T = check(L.design(W.nap(I, [...set], `NAP 1x${nap}`), { meta: m }), m); assert.equal(T.naps.length, set.size); got += T.lcps.length; low += Math.ceil(set.size / cap); }
    assert.ok(got <= low * most, `version ${ver}, 1:${nap}: ${got} LCPs, the least is ${low}`);
  }
});
test('designed again after a NAP is added: all of it anew, with its cables, LCPs and closures; the NAPs, what is existing and what is by hand stay', () => {
  const m = meta(2, 16), I = W.nap(W.town({ nx: 3, ny: 2 }), ['s1_2', 's1_4', 's1_6']), A = L.design(I, { meta: m }); check(A, m);
  /* as the app writes it: its marks on what it put */
  const mark = (D, R) => R.map((r) => { const b = D.boxes.find((x) => x.id === r.id); return b ? { ...r, boq: { ...r.boq, odnApp: [b.lcp ? (r.nap2 ? 'n2' : 'n1') : '', b.clo ? 'clo' : ''].filter(Boolean).join(' ') } } : r; });
  const J = { ...I, records: mark(A, A.P.records), runs: A.P.runs }; W.nap(J, ['s2_1', 's3_1']); const was = JSON.stringify([J.records, J.runs]);
  const missing = L.design(J, { meta: m }), again = L.design(J, { meta: m, again: true }), T = check(again, m); assert.equal(JSON.stringify([J.records, J.runs]), was, 'nothing written');
  assert.equal(T.naps.length, 5); assert.equal(T.lcps.length, 2, 'five NAPs: two LCPs'); assert.ok(O.tree(missing.P, m).lcps.length >= T.lcps.length); assert.deepEqual(again.takes.runs.sort(), A.P.runs.map((r) => r.fid).sort()); assert.equal(again.takes.lcps.length, A.n.lcps); assert.equal(again.takes.clos.length, A.n.clos);
  assert.deepEqual(L.design({ ...J, records: again.P.records.map((r) => r), runs: [] }, { meta: m }).n.lcps, 0, 'the same again: no LCP more');
  /* an LCP by hand (no mark) stays, and starts its group; an existing cable stays */
  const H = { ...I, records: I.records.map((r) => (r.id === 's1_4' ? { ...r, nap2: true, boq: { ...r.boq, nap2Type: 'LCP 1x4', nap2St: 'New' } } : r)), runs: [{ fid: 'old', n: 1, ex: true, size: 72, cid: '', path: ['olt', 'm1', 'm2'] }, { fid: 'mine', n: 2, ex: false, size: 12, cid: '', path: ['m2', 'm3'] }] }, B = L.bare(H); assert.deepEqual(B.runs, ['mine']); assert.deepEqual(B.lcps, []); assert.deepEqual(B.I.runs.map((r) => r.fid), ['old']);
  const HH = L.design({ ...H, runs: [] }, { meta: m, again: true }), TH = check(HH, m); assert.ok(TH.lcps.some((l) => l.pole === 's1_4'), 'the LCP by hand'); assert.deepEqual(HH.takes.lcps, []); assert.equal(HH.P.records.filter(isLcp).length, TH.lcps.length);
});
