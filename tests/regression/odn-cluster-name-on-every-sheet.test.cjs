/* What the owner asked (24 Dec 2026, on the plan of a Version 2 sample): "can you put cluster ID lables at least 1 per grid?" A cluster's name was written once, by the longest
   of its edges; on the other GEO sheets it covers nothing said which cluster it was.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards: on every GEO sheet a cluster covers, its name, inside it, on that sheet whole; where only a corner of it is on the sheet, at least one cluster's name
   there; the name each cluster had stays where it was (item reftx:<its key>), the others items of their own (reftx:<its key>:<column>_<row>), each hidden alone; a NAP's
   boundary (changed on purpose in Beta 7.76 / 2.45.77: the owner, "i do not see any cluster ID or Name label being shown? if none, can use add it on the drawing?"; it had none)
   its name too, whole and inside it, on every sheet that holds a fifth of it; an area of a reference file (ACCESS, CORE) its one name as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the plan builder with the kept made-up line stretched over four sheets. Made up.
   Run: node --test tests/regression/odn-cluster-name-on-every-sheet.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs');
const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json')));

function plan(edit) {
  const J = JSON.parse(JSON.stringify(job)), e0 = J.pts[0].E, n0 = J.pts[0].N; J.date = new Date('2026-11-20T08:00:00Z'); J.pts.forEach((p) => { p.E = e0 + (p.E - e0) * 3; p.N = n0 + (p.N - n0) * 3; }); const o = J.pts.filter((p) => p.el === 'Pole');
  const E = o.map((p) => p.E), N = o.map((p) => p.N), x0 = Math.min(...E) - 30, x1 = Math.max(...E) + 30, y0 = Math.min(...N) - 40, y1 = Math.max(...N) + 40, xm = (x0 + x1) / 2, R = (a, b) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  J.odn = { ver: 2, nap: 16 }; J.areas = [{ id: 'c1', k: 'cluster', name: 'demo cluster one - 64L', pts: R(x0, xm), color: '#9c36b5', line: 'thick' }, { id: 'c2', k: 'cluster', name: 'demo cluster two - 64L', pts: R(xm + 5, x1), color: '#2f9e44', line: 'thick' }, { id: 'n1', k: 'nap', name: 'L901_N01 boundary', pts: R(x0 + 20, x0 + 90), color: '#1971c2' }];
  if (edit) edit(J); const r = P.T.build(P.SEED_BL, J), L = r.text.split(/\r?\n/), tx = []; let sec = '', e = null; const end = () => { if (!e || sec !== 'ENTITIES' || e[0][1] !== 'TEXT') return; const g = (c) => (e.find((q, i) => i && q[0] === c) || [])[1]; if (+(g('67') || 0)) return; tx.push({ s: g('1'), x: +(g('11') || g('10')), y: +(g('21') || g('20')), h: +g('40'), a: +(g('50') || 0) * Math.PI / 180 }); };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1].trim(); if (c === '0') { end(); e = [[c, v]]; if (v === 'ENDSEC') sec = ''; } else { if (e && e[0][1] === 'SECTION' && c === '2') sec = v; if (e) e.push([c, v]); } }
  return { J, r, tx, boxes: r.report.grid.sheets.map((s) => s.box), names: r.report.movable.filter((m) => /^reftx:/.test(m.id)) };
}
const inBox = (t, b) => t.x > b[0] && t.x < b[2] && t.y > b[1] && t.y < b[3], cover = (A, b) => { const xs = A.pts.map((p) => p[0]), ys = A.pts.map((p) => p[1]); return Math.max(0, Math.min(Math.max(...xs), b[2]) - Math.max(Math.min(...xs), b[0])) * Math.max(0, Math.min(Math.max(...ys), b[3]) - Math.max(Math.min(...ys), b[1])); };

test('every sheet a cluster covers has its name, whole and inside it; each sheet at least one', () => {
  const p = plan(), C = p.J.areas.filter((a) => a.k === 'cluster'); assert.ok(p.boxes.length >= 4, `${p.boxes.length} sheets`); let n = 0;
  p.boxes.forEach((b, i) => { const here = p.tx.filter((t) => /^DEMO CLUSTER/.test(t.s) && inBox(t, b)); assert.ok(here.length >= 1 || !C.some((c) => cover(c, b) > 1), `sheet ${i + 1}: a cluster's name`);
    for (const c of C) { const A = cover(c, b), t = here.filter((z) => z.s === c.name.toUpperCase()); if (A > 0.05 * (b[2] - b[0]) * (b[3] - b[1])) { assert.equal(t.length, 1, `sheet ${i + 1}: ${c.name} once`); n++; } if (!A) assert.equal(t.length, 0);
      for (const z of t) { const w = P.T.textWidth(z.s, z.h) / 2; for (const s of [-1, 1]) assert.ok(inBox({ x: z.x + s * w * Math.cos(z.a), y: z.y + s * w * Math.sin(z.a) }, b), 'whole on its sheet'); } } });
  assert.ok(n >= 4, `${n} names on sheets their clusters cover`); const B = p.J.areas[2], xs = B.pts.map((q) => q[0]), ys = B.pts.map((q) => q[1]), all = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)), nb = p.tx.filter((t) => t.s === 'L901_N01 BOUNDARY'); let m = 0;
  p.boxes.forEach((b, i) => { if (cover(B, b) > 0.21 * all) { m++; assert.equal(nb.filter((t) => inBox(t, b)).length, 1, `sheet ${i + 1}: the NAP boundary's name once`); } }); assert.ok(m >= 1);
  for (const z of nb) { const w = P.T.textWidth(z.s, z.h) / 2; for (const s of [-1, 1]) { const x = z.x + s * w * Math.cos(z.a), y = z.y + s * w * Math.sin(z.a); assert.ok(x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys), 'inside its own boundary'); } }
});
test('the name it had stays; the others items of their own, hidden one by one', () => {
  const p = plan(), id = p.names.map((m) => m.id); assert.ok(id.includes('reftx:odn-c1') && id.includes('reftx:odn-c2')); const more = p.names.filter((m) => /^reftx:odn-c1:\d+_\d+$/.test(m.id)); assert.ok(more.length >= 2); for (const m of more) assert.equal(m.par, 'refarea:odn-c1');
  const q = plan((J) => { J.hide = [more[0].id]; }); assert.equal(q.names.filter((m) => /^reftx:odn-c1/.test(m.id) && !m.hidden).length, more.length, 'only that one gone'); assert.equal(new Set(id).size, id.length);
});
test('an area of a reference file: its one name, as before', () => {
  const p = plan((J) => { J.refs = [{ kind: 'area', name: 'demo serving area', pts: J.areas[0].pts, k: 'a0' }]; J.areas = []; delete J.odn; }); assert.deepEqual(p.names.map((m) => m.id), ['reftx:a0']); assert.equal(p.tx.filter((t) => t.s === 'DEMO SERVING AREA').length, 1);
});
