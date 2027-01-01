/* What the owner asked (24 Dec 2026, photo 9): "the version 1 cluster ID, please make use of this sample on photo9, magenta for the cluster ID, a line with box something style (allow change line style, line
   width and color), NAP boundary is the orange (allow user to change line style, line width and color)."
   The rules it guards (modules/odn/odn.js drawOf, areaLines; dxftpl.js; modules/odn/kmz.js): Version 1 starts with the cluster magenta, a line with boxes on it, and the NAP boundary orange, thick, a dash and two
   dots; Version 2 as it was; style, width and colour are the project's own to change, each kept, and a choice made before 7.75 (thin, thick, dashed) is still what it was. The line stops at its boxes, the boxes
   stand on the line and clear of the corners. A side two areas share is drawn once (two lines of dashes over each other look solid). The plan file has the line type it uses, once.
   Found: 2026-12-24. Fixed in: Beta 7.75 / 2.45.76.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-area-line-styles.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), O = require('../../app/modules/odn/odn.js'), K = require('../../app/modules/odn/kmz.js'), P = require('./_plan.cjs');
const V1 = { odn: { ver: 1 } }, near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6), len = (L) => L.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - L[i][0], q[1] - L[i][1]), 0);
/** how far a place is from a ring's line */
const off = (q, R) => Math.min(...R.map((a, i) => { const b = R[(i + 1) % R.length], d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / l)) : 0; return Math.hypot(q[0] - a[0] - t * d[0], q[1] - a[1] - t * d[1]); }));

