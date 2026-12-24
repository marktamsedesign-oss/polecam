/* What the owner asked (24 Dec 2026, with a Version 1 and a Version 2 plan as references): "version1: shows the LCP 1:4 and NAP 1:16 on the drawing. as you can see the this
   LCP and NAP does not exceed the road width and it should be clearly identifiable on the plan and also the Labels (the LCP's and the NAP's) is clearly seen parallel to the block
   model"; "Version2: shows the NAP on the drawing with labels parallel to the block model". The app's box was 20 m by 10 m on a 6 m street, the ID in it and beside it.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   The rule it guards (dxftpl.js: ODN_BOX, odnFit, odnLines), on streets 4, 6, 8 and 12 m wide, Standard and Tidy labels:
   - Version 2: one box per NAP, at most 0.6 of its road's width across (2.8 m at least), 4.2 m at most; its ID, then its splitter, beside it along it, once;
   - Version 1: an LCP's box (L4, red) and a NAP's (N and 16 or 8), side by side where they share a pole, the LCP on the side it is fed from; beside them, along them, the
     NAP's ID, then the LCP's in red; green, existing blue;
   - the names within 9.5 m of their box, none over a box; a dummy NAP within its road too; a NAP pin with no pole: its box and its names under it.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-boxes-within-the-road.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const B = require('../seed-blocks.cjs'), P = require('./_plan.cjs');
const SEED = B.withText(B.withBlocks(B.withBlocks(P.SEED_BL, 'proposed NAP', B.NAP_BLOCKS), 'existing NAP', ['existing LCP']), 'proposed LCP', 'NAP', 'L4');
const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json')));

/** The plan of the kept made-up job, its poles in a street of its own (road: its width, m), these boxes on its poles: { ins: [{ b, x, y, s, a, col }], tx: [{ s, x, y, h, a, col }] } */
function plan(boxes, odn, road, labels, pin) {
  const J = JSON.parse(JSON.stringify(job)); J.date = new Date('2026-11-20T08:00:00Z'); if (labels) J.labels = labels; const poles = J.pts.filter((p) => p.el === 'Pole');
  J.pts.forEach((p) => { Object.assign(p, { nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', closure: false, closureId: '' }); }); boxes.forEach((b, i) => Object.assign(poles[i + 1], b)); J.odn = odn;
  J.roads = [{ name: 'DEMO STREET', hw: 'residential', width: road, pts: poles.map((p) => [p.E, p.N - road / 2 + 1]) }]; if (pin) J.pts.push({ ...JSON.parse(JSON.stringify(poles[2])), id: 'pin1', el: 'NAP', poleId: pin, napType: 'NAP 1x16', E: poles[2].E + 5, N: poles[2].N + 60, status: 'Proposed', nap: false, photo: null, photos: [] });
  const text = P.T.build(SEED, J).text, L = text.split(/\r?\n/), out = { ins: [], tx: [], blk: new Map() }; let sec = '', e = null, blk = '';
  const end = () => { if (!e) return; const g = (c, d) => { const q = e.find((x, i) => i && x[0] === c); return q ? q[1] : d; }, k = e[0][1]; if (sec === 'BLOCKS') { if (k === 'BLOCK') { blk = g('2', ''); out.blk.set(blk, []); } else if (k === 'LWPOLYLINE') { const xs = e.filter((x) => x[0] === '10').map((x) => +x[1]), ys = e.filter((x) => x[0] === '20').map((x) => +x[1]); out.blk.get(blk).push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); } }
    if (sec === 'ENTITIES' && k === 'INSERT') out.ins.push({ b: g('2'), x: +g('10'), y: +g('20'), s: +g('41', 1), a: +g('50', 0), col: g('62') }); if (sec === 'ENTITIES' && k === 'TEXT') out.tx.push({ s: g('1'), x: +(g('11') || g('10')), y: +(g('21') || g('20')), h: +g('40'), a: +g('50', 0), col: g('62') }); };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1].trim(); if (c === '0') { end(); e = [[c, v]]; if (v === 'ENDSEC') sec = ''; } else { if (e && e[0][1] === 'SECTION' && c === '2') sec = v; if (e) e.push([c, v]); } } return out;
}
const across = (r, x) => { const b = r.blk.get(x.b); return (Math.max(...b.map((q) => q[3])) - Math.min(...b.map((q) => q[1]))) * x.s; }, along = (r, x) => { const b = r.blk.get(x.b); return (Math.max(...b.map((q) => q[2])) - Math.min(...b.map((q) => q[0]))) * x.s; };
const parallel = (a, b) => { const o = ((a - b) % 180 + 180) % 180; return Math.min(o, 180 - o) < 0.01; };
/** how far a text's middle is from a box's, along the box and across it */
const from = (t, x) => { const a = x.a * Math.PI / 180, dx = t.x - x.x, dy = t.y - x.y; return [Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), -dx * Math.sin(a) + dy * Math.cos(a)]; };
const one = (r, s) => { const L = r.tx.filter((t) => t.s === s); assert.equal(L.length, 1, `${s}: written once`); return L[0]; };
const N1 = { nap: true, napId: 'L901_N01', napType: 'NAP 1x16', nap2: true, nap2Id: 'L901', nap2Type: 'LCP 1x4' }, N2 = { nap: true, napId: 'L901_N02', napType: 'NAP 1x8' }, OLD = { nap: true, napId: 'L950_N01', napType: 'NAP 1x16', napOld: true }, DN = { nap: true, napId: 'DN-1', napType: 'Dummy NAP' };

