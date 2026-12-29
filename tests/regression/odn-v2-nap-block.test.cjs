/* Regression: on ODN Version 2 a NAP is drawn with the template's own block when the project names one, else with the app's small D-shaped box; no LCP box of its own;
   its ID beside it, along it, the ID of the LCP in it over it.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D13): "From the company template, with an app-drawn one when the template has none."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Changed on purpose in Beta 7.73 / 2.45.74 (the owner, 24 Dec 2026, on the plan of 7.72: "this LCP and NAP does not exceed the road width and it should be clearly
   identifiable on the plan and also the Labels … is clearly seen parallel to the block model"): the ID was in the box (20 m long) and beside it; now the box is small
   (tests/regression/odn-boxes-within-the-road.test.cjs) and the ID and the splitter stand once, beside it.
   Changed on purpose in Beta 7.74 / 2.45.75 (the owner, 24 Dec 2026, on a photo of the plan: "can you remove the 1:4+1:16 labels? just put the LCP ID and NAP ID, for example
   L905 and L905_N01 on top of each other"): no splitter beside a box; the LCP's ID over its N01's.
   Checked on the plan builder with a made-up template and a made-up line: the app's box (new red, existing blue, 0.25 mm lines, turned
   along the cable, the LCP in its N01's box; beside it, along it: the LCP's ID over the NAP's, no splitter); an LCP with no NAP on its pole still drawn; a dummy NAP as before; the template's block used when named and there, the
   app's when it is not; a job without job.odn (CORE, ACCESS) draws NAP and LCP boxes as before. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const B = require('../seed-blocks.cjs'), P = require('./_plan.cjs');
const SEED = B.withText(B.withBlocks(B.withBlocks(P.SEED_BL, 'proposed NAP', [...B.NAP_BLOCKS, 'DEMO NAP V2']), 'existing NAP', ['existing LCP']), 'proposed LCP', 'NAP', 'L4');
const { job } = JSON.parse(JSON.stringify(require('../fixtures/odn-guard-inputs.json')));

/** The plan of the kept made-up job with these boxes on its first poles: { ins: [[block, layer, colour, weight, turn]], tx: [[text, colour, turn]] } */
function plan(boxes, odn) {
  const J = JSON.parse(JSON.stringify(job)); J.date = new Date('2026-11-20T08:00:00Z'); const poles = J.pts.filter((p) => p.el === 'Pole');
  J.pts.forEach((p) => { Object.assign(p, { nap: false, napId: '', napType: '', nap2: false, nap2Id: '', nap2Type: '', closure: false, closureId: '' }); }); boxes.forEach((b, i) => Object.assign(poles[i + 1], b)); if (odn) J.odn = odn;
  const text = P.T.build(SEED, J).text, L = text.split(/\r?\n/), out = { ins: [], tx: [], text }; let sec = '', e = null; const end = () => { if (!e || sec !== 'ENTITIES') return; const g = (c) => (e.find((q) => q[0] === c) || [])[1];
    if (e[0][1] === 'INSERT') out.ins.push([g('2'), g('8'), g('62'), g('370'), +(g('50') || 0)]); if (/TEXT$/.test(e[0][1])) out.tx.push([g('1'), g('62'), +(g('50') || 0)]); };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1]; if (c === '0') { end(); e = [[c, v.trim()]]; if (v.trim() === 'ENDSEC') sec = ''; } else { if (e && e[0][1] === 'SECTION' && c === '2') sec = v.trim(); if (e) e.push([c, v.trim()]); } } return out;
}
/** (every object's own number, its handle: one each, in the whole file) the numbers given twice */
const twice = (text) => { const L = text.split(/\r?\n/), n = new Map(); let t = '', head = true; for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1].trim(); if (c === '0') { t = v; if (v === 'ENDSEC') head = false; } else if (!head && (c === '5' || c === '105') && !(c === '5' && t === 'DIMSTYLE')) n.set(v, (n.get(v) || 0) + 1); } assert.ok(n.size > 100); return [...n].filter((x) => x[1] > 1).map((x) => x[0]); };
const naps = (r) => r.ins.filter((x) => /NAP|LCP|nap/.test(x[0])), has = (r, t) => r.tx.filter((x) => x[0] === t);
const V2 = { ver: 2, nap: 16 }, N1 = { nap: true, napId: 'L901', napType: 'LCP 1x4', nap2: true, nap2Id: 'L901_N01', nap2Type: 'NAP 1x16' }, N2 = { nap: true, napId: 'L901_N02', napType: 'NAP 1x8' }, OLD = { nap: true, napId: 'L950_N03', napType: 'NAP 1x16', napOld: true };