test('how each version starts; a project\'s own style, width and colour; a choice from before 7.75', () => {
  assert.deepEqual(O.drawOf(V1), { nap: { on: true, color: '#ff7f00', line: 'dashdot', w: 1 }, cluster: { on: true, color: '#ff00ff', line: 'boxes', w: 0.5 } });
  assert.deepEqual(O.drawOf({ odn: { ver: 2 } }), { nap: { on: true, color: '#2f9e44', line: 'dashed', w: 0.25 }, cluster: { on: true, color: '#9c36b5', line: 'solid', w: 0.5 } }); assert.deepEqual(O.drawOf({}), O.drawOf({ odn: { ver: 2 } }));
  const D = (draw) => O.drawOf({ odn: { ver: 1, draw } }); assert.deepEqual(D({ cluster: { line: 'dashdot', w: 1.4, color: '#123456', on: false } }).cluster, { on: false, color: '#123456', line: 'dashdot', w: 1.4 });
  assert.deepEqual([D({ nap: { color: '#0000ff' } }).nap, D({ nap: { w: 2 } }).nap], [{ on: true, color: '#0000ff', line: 'dashdot', w: 1 }, { on: true, color: '#ff7f00', line: 'dashdot', w: 2 }], 'the rest as the version has it');
  for (const [was, line, w] of [['thin', 'solid', 0.25], ['thick', 'solid', 0.5], ['dashed', 'dashed', 0.25]]) assert.deepEqual([D({ nap: { line: was } }).nap.line, D({ nap: { line: was } }).nap.w], [line, w], was); assert.deepEqual(D({ nap: { line: 'zigzag', w: 9 } }).nap, O.drawOf(V1).nap);
});
const RING = [[0, 0], [190, -20], [230, 90], [120, 140], [-10, 100]];
test('the line with boxes: it stops at each, they stand on it and clear of the corners; a small area, a tiny one', () => {
  const [r] = O.areaLines([{ k: 'cluster', pts: RING }], O.drawOf(V1)); assert.ok(r.boxes.length >= 6 && r.boxes.length <= 16, `${r.boxes.length} boxes`); assert.equal(r.lines.length, r.boxes.length);
  r.boxes.forEach((b) => { const m = [(b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2]; assert.ok(off(m, RING) < 1e-6, 'on the line'); assert.ok(near(Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]), 8) && near(Math.hypot(b[2][0] - b[1][0], b[2][1] - b[1][1]), 8), 'square, 8 m'); RING.forEach((c) => assert.ok(Math.hypot(c[0] - m[0], c[1] - m[1]) > 5.6, 'clear of a corner')); });
  const all = len(RING.concat([RING[0]])); assert.ok(near(r.lines.reduce((s, l) => s + len(l), 0), all - 8 * r.boxes.length, 1e-3), 'the line everywhere but in the boxes'); r.lines.forEach((l) => l.forEach((q) => assert.ok(off(q, RING) < 1e-6)));
  const small = O.areaLines([{ k: 'cluster', pts: [[0, 0], [24, 0], [24, 24], [0, 24]] }], O.drawOf(V1))[0]; assert.equal(small.boxes.length, 3); const tiny = O.areaLines([{ k: 'cluster', pts: [[0, 0], [4, 0], [4, 4]] }], O.drawOf(V1))[0]; assert.deepEqual([tiny.boxes.length, tiny.lines[0].length], [0, 4]);
});
test('a side two areas share is drawn once; areas apart keep their whole ring; solid and dashed as before', () => {
  const A = [[0, 0], [50, 0], [50, 60], [0, 60]], B = [[50, 0], [110, 0], [110, 90], [50, 90]], Z = [[300, 0], [340, 0], [340, 40]], D = O.drawOf(V1), r = O.areaLines([{ k: 'nap', pts: A }, { k: 'nap', pts: B }, { k: 'nap', pts: Z }, { k: 'cluster', pts: B }], D);
  assert.equal(r[0], null); assert.equal(r[2], null); assert.equal(r[1].lines.length, 1); assert.ok(near(len(r[1].lines[0]), 300 - 60)); assert.ok(r[3].boxes.length >= 3, 'a cluster shares nothing with a boundary');
  const two = O.areaLines([{ k: 'cluster', pts: A }, { k: 'cluster', pts: B }], D)[1], on = (q) => near(q[0], 50, 0.01) && q[1] < 59; assert.ok(two.boxes.every((b) => !on([(b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2])), 'no box twice on the shared side');
  assert.deepEqual(O.areaLines([{ k: 'nap', pts: A }, { k: 'nap', pts: B }, { k: 'cluster', pts: B }], O.drawOf({})), [null, null, null]);
  const ll = (R) => R.map(([x, y]) => [12 + y / 110574, 122 + x / (111320 * Math.cos(12 * Math.PI / 180))]), q = O.areaLinesLL([{ k: 'nap', pts: ll(A) }, { k: 'nap', pts: ll(B) }], D); assert.equal(q[0], null); assert.ok(near(q[1].lines[0][0][1], ll([[50, 60]])[0][1], 1e-7));
});
test('the plan: its line type once and right, the widths, the boxes, the cluster\'s ID in its colour; the KMZ in the same colours', () => {
  const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json'))), mid = job.pts[Math.floor(job.pts.length / 2)], sq = (x, y, w) => [[mid.E + x, mid.N + y], [mid.E + x + w, mid.N + y], [mid.E + x + w, mid.N + y + w], [mid.E + x, mid.N + y + w]];
  const D = O.drawOf(V1), A = [{ id: 'q1', k: 'nap', pts: sq(-40, -10, 40), ...D.nap }, { id: 'q2', k: 'nap', pts: sq(0, -10, 40), ...D.nap }, { id: 'c1', k: 'cluster', name: 'cluster1 - 40L', pts: sq(-46, -30, 92), ...D.cluster }]; O.areaLines(A, D).forEach((b, i) => { if (b) A[i].bx = b; });
  const J = JSON.parse(JSON.stringify(job)); J.date = new Date('2026-11-20T08:00:00Z'); J.areas = A; const t = P.T.build(P.SEED_BL, J).text, L = t.split(/\r?\n/), R = []; for (let i = 0; i + 1 < L.length; i += 2) { if (L[i].trim() === '0') R.push([]); if (R.length) R[R.length - 1].push([L[i].trim(), L[i + 1].trim()]); }
  const g = (r, c) => (r.find((q) => q[0] === c) || [])[1], lt = R.filter((r) => r[0][1] === 'LTYPE' && /^ODN DASH/.test(g(r, '2'))); assert.equal(lt.length, 1); const pat = lt[0].filter((q) => q[0] === '49').map((q) => +q[1]); assert.equal(+g(lt[0], '73'), 6); assert.deepEqual(pat.map(Math.sign), [1, -1, 1, -1, 1, -1]); assert.ok(pat[0] > 8 * pat[2]); assert.ok(near(+g(lt[0], '40'), pat.reduce((s, v) => s + Math.abs(v), 0), 1e-3));
  const on = (n) => R.filter((r) => r[0][1] === 'LWPOLYLINE' && g(r, '8') === n), nb = on('ODN NAP BOUNDARY'), cl = on('ODN CLUSTER'), hex = (r) => (+g(r, '420')).toString(16).padStart(6, '0'); assert.deepEqual(nb.map((r) => [hex(r), g(r, '370'), g(r, '6') === g(lt[0], '2'), +g(r, '70') & 1]), [['ff7f00', '100', true, 1], ['ff7f00', '100', true, 0]]);
  assert.ok(cl.every((r) => hex(r) === 'ff00ff' && !g(r, '6'))); const box = cl.filter((r) => +g(r, '70') & 1); assert.ok(box.length >= 3 && box.every((r) => g(r, '90') === '4' && g(r, '370') === '25')); assert.ok(cl.length > box.length && cl.filter((r) => !box.includes(r)).every((r) => g(r, '370') === '50'));
  const id = R.find((r) => r[0][1] === 'TEXT' && g(r, '1') === 'CLUSTER1 - 40L'); assert.equal(hex(id), 'ff00ff');
  const N = K.folders({ records: [{ id: 'a', lat: 12, lon: 122, poleId: 'DP-1' }] }, null, { areas: [{ k: 'cluster', name: 'C1', pts: [[12, 122], [12, 122.001], [12.001, 122]] }], draw: D }), sty = (n) => (new RegExp(`<Style id="${n}"><LineStyle><color>(\\w+)</color><width>(\\d+)</width>`).exec(JSON.stringify(N).replace(/\\"/g, '"')) || []).slice(1, 3); assert.deepEqual([sty('odn_cluster'), sty('odn_nap_area')], [['ffff00ff', '3'], ['ff007fff', '5']]);
});
