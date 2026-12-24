/* Regression: on an ODN plan the name of an LCP or a NAP lies on no other words: not on a cable's name, a span's length, another NAP's name or a cluster's name.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74. The owner: "the Labels … is clearly seen parallel to the block model". On the plan made from a Version 2 reference, 4 of 85
   names lay on a cable's name, a span's length or a boundary's name: the plan kept a place narrower than the words it wrote there, and a cluster's name looked for a free place
   only near the middle of one edge.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the plan builder with the kept made-up line, a NAP on every pole, its cables named, spans over the limit, a cluster whose edge runs along the street, on both
   versions: every text of the drawing's model as wide as Arial writes it; no ODN name or splitter over another text. The same line as ACCESS: tests/regression/odn-guard-core-access-unchanged. Made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json')));

/** The plan's one-line texts in the model: { s, layer, c: its middle, u: along it, w, h } */
function texts(text) {
  const L = text.split(/\r?\n/), out = []; let sec = '', e = null;
  const end = () => { if (!e || sec !== 'ENTITIES' || e[0][1] !== 'TEXT') return; const g = (c, d) => { const q = e.find((x) => x[0] === c); return q ? q[1] : d; }; if (+g('67', 0)) return;
    const s = g('1', ''), h = +g('40'), a = +g('50', 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], ha = +g('72', 0), va = +g('73', 0), al = ha || va, x = +g(al ? '11' : '10'), y = +g(al ? '21' : '20'), w = P.T.textWidth(s, h);
    const du = ha === 1 || ha === 4 ? 0 : ha === 2 ? -w / 2 : w / 2, dv = va === 2 || ha === 4 ? 0 : va === 3 ? -h / 2 : h / 2; if (s.trim()) out.push({ s, layer: g('8'), c: [x + u[0] * du + v[0] * dv, y + u[1] * du + v[1] * dv], u, w, h }); };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1]; if (c === '0') { end(); e = [[c, v.trim()]]; if (v.trim() === 'ENDSEC') sec = ''; } else { if (e && e[0][1] === 'SECTION' && c === '2') sec = v.trim(); if (e) e.push([c, v.replace(/\r$/, '')]); } }
  return out;
}
const corners = (t) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [t.c[0] + t.u[0] * a * t.w / 2 - t.u[1] * b * t.h / 2, t.c[1] + t.u[1] * a * t.w / 2 + t.u[0] * b * t.h / 2]);
/** two texts really over each other (by more than a tenth of a letter) */
function over(a, b) {
  const A = corners(a), B = corners(b), eps = 0.1 * Math.min(a.h, b.h);
  return [a.u, [-a.u[1], a.u[0]], b.u, [-b.u[1], b.u[0]]].every((n) => { const p = (Q) => Q.map((q) => q[0] * n[0] + q[1] * n[1]), x = p(A), y = p(B); return Math.min(Math.max(...x), Math.max(...y)) - Math.max(Math.min(...x), Math.min(...y)) > eps; });
}
function plan(ver) {
  const J = JSON.parse(JSON.stringify(job)); J.date = new Date('2026-11-20T08:00:00Z'); const poles = J.pts.filter((p) => p.el === 'Pole');
  J.pts.forEach((p) => Object.assign(p, { nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', closure: false, closureId: '' }));
  poles.forEach((p, i) => { const l = `L9${String(1 + (i >> 2)).padStart(2, '0')}`; if (i % 4) Object.assign(p, { nap: true, napId: `${l}_N0${1 + i % 4}`, napType: 'NAP 1x16' }); else Object.assign(p, { nap: true, napId: l, napType: 'LCP 1x4', nap2: true, nap2Id: `${l}_N01`, nap2Type: 'NAP 1x16' }); });
  J.odn = { ver, nap: 16 }; J.maxSpan = 35; J.cabLabels = true; // (made-up limit: some spans say OVER)
  const Q = poles.slice(2, 9), up = Q.map((p) => [p.E, p.N + 3]), dn = Q.map((p) => [p.E, p.N + 60]).reverse(); J.areas = [{ id: 'c1', k: 'cluster', name: 'demo cluster of the long street - 128L', pts: [...up, ...dn], color: '#9c36b5', line: 'thick' }];
  return texts(P.T.build(P.SEED_BL, J).text);
}
for (const ver of [2, 1]) test(`Version ${ver}: no LCP or NAP name, and no splitter's, on other words`, () => {
  const T = plan(ver), N = T.filter((t) => /^L9\d\d(_N\d\d)?$/.test(t.s) || /^1:\d+( \+ 1:\d+)?$/.test(t.s)); assert.ok(N.filter((t) => /_N/.test(t.s)).length >= 10, `${N.length} names`); assert.ok(T.some((t) => /DEMO CLUSTER/.test(t.s)), 'the cluster\'s name'); assert.ok(T.some((t) => /FIG-8/.test(t.s)), 'the cables\' names');
  const bad = []; for (const n of N) for (const t of T) if (t !== n && over(n, t)) bad.push(`${n.s} on ${t.s}`); assert.deepEqual(bad, []);
});
