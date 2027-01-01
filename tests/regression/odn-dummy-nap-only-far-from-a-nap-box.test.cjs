/* Regression test. The owner, 29 Dec 2026 (photo 4): "Dummy NAP on the ODN, will on be use if no other NAP box (from 1:4 or 1:16) nearby within 500m or if the User added a pin for this dummy nAP purposes and not from auto design. This
   is because adding a NAP box as dummy NAP poses restriction from the Electric Coop as part of the permits." Asked where the branch starts then: "In the nearest NAP box" (its cable beside the sub-feeder to the corner).
   Before: Auto design put a splice place (a Dummy NAP) at nearly every corner where a street leaves a 12C sub-feeder: 97 and 77 of them in the 120 made-up towns below.
   Found: 2026-12-29. Fixed in: Beta 7.84 / 2.45.86. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every town is made up.
   Run: node --test tests/regression/odn-dummy-nap-only-far-from-a-nap-box.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs');
const dummy = (t) => /dummy/i.test(t || ''), box = (r) => !!r && ((r.nap && !dummy(r.boq.napType)) || (r.nap2 && !dummy(r.boq.nap2Type))), splice = (r) => r.closure || (r.nap && dummy(r.boq.napType)) || (r.nap2 && dummy(r.boq.nap2Type));
/** The splice places on 12C cables only (what Auto design makes a Dummy NAP), each with how far the nearest NAP box is along a cable. */
function dummies(D, meta) {
  const T = O.tree(D.P, meta), by = new Map(D.P.records.map((r) => [r.id, r])); return D.P.records.filter((r) => splice(r) && O.lightAt(T, r.id)).map((r) => { let near = Infinity; T.cables.forEach((c) => { const k = c.ids.indexOf(r.id); if (k < 0) return; for (const st of [1, -1]) { let d = 0; for (let j = k + st; j >= 0 && j < c.ids.length; j += st) { d += O.dist(by.get(c.ids[j]), by.get(c.ids[j - st])); if (box(by.get(c.ids[j]))) { near = Math.min(near, d); break; } } } }); return { id: r.id, near }; });
}
for (const [ver, most] of [[1, 320], [2, 305] /* (302 before beta 7.86, the owner, 30 Dec 2026: an LCP stands with its first NAP, never alone at a corner) */]) test(`Version ${ver}, 120 made-up towns: no Dummy NAP where a NAP box is within 500 m along the cable; not one LCP more than before; every NAP within 600 m of its LCP`, () => {
  let s = 41 + ver, n = 0, lcps = 0, back = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 4), ny: 1 + Math.floor(rnd() * 3) }), K = I.records.filter((r) => r.element === 'Pole'); for (let k = 0, m = 2 + Math.floor(rnd() * 20); k < m; k++) W.nap(I, [K[Math.floor(rnd() * K.length)].id]);
    const meta = { net: 'odn', odn: { ver, nap: 16, ord: 1 } }, D = L.design(I, { meta }), T = O.tree(D.P, meta); if (!D.runs.length) continue; n++; lcps += T.lcps.length; const by = new Map(D.P.records.map((r) => [r.id, r])); assert.deepEqual(T.notes, [], `town ${i}`);
    dummies(D, meta).forEach((q) => assert.ok(q.near > 500, `town ${i}: a Dummy NAP at ${q.id}, ${Math.round(q.near)} m from a NAP box`)); T.naps.forEach((z) => { assert.ok(z.lcp && z.d <= 600.5, `town ${i}: ${z.id} ${z.d} m from its LCP`); });
    /* a branch that runs back along its sub-feeder starts in a NAP box, and no box stands between it and its corner */
    D.runs.filter((r) => r.role === 'branch').forEach((r) => { const c = T.cables.find((q) => q.fid === r.fid), u = T.cables.find((q) => q.fid === c.up); assert.ok(box(by.get(c.ids[0])) || by.get(c.ids[0]).closure, `town ${i}: ${c.name} starts at ${c.ids[0]}`); if (r.beside) { back++; for (let k = 1; k < c.ids.length && u.ids.includes(c.ids[k]); k++) assert.ok(!box(by.get(c.ids[k])), `town ${i}: ${c.name} passes the box at ${c.ids[k]}`); } }); }
  assert.ok(n > 110 && back > 40, `${n} towns, ${back} branches from a box`); assert.ok(lcps <= most, `${lcps} LCPs`);
});
test('a corner on a 12C cable with no NAP box within 500 m along it: a Dummy NAP there, as before', () => {
  const ll = (x) => x, R = [W.olt(-20, 12)], roads = [W.road(Array.from({ length: 41 }, (_, i) => [i * 40, 0]), 'Demo Long Road', 'secondary'), W.road(Array.from({ length: 21 }, (_, i) => [900, i * 40]), 'Demo Far Street')]; for (let x = 10, k = 0; x < 1600; x += 40) R.push(W.rec(`a${++k}`, x, 7)); for (let y = 45, k = 0; y < 780; y += 40) R.push(W.rec(`b${++k}`, 895, ll(y)));
  for (const ver of [1, 2]) { const I = W.nap({ records: JSON.parse(JSON.stringify(R)), runs: [], spans: [], roads, lines: [], areas: [] }, ['a3', 'a39', 'b18']), meta = { net: 'odn', odn: { ver, nap: 16, ord: 1 } }, D = L.design(I, { meta }), q = dummies(D, meta); assert.equal(q.length, 1, `Version ${ver}: ${JSON.stringify(q)}`); assert.ok(q[0].near > 500); }
});
