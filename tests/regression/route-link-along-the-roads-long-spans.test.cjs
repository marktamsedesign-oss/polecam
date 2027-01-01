/* Regression test. The owner, 31 Dec 2026, asked whether Link along the roads on ACCESS and CORE should also add new poles in the spans over 75 m, as the ODN's Auto design does: "Yes, it should be and let the user adjust that pole if needed."
   Before: the cable went from one pole to the next as they stand, 80 to 120 m apart, with no pole proposed between them.
   Found: 2026-12-30. Fixed in: Beta 8.0 / 2.46.0 (modules/odn/link.js: way, mids, moved).
   The rules, on every network type: no new span between two poles that stand there is over 75 m; the new poles are on the line between the two, evenly, clear of a road that crosses; a span the project has already gets none; one of them left out stays out; one moved by the
   user is there in the proposal, with the cable's length and the longest span as they are then; the towns with their poles 40 m apart get none.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every town is made up (_odntown.cjs).
   Run: node --test tests/regression/route-link-along-the-roads-long-spans.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), W = require('./_odntown.cjs'), L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js');
const at = (I, R) => new Map(I.records.concat(R.poles).map((r) => [r.id, r])), spans = (I, R) => { const by = at(I, R); return R.runs[0].path.slice(1).map((b, i) => O.dist(by.get(R.runs[0].path[i]), by.get(b))); };
/** The poles of a straight street, so many metres apart. */
const street = (...x) => { const r = [], recs = x.map((v, i) => W.rec(`a${i + 1}`, v, 6)); for (let i = 0; i <= 12; i++) r.push([i * 40, 0]); return { records: recs, runs: [], spans: [], lines: [], areas: [], roads: [W.road(r, 'Demo Street', 'residential')] }; };
test('a span of 100 m gets one pole in its middle, one of 160 m two; one of 70 m none', () => {
  const I = street(10, 110, 180), R = L.way(I, { from: 'a1', to: 'a3', maxSpan: 200 }); assert.equal(R.why, undefined); assert.equal(R.n.poles, 1); assert.equal(R.runs[0].path.length, 4); const S = spans(I, R); assert.ok(Math.abs(S[0] - S[1]) < 26 && Math.max(...S) <= 75.5, S.map((v) => v.toFixed(0)).join()); assert.equal(R.n.long, Math.round(Math.max(...S)));
  assert.ok(Math.abs(R.poles[0].lat - I.records[0].lat) * 110574 < 0.5, 'on the line between the two'); assert.equal(R.n.spans, 3); assert.equal(R.spans.length, 3);
  const J = street(10, 170), Q = L.way(J, { from: 'a1', to: 'a2', maxSpan: 200 }); assert.ok(Q.n.poles >= 2 && Math.max(...spans(J, Q)) <= 75.5);
});
test('a span the project has already keeps as it is', () => { const I = street(10, 110, 210); I.spans = [['a1', 'a2']]; I.runs = [{ n: 1, cab: 'L12', path: ['a1', 'a2'], fid: 'F1' }]; const R = L.way(I, { from: 'a1', to: 'a3', maxSpan: 200 }); assert.deepEqual(R.runs[0].path.slice(0, 2), ['a1', 'a2']); assert.equal(R.n.poles, 1); });
test('one of the new poles left out stays out, the others where they were; a pole there tapped out and in again: as before', () => {
  const I = street(10, 170), R = L.way(I, { from: 'a1', to: 'a2', maxSpan: 200 }), P = R.poles.map((p) => p.id), Q = L.way(I, { from: 'a1', to: 'a2', maxSpan: 200, out: { [P[0]]: 1 } }); assert.deepEqual(Q.poles.map((p) => p.id).filter((k) => P.includes(k)), P.slice(1)); assert.ok(!Q.runs[0].path.includes(P[0]));
  const J = street(10, 50, 90, 130), A = L.way(J, { from: 'a1', to: 'a4' }), B = L.way(J, { from: 'a1', to: 'a4', out: { a2: 1 } }), C = L.way(J, { from: 'a1', to: 'a4', out: {} }); assert.deepEqual(A.runs[0].path, ['a1', 'a2', 'a3', 'a4']); assert.equal(B.runs[0].path.includes('a2'), false); assert.equal(B.n.poles, 1); assert.deepEqual(C.runs[0].path, A.runs[0].path);
});
test('one moved by hand: there, and the length and the longest span as they are then; an id that is not in it does nothing', () => {
  const I = street(10, 110), R = L.way(I, { from: 'a1', to: 'a2' }), p = R.poles[0], m0 = R.n.m, to = W.rec('x', 40, 9); assert.equal(L.moved(R, { nobody: [1, 1] }), 0); assert.equal(R.n.m, m0); assert.equal(L.moved(R, { [p.id]: [to.lat, to.lon] }), 1); assert.ok(O.dist(R.poles[0], to) < 0.1); const S = spans(I, R); assert.equal(R.n.long, Math.round(Math.max(...S))); assert.equal(R.n.m, Math.round(S.reduce((t, v) => t + v, 0))); assert.ok(R.n.long >= 69);
  /* worked out anew (another pole left out): the same pole has the same key, so the move is kept */ const Q = L.way(I, { from: 'a1', to: 'a2', out: {} }); assert.equal(Q.poles[0].id, p.id);
});
test('made-up towns, 40 % of their poles gone: no new span over 75 m between two poles that stand there, every new pole near a road, none on it', () => {
  let s = 31, n = 0, np = 0, over = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, off = (I, r) => { const k = 111320 * Math.cos(r.lat * Math.PI / 180), xy = ([la, lo]) => [(lo - r.lon) * k, (la - r.lat) * 110574]; return Math.min(...I.roads.flatMap((w) => w.coords.slice(1).map((b, i) => { const [ax, ay] = xy(w.coords[i]), [bx, by] = xy(b), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t, ay + dy * t); }))); };
  for (let i = 0; i < 80; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 4), ny: 1 + Math.floor(rnd() * 3) }); I.records = I.records.filter((r) => r.element === 'Site' || rnd() > 0.4); const K = I.records.filter((r) => r.element === 'Pole'), was = new Set(K.map((r) => r.id)); if (K.length < 4) continue;
    for (let k = 0; k < 5; k++) { const a = K[Math.floor(rnd() * K.length)].id, b = K[Math.floor(rnd() * K.length)].id; if (a === b) continue; const R = L.way(I, { from: a, to: b }); assert.equal(R.why, undefined, `town ${i}: ${a} to ${b}`); n++; const by = at(I, R), P = R.runs[0].path; assert.equal(new Set(P).size, P.length); assert.equal(R.n.poles, R.poles.filter((q) => !q.jn).length);
      P.slice(1).forEach((id, j) => { if (!was.has(P[j]) || !was.has(id)) return; const d = O.dist(by.get(P[j]), by.get(id)); assert.ok(d <= 75.5, `town ${i}: ${P[j]} to ${id} ${d.toFixed(0)} m`); }); R.poles.filter((q) => !q.jn).forEach((q) => { np++; const d = off(I, q); assert.ok(d < 12, `town ${i}: ${q.id} ${d.toFixed(1)} m from a road`); if (d < 1.5) over++; }); } }
  assert.ok(n > 250 && np > 150, `${n} ways, ${np} new poles`); assert.ok(over <= np * 0.02, `${over} of ${np} new poles on a road`);
});
test('the poles 40 m apart: nothing new', () => { const I = W.town({ nx: 3, ny: 2 }), R = L.way(I, { from: 'm1', to: 'm6' }); assert.equal(R.n.poles, 0); });