test('the app\'s box: one per NAP, the LCP in its N01\'s, new red and existing blue; its names once, along it', () => {
  const r = plan([N1, N2, OLD], V2), n = naps(r); assert.deepEqual(n.map((x) => [x[0], x[2], x[3]]), [['G-ESAA ODN NAP V2', '1', '25'], ['G-ESAA ODN NAP V2', '1', '25'], ['G-ESAA ODN NAP V2', '5', '25']]);
  assert.ok(!r.tx.some((t) => /1:(4|8|16)/.test(t[0])), 'no splitter said on the plan'); for (const id of ['L901', 'L901_N01', 'L901_N02', 'L950_N03']) assert.equal(has(r, id).length, 1, `${id}: once, beside the box`);
  assert.deepEqual(twice(r.text), [], 'AutoCAD opens it: no handle given twice');
  assert.ok(!r.tx.some((t) => t[0] === 'L4')); assert.equal(r.tx.filter((t) => t[0] === 'NAP').length, 1, 'the word NAP stands by no box: only (beta 7.85, the owner\'s mini NAP boxes) in the key of the PROJECT AREA map');
  for (const [id, k, col] of [['L901', 0, '1'], ['L901_N01', 0, '1'], ['L901_N02', 1, '1'], ['L950_N03', 2, '5']]) { const t = has(r, id)[0], off = ((t[2] - n[k][4]) % 180 + 180) % 180; assert.ok(Math.min(off, 180 - off) < 0.01, `${id}: along its box`); assert.equal(t[1], col, `${id}: in its box's colour`); }
});
test('no type yet: the project\'s NAP size; an LCP with no NAP on its pole: its own box, its ID by it; a dummy NAP as before', () => {
  const r = plan([{ nap: true, napId: 'L901_N03', napType: '' }, { nap: true, napId: 'L902', napType: 'LCP 1x4' }, { nap: true, napId: 'DN-1', napType: 'Dummy NAP' }], { ver: 2, nap: 8 });
  for (const id of ['L901_N03', 'L902']) assert.equal(has(r, id).length, 1, id); assert.ok(!r.tx.some((t) => /1:(4|8|16)/.test(t[0]))); assert.deepEqual(naps(r).map((x) => x[0]), ['G-ESAA ODN NAP V2', 'G-ESAA ODN NAP V2', 'G-ESAA DUMMY NAP'] /* (beta 7.84, on purpose: the owner, 29 Dec 2026: a Dummy NAP of an ODN plan is a red box with DN in it, on every pole that has one; its label a NAP's) */);
});
test('the template\'s block when the project names one and it is there; the app\'s when it is not', () => {
  const r = plan([N1, N2], { ...V2, block: 'DEMO NAP V2' }); assert.deepEqual(naps(r).map((x) => x[0]), ['G-ESAA DEMO NAP V2', 'G-ESAA DEMO NAP V2']); for (const [id, n] of [['L901', 1], ['L901_N01', 2], ['L901_N02', 2]]) assert.equal(has(r, id).length, n, id + ': the NAP\'s ID in the block\'s own text, and beside it'); assert.ok(!r.tx.some((t) => /1:(4|8|16)/.test(t[0]))); assert.ok(r.ins.filter((x) => /DEMO NAP V2/.test(x[0])).length === 2); assert.equal(has(r, 'NAP').length, 1, 'only in the key of the PROJECT AREA map (beta 7.85)');
  assert.deepEqual(naps(plan([N2], { ...V2, block: 'NOT THERE' })).map((x) => x[0]), ['G-ESAA ODN NAP V2']);
});
test('CORE and ACCESS (no job.odn): the LCP and the NAP boxes as before', () => {
  const r = plan([N1, N2, OLD]); assert.deepEqual(naps(r).map((x) => x[0]), ['G-ESAA proposed LCP', 'G-ESAA 1_16NAP', 'G-ESAA proposed NAP', 'G-ESAA 1_16NAP']); assert.equal(has(r, 'L4').length, 1); assert.equal(has(r, 'L901').length, 1); assert.ok(!r.ins.some((x) => /ODN/.test(x[0])));
});
