/* Regression: an ODN plan draws the NAP boundaries and the clusters on layers of their own, in their colour and line, a cluster with its name.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D16): "Polygons for clusters and NAP boundaries on the plan".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the plan builder with the kept made-up line: each area one closed line on its layer (true colour, weight, dashed), the cluster's name beside its edge, no
   name for a boundary; one off the plan's sheets left out; with a picked reference KMZ item, both; no areas: the plan byte for byte as it was. Made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json')));
const mid = job.pts[Math.floor(job.pts.length / 2)], sq = (x, y, w) => [[mid.E + x, mid.N + y], [mid.E + x + w, mid.N + y], [mid.E + x + w, mid.N + y + w], [mid.E + x, mid.N + y + w]];
const build = (o) => { const J = JSON.parse(JSON.stringify(job)); J.date = new Date('2026-11-20T08:00:00Z'); return P.T.build(P.SEED_BL, Object.assign(J, o || {})); };
/** The model's items on the layers named: { t, layer, closed, n, col, w, lt, s } */
function on(text, layers) {
  const L = text.split(/\r?\n/), out = []; let sec = '', e = null; const end = () => { if (!e || sec !== 'ENTITIES') return; const g = (c) => (e.find((q) => q[0] === c) || [])[1]; if (layers.includes(g('8'))) out.push({ t: e[0][1], layer: g('8'), closed: +g('70') & 1, n: e.filter((q) => q[0] === '10').length, col: g('420'), w: g('370'), lt: g('6'), s: g('1') }); };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1]; if (c === '0') { end(); e = [[c, v.trim()]]; if (v.trim() === 'ENDSEC') sec = ''; } else { if (e && e[0][1] === 'SECTION' && c === '2') sec = v.trim(); if (e) e.push([c, v.trim()]); } } return out;
}
const A = [{ id: 'q1', k: 'nap', name: '', pts: sq(-20, 8, 18), color: '#2f9e44', line: 'dashed' }, { id: 'q2', k: 'nap', name: '', pts: sq(4, 8, 18), color: '#2f9e44', line: 'dashed' }, { id: 'c1', k: 'cluster', name: 'cluster1 - 40L', pts: sq(-24, -30, 60), color: '#9c36b5', line: 'thick' }, { id: 'far', k: 'cluster', name: 'cluster9 - 12L', pts: sq(90000, 0, 30), color: '#9c36b5', line: 'thick' }];
const LY = ['ODN NAP BOUNDARY', 'ODN CLUSTER'], hex = (n) => (+n).toString(16).padStart(6, '0');

test('each on its layer, closed, in its colour and line; the cluster\'s name; one off the sheets left out', () => {
  const r = build({ areas: A }), it = on(r.text, LY), nb = it.filter((x) => x.layer === LY[0]), cl = it.filter((x) => x.layer === LY[1]);
  assert.deepEqual(nb.map((x) => [x.t, x.closed, x.n, hex(x.col), x.w]), [['LWPOLYLINE', 1, 4, '2f9e44', '25'], ['LWPOLYLINE', 1, 4, '2f9e44', '25']]); assert.ok(nb.every((x) => /DASHED|HIDDEN/.test(x.lt || '')), 'dashed');
  assert.deepEqual(cl.filter((x) => x.t === 'LWPOLYLINE').map((x) => [x.closed, hex(x.col), x.w, x.lt || '']), [[1, '9c36b5', '50', '']]); assert.deepEqual(cl.filter((x) => x.t === 'TEXT').map((x) => x.s), ['CLUSTER1 - 40L']); assert.ok(!/CLUSTER9/.test(r.text)); assert.ok(!/PLAN REFERENCE/.test(r.text), 'no reference layer made for them');
  const layers = (r.text.match(/ODN (NAP BOUNDARY|CLUSTER)/g) || []).length; assert.ok(layers >= 5, 'the layers are in the drawing\'s list');
});
test('with an item of the reference KMZ picked: both; none: byte for byte as before', () => {
  const refs = [{ kind: 'area', name: 'DEMO LOT', pts: sq(10, -30, 20), k: 'a0' }], t = build({ refs, areas: A.slice(0, 1) }).text; assert.ok(/DEMO LOT/.test(t)); assert.equal(on(t, LY).length, 1);
  const none = build().text; assert.equal(build({ areas: [] }).text, none); assert.equal(build({ areas: null }).text, none); assert.ok(!/ODN CLUSTER|ODN NAP BOUNDARY/.test(none));
});