for (const labels of ['', 'tidy']) for (const road of [4, 6, 8, 12]) {
  const where = `a ${road} m street, ${labels || 'standard'} labels`, max = Math.min(4.2, Math.max(2.8, 0.6 * road)) + 0.01;
  test(`Version 2, ${where}: each box within its road, its ID beside it, along it, its LCP's over it, no splitter`, () => {
    const r = plan([N1, N2, OLD, DN], { ver: 2, nap: 16 }, road, labels), n = r.ins.filter((x) => /ODN NAP V2/.test(x.b)), dn = r.ins.find((x) => /dummy/i.test(x.b)); assert.equal(n.length, 3); assert.deepEqual(n.map((x) => x.col), ['1', '1', '5']);
    for (const x of [...n, dn]) assert.ok(across(r, x) <= max && across(r, x) < road, `${x.b}: ${across(r, x).toFixed(2)} m across`); if (!labels) for (const x of n) assert.ok(across(r, x) >= 2.79, `still easy to see: ${across(r, x)}`);
    assert.ok(!r.tx.some((t) => /1:(4|8|16)/.test(t.s)), 'no splitter by a box'); [['L901_N01', 'L901', 0], ['L901_N02', '', 1], ['L950_N01', '', 2]].forEach(([id, lc, k]) => { const x = n[k], a = one(r, id), b = lc ? one(r, lc) : null; for (const t of b ? [a, b] : [a]) { assert.ok(parallel(t.a, x.a), `${t.s}: along its box`); assert.equal(t.col, x.col); const [u, v] = from(t, x); assert.ok(Math.abs(v) >= across(r, x) / 2 + t.h / 2, `${t.s}: not over its box`); assert.ok(u < along(r, x) / 2 + 9 && Math.abs(v) < across(r, x) / 2 + 9.5 + (b ? 1.5 * t.h : 0), `${t.s}: by its box: ${u.toFixed(1)}, ${v.toFixed(1)}`); } if (b) { assert.equal(b.h, a.h); assert.equal(Math.sign(from(a, x)[1]), Math.sign(from(b, x)[1]), `${id}: both on one side`); const up = a.a * Math.PI / 180, over = -(b.x - a.x) * Math.sin(up) + (b.y - a.y) * Math.cos(up); assert.ok(over > a.h && over < 2 * a.h, `${lc} on top of ${id}: ${over.toFixed(1)}`); assert.ok(Math.abs((b.x - a.x) * Math.cos(up) + (b.y - a.y) * Math.sin(up)) < 0.01); } });
  });
  test(`Version 1, ${where}: the LCP's box and the NAP's side by side within the road; their IDs beside them, along them`, () => {
    const r = plan([N1, N2, OLD], { ver: 1, nap: 16 }, road, labels), n = r.ins.filter((x) => /ODN NAP V1/.test(x.b)), l = r.ins.filter((x) => /ODN LCP V1/.test(x.b)); assert.deepEqual([n.length, l.length], [3, 1]); assert.deepEqual(n.map((x) => x.col), ['3', '3', '5']); assert.equal(l[0].col, '3');
    for (const x of [...n, ...l]) assert.ok(across(r, x) <= Math.min(max, 3.71) && across(r, x) < road, `${x.b}: ${across(r, x).toFixed(2)} m across`);
    const L = l[0], N = n[0], [u, v] = from({ x: L.x, y: L.y }, N), gap = u - along(r, N) / 2 - along(r, L) / 2; assert.ok(Math.abs(v) < 0.05 && gap > 0 && gap < 0.8, `side by side: ${gap.toFixed(2)} m between them`);
    const a = L.a * Math.PI / 180; assert.ok((N.x - L.x) * Math.cos(a) + (N.y - L.y) * Math.sin(a) > 0, 'the LCP on the side it is fed from'); assert.equal(one(r, 'L4').col, '1'); assert.equal(r.tx.filter((t) => t.s === 'N').length, 3); assert.deepEqual([r.tx.filter((t) => t.s === '16').length >= 2, r.tx.filter((t) => t.s === '8').length >= 1], [true, true]);
    const id = one(r, 'L901_N01'), lc = one(r, 'L901'); assert.equal(lc.col, '1', 'the LCP\'s ID in red'); assert.notEqual(id.col, '1'); for (const t of [id, lc]) { assert.ok(parallel(t.a, N.a)); assert.ok(Math.abs(from(t, N)[1]) >= across(r, N) / 2 + t.h / 2, `${t.s}: not over the boxes`); } assert.ok(Math.abs(Math.abs(from(id, N)[1]) - Math.abs(from(lc, N)[1])) > id.h, 'one under the other');
  });
}
test('a NAP pin with no pole: its box within the road, its names under it', () => {
  for (const [odn, w] of [[{ ver: 2, nap: 16 }, ['L977_N01']], [{ ver: 1, nap: 16 }, ['L977_N01']]]) { const r = plan([], odn, 6, '', 'L977_N01'), n = r.ins.filter((x) => /ODN NAP/.test(x.b)); assert.equal(n.length, 1); assert.ok(across(r, n[0]) <= 4.21); for (const s of w) { const t = one(r, s); assert.ok(n[0].y - t.y > across(r, n[0]) / 2 && n[0].y - t.y < 9, `${s} under it`); } }
});
