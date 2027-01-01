/* What a check of beta 7.82 found (27 Dec 2026): a branch that leaves its sub-feeder in a closure, not in a box, was not on the single line diagram, and neither were the LCPs and NAPs on it; and that closure's ID was on no
   sheet. The owner: "Closures on the MAP and Drawing does not relate to the splicing details. it should be relatable and be able to backtrack".
   Found: 2026-12-27. Fixed in: Beta 7.82 / 2.45.84.
   The rule: every LCP, every NAP and every closure of the network is on the single line diagram and in the detailed splicing, by its ID, in both versions; a closure on a box's own pole beside the pole's ID.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), root = path.join(__dirname, '..', '..', 'app');
const L = require('../../app/modules/odn/link.js'), X = require('../../app/modules/odn/spl.js'), O = require('../../app/modules/odn/odn.js'), W = require('./_odntown.cjs'); require(path.join(root, 'modules/splice/splice.js')); const SP = globalThis.Splice;
/** What of a project is on neither sheet set by name. */
function missing(P, ver) {
  const by = new Map(P.records.map((r) => [r.id, r])), G = { records: P.records, runs: P.runs.map((r) => ({ ...r, segW: r.path.slice(1).map((id, i) => O.dist(by.get(r.path[i]), by.get(id))), loopW: r.path.map(() => 0) })), title: { company: 'DEMO CONTRACTOR', project: 'DEMO', site: 'DEMO AREA', date: '2026-12-27', sign: [] } }, r = X.recompute(G, { odn: { ver, nap: 16 } }, { A: {} }), S = SP.build(r.model, ['sld', 'detailed']).sheets, out = [];
  for (const [k, vw] of [['single line', 'sld'], ['detailed', 'det']]) { const T = S.filter((s) => s.vw === vw || s.vw === `${vw}ailed`).flatMap((s) => s.prims).filter((p) => p.k === 'tx').map((p) => p.s); assert.ok(T.length > 20, `${k}: ${T.length} words`); [...r.plan.lcps.map((l) => l.id), ...r.plan.naps.map((z) => z.id), ...P.records.filter((q) => q.closure).map((q) => q.closureId)].forEach((id) => { if (!T.some((t) => t.includes(id))) out.push(`${id} on the ${k}`); }); } return out;
}
const named = (P) => { let n = 0; P.records.forEach((r) => { if (r.closure) r.closureId = `CL-${String(++n).padStart(4, '0')}`; if (!r.poleId) r.poleId = r.id.toUpperCase(); }); return P; };
for (const ver of [2, 1]) test(`Version ${ver}: a branch from a closure on its sub-feeder, with all that is on it`, () => {
  const I = W.nap(W.town({ nx: 1, ny: 5 }), ['s1_1', 's1_3', 's1_8']); [[195, 246], [235, 246], [275, 246]].forEach(([x, y], i) => I.records.push(W.rec(`b${i + 1}`, x, y))); W.nap(I, ['b2', 'b3']); const run = (n, size, p) => ({ fid: `f${n}`, n, ex: false, size, cid: '', path: p, own: true, tk: 1, ...(n === 3 ? { of: 'f2' } : {}) }), S = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `s1_${n}`);
  I.records.forEach((r) => { if (r.id === 'm4' || r.id === 's1_6') { r.closure = true; r.boq = { ...r.boq, cloSt: 'New' }; } if (r.id === 's1_1') { r.nap2 = true; r.boq = { ...r.boq, nap2Type: 'LCP 1x4', nap2St: 'New' }; } }); const P = named({ records: I.records, runs: [run(1, 72, ['olt', 'm1', 'm2', 'm3', 'm4']), run(2, 12, ['m4', ...S]), run(3, 12, ['s1_6', 'b1', 'b2', 'b3'])] }); assert.deepEqual(missing(P, ver), []);
});
test('30 made-up towns designed, both versions: nothing left out', () => {
  for (const ver of [2, 1]) { let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 30; i++) { const I = W.town({ nx: 1 + Math.floor(rnd() * 5), ny: 1 + Math.floor(rnd() * 4) }), K = I.records.filter((r) => r.element === 'Pole' && rnd() < 0.3).map((r) => r.id); if (!K.length) continue; assert.deepEqual(missing(named(L.design(W.nap(I, K), { meta: { odn: { ver, nap: 16 } } }).P), ver), [], `Version ${ver}, town ${i}`); } }
});
