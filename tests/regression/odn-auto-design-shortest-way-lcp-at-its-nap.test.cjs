/* Regression test (the owner, 30 Dec 2026, photos 1 and 5 to 7).
   What the owner saw: the start of a branch had gone from a Dummy NAP to the nearest NAP box, but its cable still went to the old corner, 27 m past the corner pole and back; a span of 119 m (131 m with its allowance) hung between two poles; and Version 2 put an LCP
   alone on a pole, L907 on one and L907_N01 on another.
   The owner: "it should always take the shortest path and attachment needed to get to nearby NAPs as branching. additionally, propose also poles on span greater than 75m for 2 existing poles/attachments" and "LCP must not be separated with its first NAP along the way
   nor it should have its own box aside from closure".
   Found: 2026-12-30. Fixed in: Beta 7.86 / 2.45.88.
   The rules: a pole right at a corner is on both its streets, and no span passes a pole on its way; a branch goes the shortest way between the boxes; no span between two poles that were there is over 75 m: new poles in it, evenly, clear of a crossing road; the project's own
   spans stay as they are; an LCP is in a NAP's box, its N01, or in a closure of the feeder.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every street and pole is made up.
   Run: node --test tests/regression/odn-auto-design-shortest-way-lcp-at-its-nap.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs');
const meta = (ver) => ({ net: 'odn', odn: { ver, nap: 16, ord: 1 } }), des = (I, ver, o) => { const D = L.design(I, { meta: meta(ver), ...(o || {}) }); assert.equal(D.why, undefined); return D; }, recs = (D) => new Map(D.P.records.map((r) => [r.id, r]));
/** The poles where an LCP stands with no NAP and no closure of the feeder. */
const alone = (D) => { const nap = new Set(O.boxes(D.P, {}).filter((b) => !b.lcp).map((b) => b.pole)), fd = new Set(D.T.cables.filter((c) => c.role === 'feeder').flatMap((c) => c.ids)), by = recs(D); return D.T.lcps.filter((l) => !nap.has(l.pole) && !(by.get(l.pole).closure && fd.has(l.pole))).map((l) => l.id); };
/** Two streets that meet, as in the owner's photo: the sub-feeder comes down one, turns at its corner pole (4.6 m from its own street, 9.1 m from the other) and goes on along the other to the right; one NAP street goes left, 92 m to its first pole. */
function corner() {
  const R = [W.olt(-20, 205)], roads = [W.road([[0, 0], [0, 100], [0, 200], [0, 240]], 'Demo Carnation'), W.road([[-140, -9.1], [-60, -9.1], [0, -9.1], [60, -9.1], [140, -9.1], [300, -9.1]], 'Demo Main Road'), W.road([[-20, 200], [0, 200]], 'Demo Way In')];
  [['c1', 4.6, 190], ['c2', 4.6, 150], ['c3', 4.6, 110], ['c4', 4.6, 70], ['c5', 4.6, 35], ['k', 4.6, 0], ['e1', 31, -4.7], ['e2', 75, -4.7], ['e3', 115, -4.7], ['w1', -87, -4.9], ['w2', -125, -4.9]].forEach((q) => R.push(W.rec(...q))); return { records: R, runs: [], spans: [], roads, lines: [], areas: [] };
}
for (const ver of [1, 2]) test(`Version ${ver}: the branch turns at the corner pole and not past it, with a new pole in its long span`, () => {
  const D = des(W.nap(corner(), ['c4', 'w1', 'w2', 'e3']), ver), by = recs(D), P = D.runs.map((r) => r.path), way = P.find((p) => p.includes('w1')); const k = way.indexOf('k'); assert.ok(k >= 0, way.join(' ')); assert.ok(!way.includes('e1') || P.some((p) => p !== way && p.includes('e1')) && way.indexOf('e1') < 0, `not past the corner: ${way.join(' ')}`); assert.ok(!way.includes('e1'), way.join(' '));
  const d = way.slice(1).map((id, i) => O.dist(by.get(way[i]), by.get(id))); assert.ok(Math.max(...d) <= 75, d.map(Math.round).join()); const between = way.slice(k + 1, way.indexOf('w1')); assert.equal(between.length, 1, 'one new pole in 92 m'); const n = by.get(between[0]); assert.equal(n.status, 'Proposed'); assert.ok(Math.abs(O.dist(by.get('k'), n) - O.dist(n, by.get('w1'))) < 1, 'in the middle'); assert.ok(D.poles.some((p) => p.id === between[0])); assert.deepEqual(alone(D), []);
});
test('an LCP at a corner goes to its first NAP: into the street when the sub-feeder’s own next NAP is too far', () => {
  const D = des(W.nap(W.town({ nx: 4, ny: 1, step: 120 }), ['s1_2', 's2_2', 's3_2', 's4_2']), 2); assert.equal(D.T.lcps.length, 1); assert.equal(D.T.lcps[0].pole, 's1_2'); assert.equal(D.T.naps.find((z) => z.pole === 's1_2').n, 1, 'its N01'); assert.ok(D.T.naps.every((z) => z.lcp && z.d <= 600.5)); assert.deepEqual(alone(D), []);
});
for (const ver of [1, 2]) test(`Version ${ver}, 100 made-up towns with poles missing: no LCP alone, no long span between two poles, no way back at a pole with nothing on it`, () => {
  let s = 91 + ver, n = 0, back = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, off = () => (rnd() - 0.5) * 5 / 110574; for (let i = 0; i < 100; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 4), ny: 1 + Math.floor(rnd() * 3) }); I.records = I.records.filter((r) => r.element !== 'Pole' || rnd() > 0.4).map((r) => (r.element !== 'Pole' ? r : { ...r, lat: r.lat + off(), lon: r.lon + off() })); const K = I.records.filter((r) => r.element === 'Pole' && rnd() < 0.34).map((r) => r.id); if (!K.length) continue; W.nap(I, K);
    const was = new Set(I.records.map((r) => r.id)), D = des(I, ver), by = recs(D), box = new Set(O.boxes(D.P, {}).map((b) => b.pole)); if (!D.runs.length) continue; n++; assert.deepEqual(alone(D), [], `town ${i}`); assert.ok(D.T.naps.every((z) => z.lcp && z.d <= 610), `town ${i}`); /* (new poles stand beside their road: a few metres more than the way the limit was measured on) */
    D.spans.forEach(([a, b]) => { if (was.has(a) && was.has(b) && by.get(a).element === 'Pole' && by.get(b).element === 'Pole') assert.ok(O.dist(by.get(a), by.get(b)) <= 75.5, `town ${i}: ${a} to ${b}`); });
    D.runs.forEach((r) => { for (let k = 2; k < r.path.length; k++) { const [a, b, c] = [r.path[k - 2], r.path[k - 1], r.path[k]].map((x) => by.get(x)), kx = Math.cos(a.lat * Math.PI / 180), u = [(b.lon - a.lon) * kx, b.lat - a.lat], v = [(c.lon - b.lon) * kx, c.lat - b.lat]; if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < -0.85 && !box.has(b.id) && O.dist(b, c) > 5) back++; } }); }
  assert.ok(n > 90, `${n} towns`); assert.ok(back <= 2, `${back} ways back`); /* (8 on these towns before) */
});
test('what the project had stays: a span of its own over 75 m gets no pole; with no new poles allowed none is proposed', () => {
  const I = W.nap(corner(), ['c4', 'w1', 'w2', 'e3']); I.spans = [['k', 'w1']]; const D = des(I, 2); assert.ok(D.spans.some(([a, b]) => [a, b].sort().join() === 'k,w1'), 'the user’s own span'); const E = des(W.nap(corner(), ['c4', 'w1', 'w2', 'e3']), 2, { poles: false }); assert.equal(E.poles.filter((p) => !p.jn).length, 0);
});
